import { create } from "zustand";
import { snapshot } from "./context";
export const useSandbox = create(() => ({
  enabled: false,
  active: {} as Record<string, number>,
}));
type Result = { ok: boolean; output: string; error?: string };
// Only fixed, locally installed runtime assets are fetched by the parent.
// The child has a unique opaque origin and passes its private port to the worker.
const frameHTML = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:">
<script>
onmessage=({data,ports:[port]})=>{
const url=URL.createObjectURL(new Blob([data.source],{type:'text/javascript'}))
const worker=new Worker(url)
onmessage=()=>worker.terminate()
worker.postMessage(data.payload,[port])
}
</script>`;
async function asset(path: string) {
  const r = await fetch(path, { credentials: "omit", redirect: "error" });
  if (!r.ok) throw Error("Missing runtime asset " + path);
  return r;
}
async function runtime(python: boolean) {
  let source = await (await asset("/isolated.js")).text();
  const resources: Record<string, ArrayBuffer> = {};
  if (python) {
    const scripts = await Promise.all(
      ["pyodide.js", "pyodide.asm.js"].map(async (name) =>
        (await asset("/python/" + name)).text(),
      ),
    );
    source = scripts.join("\n;\n") + "\n;\n" + source;
    await Promise.all(
      ["pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"].map(
        async (name) => {
          resources[name] = await (
            await asset("/python/" + name)
          ).arrayBuffer();
        },
      ),
    );
  }
  return { source, resources };
}
export async function execute(
  entry: string,
  files: Record<string, string>,
  signal: AbortSignal,
): Promise<Result> {
  const { source, resources } = await runtime(entry.endsWith(".py"));
  signal.throwIfAborted();
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.setAttribute("sandbox", "allow-scripts");
    const channel = new MessageChannel();
    function finish(result: Result) {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      channel.port1.close();
      frame.contentWindow?.postMessage("stop", "*");
      frame.remove();
      resolve(result);
    }
    const fail = (error: string) => finish({ ok: false, output: "", error });
    const cancel = () => fail("Stopped");
    signal.addEventListener("abort", cancel, { once: true });
    let timer = setTimeout(() => fail("Runtime startup timed out"), 30000);
    channel.port1.onmessage = ({ data }) => {
      if (data.ready) {
        clearTimeout(timer);
        timer = setTimeout(
          () => fail("Execution timed out after 5 seconds"),
          5000,
        );
      } else finish(data);
    };
    frame.onload = () =>
      frame.contentWindow?.postMessage(
        { source, payload: { files, entry, resources } },
        "*",
        [channel.port2, ...Object.values(resources)],
      );
    frame.srcdoc = frameHTML;
    document.body.appendChild(frame);
  });
}
export async function testFiles(
  run: string,
  task: number,
  tester: string,
  signal: AbortSignal,
  log: (s: string) => void,
) {
  const files = snapshot(run);
  const sources = Object.fromEntries(files.map((f) => [f.path, f.content]));
  const results = [];
  for (const ext of [".py", ".js"]) {
    const code = files.filter((f) => f.path.endsWith(ext));
    const tests = code.filter((f) =>
      /(^|\/)(test_|tests?\/)|[._](test|spec)\.|_test\.|(^|\/)tests?\./i.test(
        f.path,
      ),
    );
    const candidates = tests.length
      ? tests
      : code.filter((f) => f.task === task);
    for (const f of candidates.slice(0, 3)) {
      signal.throwIfAborted();
      log("Tester · Running " + f.path);
      function mark(delta: number) {
        useSandbox.setState((s) => ({
          active: { ...s.active, [tester]: (s.active[tester] || 0) + delta },
        }));
      }
      mark(1);
      const result = await execute(f.path, sources, signal).finally(() =>
        mark(-1),
      );
      signal.throwIfAborted();
      log(
        f.path +
          " · " +
          (result.ok ? "Completed" : "Failed") +
          "\n" +
          result.output +
          (result.error || ""),
      );
      results.push({ path: f.path, ...result });
    }
  }
  return results;
}
