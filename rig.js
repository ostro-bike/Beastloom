import * as T from "three";
export function template(kind) {
  let bones = [],
    add = (n, p, x, y, z = 0) => bones.push({ n, p, v: [x, y, z] }) - 1;
  add("Core", -1, 0, 1.04);
  if (kind === "custom") return bones;
  if (kind === "chain") {
    for (let s of [1, -1]) {
      let a = 0;
      for (let i = 1; i <= 4; i++)
        a = add((s > 0 ? "Neck" : "Tail") + i, a, s * i * 0.55, 1.04);
    }
    return bones;
  }
  add("Chest", 0, 0.54, 1.23);
  add("Neck", 1, 0.96, 1.55);
  add("Head", 2, 1.31, 1.9);
  add("Tail1", 0, -0.83, 0.97);
  add("Tail2", 4, -1.54, 0.68);
  add("Tail3", 5, -2.2, 0.74);
  for (let s of [-1, 1]) {
    let k = s < 0 ? "L" : "R";
    for (let x of [-0.73, 0.68]) {
      let n = (x < 0 ? "Rear" : "Fore") + k;
      let a = add(n, 0, x, 1.04, 0.39 * s);
      add(n + "Knee", a, x + 0.14, 0.54, 0.49 * s);
    }
    if (kind === "wing") {
      let a = add("Wing" + k, 1, 0.34, 1.34, 0.31 * s);
      add("Wing" + k + "Tip", a, -0.05, 2.08, 0.77 * s);
    }
  }
  return bones;
}
export function bind(g, defs, sharp) {
  let a = g.attributes.position,
    ids = new Uint16Array(4 * a.count),
    weights = new Float32Array(ids.length);
  const scores = new Float64Array(defs.length);
  let p = defs.map((b) => new T.Vector3(...b.v)),
    v = new T.Vector3(),
    ab = p.map((q, i) =>
      defs[i].p < 0 ? q.clone().setScalar(0) : q.clone().sub(p[defs[i].p]),
    );
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i);
    for (let k = 0; k < p.length; k++) {
      let b = ab[k],
        x = v.x - p[k].x,
        y = v.y - p[k].y,
        z = v.z - p[k].z;
      const t = Math.max(
        -0.42,
        Math.min(0, (x * b.x + y * b.y + z * b.z) / (b.lengthSq() + 1e-8)),
      );
      x -= t * b.x;
      y -= t * b.y;
      z -= t * b.z;
      scores[k] = x * x + y * y + z * z;
    }
    let sum = 0,
      min = 0;
    for (let j = 0; j < Math.min(4, p.length); j++) {
      let best = 0;
      for (let k = 1; k < p.length; k++) if (scores[k] < scores[best]) best = k;
      if (j === 0) min = scores[best];
      ids[4 * i + j] = best;
      let w = Math.exp((min - scores[best]) * sharp);
      weights[4 * i + j] = w;
      sum += w;
      scores[best] = Infinity;
    }
    for (let j = 0; j < 4; j++) weights[4 * i + j] /= sum;
  }
  g.setAttribute("skinIndex", new T.BufferAttribute(ids, 4));
  g.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
}
export function motion(n, f, clip, power) {
  let t = (f / 120) * Math.PI * 2,
    s = Math.sin(t),
    drive = Math.sin(t * 2),
    side = n.includes("L") ? -1 : 1;
  let x = 0,
    y = 0,
    z = 0;
  if (clip === "rest") return [0, 0, 0];
  if (n === "Chest") z = s * 3;
  if (n.startsWith("Neck") || n === "Head") z = -s * 2;
  if (n.startsWith("Tail")) y = Math.sin(t - parseInt(n.slice(-1)) * 0.64) * 11;
  if (n.startsWith("Wing"))
    x =
      side *
      (clip === "fly" ? 34 : 4) *
      Math.sin(t - (n.endsWith("Tip") ? 0.6 : 0));
  if (clip === "walk" && /Rear|Fore/.test(n)) {
    let step = side * (n.startsWith("Rear") ? -1 : 1);
    z = n.endsWith("Knee")
      ? Math.max(0, step * Math.cos(t)) * -29
      : step * s * 24;
  }
  if (clip === "strike") {
    let thrust = Math.exp(-Math.pow((f - 63) / 10, 2)),
      wind = Math.exp(-Math.pow((f - 40) / 16, 2));
    if (n === "Core") z = wind * 9 - thrust * 12;
    if (/Neck|Chest/.test(n)) z = wind * 13 - thrust * 18;
    if (n.startsWith("Wing")) x = side * (wind * 15 - thrust * 33);
  }
  if (clip === "roar" && /Chest|Neck|Head/.test(n))
    z += (1 - Math.cos(t)) * (6 + drive * 2);
  return [x * power, y * power, z * power];
}
export function sample(keys, frame) {
  const fs = Object.keys(keys)
    .map(Number)
    .sort((a, b) => a - b);
  if (!fs.length) return [0, 0, 0];
  const a = fs.filter((v) => v <= frame).pop() ?? fs[0],
    b = fs.find((v) => v >= frame) ?? fs.at(-1);
  return keys[a].map(
    (v, i) => v + ((keys[b][i] - v) * (frame - a)) / (b - a || 1),
  );
}
