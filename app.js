import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { drake } from "./drake.js";
import { template, bind, motion, sample } from "./rig.js";
import { makeMaps } from "./surface.js";
const $ = (s) => document.querySelector(s),
  V = (a) => new T.Vector3(...a),
  R = T.MathUtils.degToRad;
let en = !navigator.language.startsWith("ja"),
  L = (a, b) => (en ? b : a),
  tab = 0,
  selected = 0,
  f = 0,
  playing = true,
  overlay = false,
  placing = false,
  source = null,
  parts = [],
  model,
  skeleton,
  bones = [],
  markers = [],
  maps,
  S;
const stage = $("#stage"),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(37, 1, 0.01, 100),
  renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
stage.append(renderer.domElement);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.target.set(0, 1.29, 0);
function home(side = false) {
  camera.position.set(...(side ? [0, 1.29, 8] : [4.25, 3.05, 7.75]));
  orbit.target.set(0, 1.29, 0);
  orbit.update();
}
home();
new ResizeObserver(() => {
  let w = stage.clientWidth,
    h = stage.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}).observe(stage);
scene.add(new T.HemisphereLight(0xd7f4ff, 0x775b6c, 1.65));
for (let [p, c, i] of [
  [[4, 6, 3], 0xffedd2, 2.3],
  [[-3, 4, -4], 0x8be0ff, 3.2],
  [[-5, 1, 1], 0xffc597, 0.7],
]) {
  const l = new T.DirectionalLight(c, i);
  l.position.set(...p);
  scene.add(l);
}
const grid = new T.GridHelper(18, 36, 0x627d80, 0x526062);
grid.material.transparent = true;
grid.material.opacity = 0.29;
scene.add(grid);
const shadowCanvas = document.createElement("canvas");
shadowCanvas.width = shadowCanvas.height = 128;
let ctx = shadowCanvas.getContext("2d"),
  grad = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
grad.addColorStop(0, "#000b");
grad.addColorStop(1, "#0000");
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 128, 128);
let shadow = new T.Mesh(
  new T.PlaneGeometry(5, 2.6),
  new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadowCanvas),
    transparent: true,
    depthWrite: false,
  }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.002;
