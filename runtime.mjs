import { mkdir, copyFile } from "node:fs/promises";
await mkdir("public/python", { recursive: true });
for (const name of [
  "pyodide.js",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "pyodide-lock.json",
  "python_stdlib.zip",
]) {
  await copyFile("node_modules/pyodide/" + name, "public/python/" + name);
}
import { build } from "esbuild-wasm";
await copyFile("node_modules/esbuild-wasm/esbuild.wasm", "public/esbuild.wasm");
await build({
  stdin: {
    contents:
      'window.__runtime={"react":require("react"),"react-dom":require("react-dom"),"react/jsx-runtime":require("react/jsx-runtime"),"react-dom/client":require("react-dom/client")}',
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  platform: "browser",
  outfile: "public/react-preview.js",
});
