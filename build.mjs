import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const js = (
  await build({
    entryPoints: ["app.js"],
    bundle: true,
    minify: true,
    write: false,
    legalComments: "inline",
  })
).outputFiles[0].text;
const html = read("index.html")
  .replace("<!--STYLE-->", () => "<style>" + read("style.css") + "</style>")
  .replace(
    "<!--APP-->",
    () => "<script>" + js.replaceAll("</script", "<\\/script") + "</script>",
  );
mkdirSync("dist", { recursive: true });
writeFileSync(
  "dist/Beastloom.html",
  html +
    "\n<!--\n" +
    read("LICENSE") +
    read("node_modules/three/LICENSE") +
    "\n-->",
);
if (process.argv.includes("--serve"))
  createServer((req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(html);
  }).listen(4178, "127.0.0.1", () => console.log("http://127.0.0.1:4178"));
