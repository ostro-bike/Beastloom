import * as T from "three";
export function makeMaps(style) {
  let size = [512, 1024, 2048].includes(style.size) ? style.size : 1024,
    c = document.createElement("canvas");
  c.width = c.height = size;
  let ctx = c.getContext("2d"),
    img = ctx.createImageData(size, size),
    h = new Float32Array(size * size),
    seed = 13;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let rgb = new T.Color(style.color).convertLinearToSRGB().toArray();
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x,
        u = (x / size) * style.freq,
        v = (y / size) * style.freq;
      let value = 0;
      if (style.type === "scale") {
        let dx = ((u + 0.5 * (Math.floor(v) % 2)) % 1) - 0.5,
          dy = v % 1;
        let edge = dy - 0.97 + dx * dx * 1.47;
        value = edge > 0 ? 0.13 : 0.37 + 0.51 * dy - 0.35 * dx * dx;
      } else if (style.type === "stone") {
        value =
          0.52 +
          0.18 * Math.sin(u * 2 * Math.PI + 1.4 * Math.cos(v * 6.283)) +
          0.13 * Math.cos((u + v) * Math.PI) +
          0.09 * Math.sin(u * v * 0.23);
      } else
        value =
          0.55 +
          0.16 * Math.sin(u * 21 + 2 * Math.sin(v * 3)) +
          0.09 * Math.cos(u * 38 - v * 2);
      h[i] = value + (rand() - 0.5) * 0.045;
      for (let k = 0; k < 3; k++)
        img.data[4 * i + k] = 255 * rgb[k] * (0.45 + h[i] * 0.94);
      img.data[4 * i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  let normal = c.cloneNode(),
    nx = normal.getContext("2d");
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let i = y * size + x,
        a = (h[i] - h[y * size + ((x + 1) % size)]) * style.depth,
        b = (h[i] - h[(i + size) % h.length]) * style.depth,
        l = 127 / Math.hypot(a, b, 1);
      img.data.set([128 + a * l, 128 + b * l, 128 + l, 255], 4 * i);
    }
  nx.putImageData(img, 0, 0);
  let map = new T.CanvasTexture(c),
    bump = new T.CanvasTexture(normal);
  map.colorSpace = T.SRGBColorSpace;
  return { map, normalMap: bump };
}
