import { create } from "zustand";
import { latest, type Project } from "./projects";
export const preview = create(() => ({
  html: "",
  mobile: false,
  open: false,
  errors: [] as string[],
  revision: 0,
  run: "",
}));
let initialized: Promise<void>;
let seq = 0,
  done: Promise<void> = Promise.resolve();
const clean = (s: string) =>
  new URL(s, "https://local.invalid/").pathname.slice(1);
function escapeScript(s: string) {
  return s.replace(/<\/script/gi, "<\\/script");
}
async function render(project: Project, rev: number) {
  const files = latest(project);
  const source = [...files.keys()];
  const entry =
    source.find((f) => /(^|\/)index\.html$/i.test(f)) ||
    source.find((f) => f.endsWith(".html"));
  const main = source.find((f) => /(^|\/)(main|index)\.[jt]sx?$/i.test(f));
  const app = source.find((f) => /(^|\/)app\.[jt]sx?$/i.test(f));
  if (!entry && !main && !app) {
    preview.setState({ html: "", errors: [], open: false, run: project.id });
    return;
  }
  const mobile = /mobil|ios|android|flutter|phone/i.test(project.goal);
  // Parse markup only in the isolated frame. Resolve local script and CSS references without loading external URLs.
  let markup = entry ? files.get(entry)!.content : '<div id="root"></div>';
  const base = entry?.slice(0, entry.lastIndexOf("/") + 1) ?? "";
  const path = (s: string) => clean(s.startsWith("/") ? s : base + s);
  const scripts: string[] = [];
  markup = markup
    .replace(
      /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,
      (_, attrs: string, body: string) => {
        const src = attrs.match(/\bsrc=["']([^"']+)/i)?.[1];
        if (src) scripts.push(path(src));
        else if (!/application\/json/i.test(attrs))
          scripts.push("inline:" + body);
        return "";
      },
    )
    .replace(
      /<link\b[^>]*href=["']([^"']+\.css)["'][^>]*>/gi,
      (_, href) =>
        "<style>" + (files.get(path(href))?.content ?? "") + "</style>",
    );
  if (!scripts.length && (main || app)) scripts.push(main || app);
  const bundles: string[] = [];
  for (const script of scripts) {
    const inline = script.startsWith("inline:");
    const code = inline ? script.slice(7) : files.get(script)?.content;
    if (code === undefined) throw Error("Missing local script " + script);
    if (
      !/\b(import|export)\b/.test(code) &&
      !/\.[jt]sx$/.test(script) &&
      script !== app
    ) {
      bundles.push(code);
      continue;
    }
    const es = await import("esbuild-wasm");
    initialized ??= es.initialize({ wasmURL: "/esbuild.wasm" });
    await initialized;
    const runtime = await fetch("/react-preview.js", {
      credentials: "omit",
    }).then((r) => r.text());
    const input =
      script === app && !/createRoot\s*\(/.test(code)
        ? 'import App from "/' +
          script +
          '"; import {createRoot} from "react-dom/client";createRoot(document.getElementById("root")).render(<App/>)'
        : code;
    const build = await es.build({
      stdin: {
        contents: input,
        resolveDir:
          "/" +
          (inline
            ? base
            : script === app
              ? ""
              : script.slice(0, script.lastIndexOf("/") + 1)),
        loader: "tsx",
      },
      jsx: "automatic",
      bundle: true,
      write: false,
      outdir: "/out",
      logLevel: "silent",
      plugins: [
        {
          name: "project",
          setup(b) {
            b.onResolve({ filter: /.*/ }, (args) => {
              if (
                [
                  "react",
                  "react-dom/client",
                  "react/jsx-runtime",
                  "react-dom",
                ].includes(args.path)
              )
                return { path: args.path, namespace: "runtime" };
              const root = clean(
                args.path.startsWith("/")
                  ? args.path
                  : args.resolveDir + "/" + args.path,
              );
              const found = [
                "",
                ".tsx",
                ".jsx",
                ".ts",
                ".js",
                ".css",
                ".json",
                "/index.tsx",
                "/index.jsx",
                "/index.js",
              ]
                .map((ext) => root + ext)
                .find((f) => files.has(f));
              if (!found)
                return {
                  errors: [{ text: "Unavailable module " + args.path }],
                };
              return { path: found, namespace: "project" };
            });
            b.onLoad({ filter: /.*/, namespace: "runtime" }, (args) => ({
              contents:
                "module.exports=window.__runtime[" +
                JSON.stringify(args.path) +
                "]",
            }));
            b.onLoad({ filter: /.*/, namespace: "project" }, (args) => ({
              contents: files.get(args.path)!.content,
              resolveDir:
                "/" + args.path.slice(0, args.path.lastIndexOf("/") + 1),
              loader: args.path.endsWith(".css")
                ? "css"
                : args.path.endsWith(".json")
                  ? "json"
                  : "tsx",
            }));
          },
        },
      ],
    });
    bundles.push(
      runtime,
      ...build.outputFiles
        .filter((f) => f.path.endsWith(".js"))
        .map((f) => f.text),
    );
    for (const css of build.outputFiles.filter((f) => f.path.endsWith(".css")))
      markup += "<style>" + css.text + "</style>";
  }
  if (seq !== rev) return;
  const guard =
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'\"><meta name=\"viewport\" content=\"width=device-width\"><script>const report=(...a)=>parent.postMessage({previewError:a.map(String).join(\" \").slice(0,800),revision:" +
    rev +
    '},"*");window.onerror=m=>report(m);onunhandledrejection=e=>report(e.reason);console.error=report;addEventListener("click",e=>{if(e.target.closest?.("a")&&!e.target.closest("a").getAttribute("href")?.startsWith("#"))e.preventDefault()},true)</script>';
  preview.setState({
    run: project.id,
    html:
      "<!doctype html>" +
      guard +
      markup.replace(/<meta[^>]*http-equiv[^>]*>/gi, "") +
      bundles.map((s) => "<script>" + escapeScript(s) + "</script>").join(""),
    mobile,
    errors: [],
    revision: rev,
  });
  await new Promise((r) => setTimeout(r, 2800));
}
let last: Project["history"] | undefined;
export function refresh(project: Project | null) {
  if (last === project?.history) return;
  last = project?.history;
  const rev = ++seq;
  if (!project) {
    preview.setState({ html: "", open: false, errors: [] });
    return;
  }
  done = render(project, rev).catch((e) => {
    if (seq === rev)
      preview.setState({
        run: project.id,
        html: "",
        errors: [String(e).slice(0, 800)],
      });
  });
}
export async function diagnostics(run: string) {
  await Promise.race([done, new Promise((r) => setTimeout(r, 15000))]);
  const s = preview.getState();
  return s.run === run ? s.errors : [];
}
