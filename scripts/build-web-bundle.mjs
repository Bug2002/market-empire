// Bundles the game UI + engine into Android assets.
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { existsSync } from "node:fs";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
const out = "android/app/src/main/assets/www";
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({
  entryPoints: ["mobile/main.tsx"], outfile: `${out}/app.js`, bundle: true, minify: true,
  target: "chrome111", format: "iife", jsx: "automatic", tsconfig: "tsconfig.json",
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_NATIVE": '"1"' },
});
const src = "src/app/globals.css";
const css = await postcss([tailwind({ optimize: true })]).process(await readFile(src), { from: src });
await writeFile(`${out}/app.css`, css.css);
await cp("mobile/index.html", `${out}/index.html`);
for (const dir of ["images", "portraits", "photos"]) {
  if (existsSync(`public/${dir}`)) await cp(`public/${dir}`, `${out}/${dir}`, { recursive: true });
}
