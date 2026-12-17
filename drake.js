import * as T from "three";
const V = (...a) => new T.Vector3(...a);
export function drake() {
  const group = new T.Group();
  function put(g, color, p, r = 0) {
    const o = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.61,
        side: T.DoubleSide,
      }),
    );
    o.position.set(...p);
    o.rotation.z = r;
    group.add(o);
    return o;
  }
  function egg(c, p, s, r = 0) {
    const o = put(new T.SphereGeometry(1, 20, 14), c, p, r);
    o.scale.set(...s);
  }
  function rod(c, a, b, r, s = 0) {
    const d = V(...b).sub(V(...a));
    let o = put(
      new T.CylinderGeometry(s, r, d.length(), 12),
      c,
      V(...a)
        .lerp(V(...b), 0.5)
        .toArray(),
    );
    o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  }
  const j = 0x3c9794,
    l = 0x86d1b4,
    d = 0x17445b,
    w = 0xffe1a2,
    g = 0xe78947;
  egg(j, [0, 1.04, 0], [1.14, 0.57, 0.49]);
  egg(l, [0.2, 0.91, 0], [0.93, 0.46, 0.459]);
  egg(j, [0.88, 1.43, 0], [0.76, 0.42, 0.4], 0.99);
  egg(j, [1.36, 1.94, 0], [0.56, 0.44, 0.46], -0.16);
  egg(j, [1.79, 1.83, 0], [0.46, 0.25, 0.34], -0.12);
  egg(d, [1.8, 1.68, 0], [0.436, 0.09, 0.32]);
  egg(l, [1.78, 1.61, 0], [0.41, 0.1, 0.31]);
  for (let i = 0; i < 7; i++) {
    let x = -0.87 + i * 0.29,
      y = 1.49 + 0.14 * Math.cos(x * 2);
    rod(g, [x, y - 0.1, 0], [x - 0.17, y + 0.24, 0], 0.123);
  }
  let tail = [
    [-0.62, 1, 0],
    [-1.16, 0.84, 0],
    [-1.69, 0.66, 0],
    [-2.21, 0.72, 0],
    [-2.59, 1, 0],
    [-2.8, 1.32, 0],
  ];
  for (let i = 1; i < tail.length; i++) {
    let r = 0.39 - 0.064 * i;
    rod(j, tail[i - 1], tail[i], r + 0.064, r);
    egg(j, tail[i], [r, r, r]);
    rod(g, tail[i], [tail[i][0] - 0.16, tail[i][1] + r + 0.12, 0], r * 0.45);
  }
  for (let s of [-1, 1]) {
    const p = (x, y, z) => [x, y, z * s];
    egg(d, p(1.6, 2.02, 0.36), [0.198, 0.181, 0.103]);
    egg(0xffba36, p(1.63, 2.03, 0.398), [0.145, 0.14, 0.08]);
    egg(0x08151e, p(1.665, 2.033, 0.459), [0.035, 0.103, 0.027]);
    egg(0xffffff, p(1.699, 2.095, 0.47), [0.026, 0.026, 0.021]);
    egg(d, p(2.068, 1.947, 0.194), [0.067, 0.03, 0.047], -0.2);
    egg(j, p(1.535, 2.172, 0.33), [0.275, 0.075, 0.115], -0.24);
    rod(w, p(1.23, 2.2, 0.27), p(0.89, 2.69, 0.42), 0.155);
    rod(g, p(1.22, 1.96, 0.34), p(0.77, 2.04, 0.69), 0.165);
    for (let i = 0; i < 3; i++)
      rod(
        w,
        p(1.73 + i * 0.135, 1.73, 0.28 - i * 0.016),
        p(1.735 + i * 0.135, 1.595, 0.28 - i * 0.016),
        0.049,
      );
    for (let x of [-0.73, 0.68]) {
      let a = p(x, 1.08, 0.35),
        b = p(x + 0.14, 0.54, 0.49),
        e = p(x - 0.035, 0.168, 0.5);
      egg(j, a, [0.344, 0.389, 0.307]);
      rod(j, a, b, 0.287, 0.166);
      egg(j, b, [0.177, 0.186, 0.174]);
      rod(d, b, e, 0.161, 0.103);
      egg(d, p(x + 0.07, 0.126, 0.5), [0.256, 0.128, 0.165]);
      for (let k of [-1, 0, 1])
        rod(
          w,
          p(x + 0.18, 0.12, 0.5 + k * 0.095),
          p(x + 0.38, 0.053, 0.5 + k * 0.116),
          0.061,
        );
    }
    const a = p(0.34, 1.34, 0.31),
      b = p(-0.05, 2.08, 0.77),
      c = p(-0.89, 2.68, 1.32);
    const ends = [
      c,
      p(-1.64, 2.15, 1.26),
      p(-1.57, 1.65, 0.97),
      p(-1.07, 1.39, 0.66),
      a,
    ];
    rod(d, a, b, 0.106, 0.07);
    rod(w, b, p(0.019, 2.36, 0.83), 0.075);
    for (let i = 0; i < ends.length - 1; i++) {
      let q = ends[i],
        r = ends[i + 1],
        z = V(...q)
          .lerp(V(...r), 0.5)
          .lerp(V(...b), 0.2)
          .toArray();
      let geo = new T.BufferGeometry();
      geo.setAttribute(
        "position",
        new T.Float32BufferAttribute([...b, ...q, ...z, ...b, ...z, ...r], 3),
      );
      geo.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          [0.5, 0, 0, 1, 0.5, 0.8, 0.5, 0, 0.5, 0.8, 1, 1],
          2,
        ),
      );
      geo.computeVertexNormals();
      put(geo, g, [0, 0, 0]);
      rod(d, b, q, 0.067, 0.014);
    }
  }
  return group;
}
