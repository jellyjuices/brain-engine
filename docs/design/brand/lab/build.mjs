import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const lab = import.meta.dirname;
const app = resolve(lab, "../../../../app");
const out = process.argv[2] ?? join(lab, "..", "lab.html");
const dist = mkdtempSync(join(tmpdir(), "brain-lab-"));
await build({
  configFile: false,
  root: lab,
  base: "./",
  plugins: [react()],
  resolve: { alias: { "@": join(app, "src"), "@shared": resolve(app, "../engine/shared") } },
  build: { outDir: dist, emptyOutDir: true, assetsInlineLimit: 0 },
  logLevel: "error",
});

const assets = join(dist, "assets");
const files = readdirSync(assets);
const read = (ext) =>
  files
    .filter((f) => f.endsWith(ext))
    .map((f) => readFileSync(join(assets, f), "utf8"))
    .join("\n");
const css = read(".css").replace(/@font-face\{[^}]*\}/g, "");
const js = read(".js").replaceAll("</script>", "<\\/script>");
const fonts =
  "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@200..800&family=Hedvig+Letters+Serif:opsz@12..24&family=Space+Mono:wght@400;700&family=Fredoka:wght@500;600&family=Barlow+Condensed:wght@500;600&display=swap";
writeFileSync(
  out,
  `<!doctype html>
<html lang="en">
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Brain · looks lab</title>
<link rel="stylesheet" href="${fonts}" />
<style>${css}</style>
<div id="root"></div>
<script type="module">${js}</script>
`,
);
rmSync(dist, { recursive: true, force: true });
console.log(`Wrote ${out}`);