scene.add(shadow);
const display = new T.Group();
scene.add(display);
function status(s) {
  $("#status").textContent = s;
}
const clips = {
  idle: ["待機", "Idle"],
  walk: ["歩行", "Walk"],
  fly: ["羽ばたき", "Flight"],
  strike: ["突進", "Lunge"],
  roar: ["咆哮", "Roar"],
  rest: ["手付け", "Custom"],
};
function reset(name) {
  return {
    name,
    turn: 0,
    kind: "wing",
    defs: template("wing"),
    sharp: 15,
    clip: "idle",
    power: 1,
    duration: 3,
    tracks: {},
    style: {
      type: "source",
      color: "#6ea591",
      freq: 24,
      depth: 3,
      rough: 0.55,
    },
  };
}
function fit(kind) {
  S.kind = kind;
  let b = new T.Box3();
  for (let { g } of parts) {
    g.computeBoundingBox();
    b.union(g.boundingBox);
  }
  let size = b.getSize(new T.Vector3()),
    c = b.getCenter(new T.Vector3());
  S.defs = template(kind);
  if (source)
    for (let a of S.defs)
      a.v = [
        c.x + (a.v[0] * size.x) / 5,
        b.min.y + (a.v[1] * size.y) / 2.7,
        (a.v[2] * size.z) / 2.7,
      ];
  selected = 0;
  S.tracks = {};
}
function disposeMaps() {
  if (maps) {
    maps.map.dispose();
    maps.normalMap.dispose();
    maps = null;
  }
}
function paint() {
  disposeMaps();
  if (S.style.type !== "source") maps = makeMaps(S.style);
  for (let { mesh, m } of parts) {
    if (mesh.material !== m) mesh.material.dispose();
    mesh.material = maps
      ? new T.MeshStandardMaterial({
          ...maps,
          side: T.DoubleSide,
          roughness: S.style.rough,
        })
      : m;
  }
}
function build() {
  if (model) {
    scene.remove(model);
    skeleton.dispose();
  }
  display.children.forEach((o) => {
    o.geometry.dispose();
    o.material.dispose();
  });
  display.clear();
  model = new T.Group();
  scene.add(model);
  bones = S.defs.map((a, i) => {
    let b = new T.Bone();
    b.name = "B" + i + "_" + a.n.replace(/[^a-zA-Z0-9_]/g, "");
    b.position.fromArray(a.v);
    if (i) b.position.sub(V(S.defs[a.p].v));
    return b;
  });
  bones.forEach((b, i) => (i ? bones[S.defs[i].p] : model).add(b));
  model.updateMatrixWorld(true);
  skeleton = new T.Skeleton(bones);
  for (let part of parts) {
    if (part.mesh && part.mesh.material !== part.m)
      part.mesh.material.dispose();
    bind(part.g, S.defs, S.sharp);
    let mesh = (part.mesh = new T.SkinnedMesh(part.g, part.m));
    mesh.frustumCulled = false;
    model.add(mesh);
    mesh.bind(skeleton);
  }
  markers = bones.map((b, i) => {
    let dot = new T.Mesh(
      new T.SphereGeometry(0.055, 12, 8),
      new T.MeshBasicMaterial({ depthTest: false, transparent: true }),
    );
    dot.renderOrder = 4;
    dot.userData.idx = i;
    display.add(dot);
    if (i) {
      let line = new T.Line(
        new T.BufferGeometry().setFromPoints([
          new T.Vector3(),
          new T.Vector3(),
        ]),
        new T.LineBasicMaterial({
          color: 0xc5ef83,
          transparent: true,
          depthTest: false,
        }),
      );
      line.renderOrder = 3;
      display.add(line);
      dot.userData.line = line;
    }
    return dot;
  });
  paint();
  $("#name").textContent = S.name;
  $("#stats").textContent =
    (
      parts.reduce((sum, p) => sum + p.g.attributes.position.count, 0) / 1000
    ).toFixed(1) +
    "k verts  /  " +
    bones.length +
    " bones";
}
async function ingest(file, project) {
  let raw;
  if (!file) raw = drake();
  else if (file.name.toLowerCase().endsWith(".obj"))
    raw = new OBJLoader().parse(await file.text());
  else {
    let data = await file.arrayBuffer(),
      dv = new DataView(data);
    if (dv.getUint32(0, true) !== 0x46546c67) throw Error("GLB / OBJ only");
    const json = JSON.parse(
      new TextDecoder().decode(
        new Uint8Array(data, 20, dv.getUint32(12, true)),
      ),
    );
    if (
      [...(json.images || []), ...(json.buffers || [])].some(
        (x) => x.uri && !x.uri.startsWith("data:"),
      )
    )
      throw Error("Use an embedded GLB");
    raw = (await new GLTFLoader().parseAsync(data, "")).scene;
  }
  raw.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(raw),
    c = box.getCenter(new T.Vector3()),
    size = box.getSize(new T.Vector3()),
    scale = file ? Math.min(5 / size.x, 3.3 / size.y, 4 / size.z) : 1;
  let next = [];
  raw.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (file) g.translate(-c.x, -box.min.y, -c.z).scale(scale, scale, scale);
    g.morphAttributes = {};
    for (let key of Object.keys(g.attributes))
      if (!["normal", "position", "color", "uv"].includes(key))
        g.deleteAttribute(key);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      let a = g.attributes.position,
        uv = new Float32Array(a.count * 2);
      for (let i = 0; i < a.count; i++) {
        uv[i * 2] = a.getX(i) / 5 + 0.5;
        uv[i * 2 + 1] = a.getY(i) / 3.3;
      }
      g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    }
    let m = (Array.isArray(o.material) ? o.material[0] : o.material).clone();
    if (!m.isMeshStandardMaterial)
      m = new T.MeshStandardMaterial({ color: m.color, map: m.map });
    next.push({ g, m });
  });
  if (!next.length) throw Error("No mesh");
  if (project) {
    validate(project);
    for (let p of next) p.g.rotateY(((project.turn || 0) * Math.PI) / 2);
  }
  for (let p of parts) {
    p.g.dispose();
    p.m.dispose();
    if (p.mesh.material !== p.m) p.mesh.material.dispose();
  }
  parts = next;
  source = file;
  S = project || reset(file?.name || "Emberwing");
  if (!project && file) fit("quad");
  selected = 0;
  tab = file ? 1 : 0;
  overlay = !!file;
  playing = !file;
  f = 0;
  placing = false;
  home();
  build();
  ui();
}
function keys(i) {
  return S.tracks[S.clip]?.[i] || {};
}
function pose(frame, rest = false) {
  bones.forEach((b, i) => {
    let e = motion(S.defs[i].n, frame, S.clip, S.power),
      off = sample(keys(i), frame);
    b.rotation.set(...e.map((v, j) => (rest ? 0 : R(v + off[j]))));
  });
  let t = (frame * Math.PI) / 60;
  bones[0].position.fromArray(S.defs[0].v);
  if (!rest)
    bones[0].position.y +=
      S.power *
      (S.clip === "fly"
        ? 0.45 - 0.3 * Math.cos(t)
        : S.clip === "walk"
          ? 0.06 * Math.abs(Math.sin(t))
          : 0);
  model.updateMatrixWorld(true);
}
function animate(now) {
  if (!S) return;
  if (playing)
    f = (f + (Math.min(0.1, (now - last) / 1000) * 120) / S.duration) % 120;
  last = now;
  pose(f, tab === 1);
  display.visible = overlay;
  if (overlay)
    markers.forEach((o, i) => {
      bones[i].getWorldPosition(o.position);
      o.material.color.set(i === selected ? 0xffae56 : 0xc5ef83);
      let l = o.userData.line;
      if (l) {
        l.geometry.setFromPoints([markers[S.defs[i].p].position, o.position]);
        l.frustumCulled = false;
      }
    });
  $("#time").value = f;
  $("#frame").textContent = String(Math.round(f)).padStart(3, "0") + " / 120";
  orbit.update();
  renderer.render(scene, camera);
}
let last = 0;
const art = $("article");
function el(tag, text = "", fn, parent = art) {
  let a = document.createElement(tag);
  a.textContent = text;
  if (fn) a.onclick = fn;
  parent.append(a);
  return a;
}
const button = (s, fn, parent) => el("button", s, fn, parent);
function choose(opts, value, fn) {
  let a = el("select");
  for (let [k, t] of Object.entries(opts)) a.add(new Option(L(...t), k));
  a.value = value;
  a.onchange = () => fn(a.value);
  return a;
}
function slider(title, v, min, max, step, fn, end) {
  let label = el("label", title),
    out = el("output", String(+v.toFixed(3)), null, label),
    a = el("input");
  Object.assign(a, { type: "range", min, max, step, value: v });
  a.setAttribute("aria-label", title);
  a.oninput = () => {
    out.textContent = a.value;
    fn(+a.value);
  };
  if (end) a.onchange = end;
  return a;
}
function selectJoint(i) {
  selected = i;
  ui();
}
function add(v) {
  if (S.defs.length >= 128) return;
  let idx = S.defs.length;
  S.defs.push({ n: "Joint" + idx, p: selected, v });
  selected = idx;
  placing = false;
  build();
  ui();
}
function track() {
  $("#ticks").replaceChildren();
  for (let k of Object.keys(keys(selected))) {
    let m = el(
      "b",
      "",
      () => {
        playing = false;
        f = +k;
        ui();
      },
      $("#ticks"),
    );
    m.style.left = k / 1.2 + "%";
  }
}
function writeKey(v) {
  f = Math.round(f);
  playing = false;
  const clips = (S.tracks[S.clip] ??= {});
  const a = (clips[selected] ??= {});
  a[f] = v;
  track();
  $("#play").textContent = "▶";
}
function changeTab(i) {
  tab = i;
  placing = false;
  overlay = i === 1;
  playing = i === 0;
  ui();
}
function ui() {
  const d = S.defs[selected];
  $("#lang").textContent = en ? "日本語" : "EN";
  $("#load").textContent = L("開く", "Open");
  $("#save").textContent = L("保存", "Save");
  $("#export").textContent = L("GLB 書出", "Export GLB");
  $("#bones").textContent = L("骨格", "Bones");
  $("#bones").classList.toggle("active", overlay);
  $("#home").textContent = L("全体", "Reset");
  $("#side").textContent = L("側面", "Side");
  $("#play").textContent = playing ? "Ⅱ" : "▶";
  $("#clip").textContent = L(...clips[S.clip]) + "  ·  " + S.duration + "s";
  $("#key").textContent = L("＋ キー", "＋ Key");
  $("#key").disabled = tab === 1;
  $("nav").replaceChildren();
  art.replaceChildren();
  [
    ["モーション", "Motion"],
    ["骨格", "Rig"],
    ["質感", "Surface"],
  ].forEach((t, i) =>
    button(L(...t), () => changeTab(i), $("nav")).classList.toggle(
      "active",
      i === tab,
    ),
  );
  track();
  status(
    L(
      "ドラッグで回転  ·  ホイールで拡大  ·  GLB / OBJ をドロップ",
      "Orbit by dragging  ·  Scroll to zoom  ·  Drop GLB / OBJ",
    ),
  );
  if (tab === 2) {
    el("h3", L("表皮をつくる", "Surface lab"));
    el(
      "p",
      L(
        "元のUVに模様と法線を生成します。UVなしは正面投影。",
        "Generate color and normals using UVs. Front projection if absent.",
      ),
    );
    let a = S.style;
    choose(
      {
        source: ["元の素材", "Original"],
        scale: ["鱗", "Scales"],
        stone: ["岩肌", "Stone"],
        fur: ["毛並み", "Fibers"],
      },
      a.type,
      (k) => {
        a.type = k;
        paint();
        ui();
      },
    );
    if (maps) {
      choose(
        {
          512: ["512 px", "512 px"],
          1024: ["1024 px", "1024 px"],
          2048: ["2048 px", "2048 px"],
        },
        String(a.size || 1024),
        (k) => {
          a.size = +k;
          paint();
          ui();
        },
      );
      let sw = el("input");
      sw.type = "color";
      sw.value = a.color;
      sw.onchange = () => {
        a.color = sw.value;
        paint();
        ui();
      };
      for (let [k, t, min, max, step] of [
        ["freq", L("密度", "Density"), 4, 70, 2],
        ["depth", L("凹凸", "Relief"), 0, 12, 0.1],
        ["rough", L("粗さ", "Roughness"), 0.05, 1, 0.01],
      ])
        slider(
          t,
          a[k],
          min,
          max,
          step,
          (v) => (a[k] = v),
          () => {
            paint();
            ui();
          },
        );
      el("hr");
      for (let k of ["map", "normalMap"]) {
        let row = el("div");
        row.className = "row";
        let c = maps[k].image;
        c.style.width = "82px";
        c.style.borderRadius = "7px";
        row.append(c);
        button(
          k === "map" ? "↓ Base Color" : "↓ Normal",
          () => c.toBlob((b) => download(b, k + ".png")),
          row,
        );
      }
    }
    return;
  }
  if (tab === 0) {
    el("h4", L("アニメーション", "ANIMATION"));
    choose(clips, S.clip, (k) => {
      S.clip = k;
      f = 0;
      playing = true;
      ui();
    });
    slider(
      L("動きの強さ", "Amplitude"),
      S.power,
      0,
      2,
      0.05,
      (v) => (S.power = v),
    );
    slider(L("秒数", "Seconds"), S.duration, 0.5, 10, 0.1, (v) => {
      S.duration = v;
      $("#clip").textContent = L(...clips[S.clip]) + "  ·  " + v + "s";
    });
    el("hr");
  } else {
    el("h4", L("自動リグ", "AUTO RIG"));
    let preset = choose(
      {
        quad: ["四足", "Quadruped"],
        wing: ["翼のある四足", "Winged"],
        chain: ["蛇・触手", "Serpent"],
        custom: ["根のみ", "Root only"],
      },
      S.kind || "quad",
      () => {},
    );
    if (source)
      button(L("モデルを90°回転し再配置", "Rotate model 90° + refit"), () => {
        if (
          !confirm(
            L(
              "頭が右を向くまで回転してください。骨格とキーは初期化されます。",
              "Turn until facing right. This resets joints and keys.",
            ),
          )
        )
          return;
        S.turn = ((S.turn || 0) + 1) % 4;
        for (let p of parts) p.g.rotateY(Math.PI / 2);
        fit(preset.value);
        build();
        home(true);
        ui();
      });
    button(L("骨格を置き換える", "Replace skeleton"), () => {
      if (confirm(L("骨格とキーを初期化しますか？", "Reset bones and keys?"))) {
        fit(preset.value);
        build();
        ui();
      }
    });
    slider(
      L("ウェイトの集中度", "Weight falloff"),
      S.sharp,
      2,
      65,
      1,
      (v) => (S.sharp = v),
      build,
    );
  }
  el("h4", L("関節", "JOINT") + "   /   " + d.n);
  if (tab === 1) {
    let list = el("div");
    list.id = "joints";
    S.defs.forEach((b, i) => {
      let a = button(b.n, () => selectJoint(i), list),
        p = b.p;
      while (p >= 0) {
        a.style.paddingLeft = parseInt(a.style.paddingLeft || "5") + 11 + "px";
        p = S.defs[p].p;
      }
      a.classList.toggle("active", i === selected);
    });
    list.scrollTop = Math.max(0, selected * 28 - 70);
    let row = el("div");
    row.className = "row";
    button(
      L("＋ 子ボーン", "Add child"),
      () => {
        placing = !placing;
        ui();
      },
      row,
    ).classList.toggle("active", placing);
    button(
      L("末端を削除", "Delete tip"),
      () => {
        let i = selected;
        S.defs.splice(i, 1);
        S.defs.forEach((b) => {
          if (b.p > i) b.p--;
        });
        for (let [k, a] of Object.entries(S.tracks))
          S.tracks[k] = Object.fromEntries(
            Object.entries(a)
              .filter(([j]) => +j !== i)
              .map(([j, v]) => [+j > i ? +j - 1 : +j, v]),
          );
        selected = d.p;
        build();
        ui();
      },
      row,
    ).disabled = !selected || S.defs.some((a) => a.p === selected);
    if (placing)
      status(
        L(
          "モデル上で追加位置をクリック",
          "Click the mesh to place a child joint",
        ),
      );
    el(
      "p",
      L(
        "側面で骨を選択。各軸の位置を調整すると自動で再バインドします。",
        "Choose a joint and adjust its position. Weights update automatically.",
      ),
    );
    for (let i = 0; i < 3; i++)
      slider(
        "XYZ"[i],
        d.v[i],
        -4,
        4,
        0.01,
        (v) => {
          d.v[i] = v;
          bones[selected].position.setComponent(
            i,
            v - (selected ? S.defs[d.p].v[i] : 0),
          );
        },
        build,
      );
  } else {
    let a = el("select");
    S.defs.forEach((b, i) => a.add(new Option(b.n, i)));
    a.value = selected;
    a.onchange = () => selectJoint(+a.value);
    el(
      "p",
      L(
        "回転を動かすと、そのフレームにキーを記録します。",
        "Rotation edits add keys at the playhead.",
      ),
    );
    let off = sample(keys(selected), Math.round(f));
    for (let i = 0; i < 3; i++)
      slider("XYZ"[i] + " °", off[i], -180, 180, 1, (v) => {
        if (playing) off = sample(keys(selected), Math.round(f));
        off[i] = v;
        writeKey([...off]);
      });
    button(L("現在のキーを削除", "Remove current key"), () => {
      delete keys(selected)[Math.round(f)];
      ui();
    });
  }
}
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function validate(p) {
  if (
    !Array.isArray(p.defs) ||
    !p.defs.length ||
    p.defs.length > 128 ||
    !Object.hasOwn(clips, p.clip) ||
    !(p.duration >= 0.5 && p.duration <= 10) ||
    !p.style ||
    !p.tracks
  )
    throw Error("Invalid project");
  p.defs.forEach(({ p, v, n }, i) => {
    if (
      typeof n !== "string" ||
      !Number.isInteger(p) ||
      (i ? p >= i || p < 0 : p !== -1) ||
      !Array.isArray(v) ||
      v.length !== 3 ||
      !v.every(Number.isFinite)
    )
      throw Error("Invalid joint");
  });
}
async function read(file) {
  if (!file || $("#export").disabled) return;
  if (
    (source || Object.keys(S.tracks).length) &&
    !confirm(L("作業中のモデルを置き換えますか？", "Replace current work?"))
  )
    return;
  try {
    status(L("読込中…", "Loading…"));
    if (file.name.toLowerCase().endsWith(".beast")) {
      const { project, original, filename } = JSON.parse(await file.text());
      validate(project);
      let src = original
        ? new File(
            [Uint8Array.from(atob(original), (c) => c.charCodeAt(0))],
            filename,
          )
        : null;
      await ingest(src, project);
    } else await ingest(file);
  } catch (e) {
    status(e.message);
    console.error(e);
  }
}
$("#save").onclick = async () => {
  const original = source
    ? await new Promise((resolve, reject) => {
        let r = new FileReader();
        r.onload = () => resolve(r.result.split(",")[1]);
        r.onerror = reject;
        r.readAsDataURL(source);
      })
    : null;
  download(
    new Blob([
      JSON.stringify({ project: S, filename: source?.name, original }),
    ]),
    S.name + ".beast",
  );
};
$("#export").onclick = async () => {
  const el = $("#export");
  el.disabled = true;
  playing = false;
  document.querySelector("main").inert = true;
  status(L("書き出し中…", "Exporting…"));
  try {
    let times = [],
      values = bones.map(() => []),
      positions = [];
    for (let j = 0; j <= 120; j++) {
      pose(j);
      times.push((j * S.duration) / 120);
      bones.forEach((b, i) => values[i].push(...b.quaternion.toArray()));
      positions.push(...bones[0].position.toArray());
    }
    const tracks = bones.map(
      (b, i) =>
        new T.QuaternionKeyframeTrack(b.name + ".quaternion", times, values[i]),
    );
    tracks.push(
      new T.VectorKeyframeTrack(bones[0].name + ".position", times, positions),
    );
    pose(0, true);
    const glb = await new GLTFExporter().parseAsync(model, {
      binary: true,
      animations: [new T.AnimationClip(S.clip, S.duration, tracks)],
    });
    download(
      new Blob([glb], { type: "model/gltf-binary" }),
      S.name.replace(/\.(glb|obj)$/i, "") + "-" + S.clip + ".glb",
    );
    ui();
    status(L("GLBを書き出しました", "GLB exported"));
  } catch (e) {
    status(e.message);
    console.error(e);
  } finally {
    el.disabled = false;
    document.querySelector("main").inert = false;
  }
};
$("#lang").onclick = () => {
  en = !en;
  document.documentElement.lang = en ? "en" : "ja";
  ui();
};
$("#file").onchange = (e) => {
  read(e.target.files[0]);
  e.target.value = "";
};
$("#load").onclick = () => $("#file").click();
window.ondragover = (e) => e.preventDefault();
window.ondrop = (e) => {
  e.preventDefault();
  read(e.dataTransfer.files[0]);
};
$("#time").oninput = (e) => {
  playing = false;
  f = +e.target.value;
  ui();
};
$("#play").onclick = () => {
  if (tab === 1) changeTab(0);
  else {
    playing = !playing;
    ui();
  }
};
$("#zero").onclick = () => {
  playing = false;
  f = 0;
  ui();
};
$("#key").onclick = () => {
  writeKey(sample(keys(selected), Math.round(f)));
  ui();
};
$("#bones").onclick = () => {
  overlay = !overlay;
  ui();
};
$("#home").onclick = () => home();
$("#side").onclick = () => home(true);
let start;
renderer.domElement.addEventListener(
  "pointerdown",
  (e) => (start = [e.clientX, e.clientY]),
);
renderer.domElement.addEventListener("pointerup", (e) => {
  if (
    !start ||
    !overlay ||
    Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5
  )
    return;
  const rect = renderer.domElement.getBoundingClientRect(),
    ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2(
      ((e.clientX - rect.left) * 2) / rect.width - 1,
      1 - ((e.clientY - rect.top) * 2) / rect.height,
    ),
    camera,
  );
  if (placing) {
    const hit = ray.intersectObjects(
      parts.map((p) => p.mesh),
      false,
    )[0];
    if (hit) add(hit.point.toArray());
  } else {
    let hit = ray.intersectObjects(markers, false)[0];
    if (hit) {
      playing = false;
      selectJoint(hit.object.userData.idx);
    }
  }
});
ingest(null).then(() => renderer.setAnimationLoop(animate));
