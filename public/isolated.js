// Loaded as text by the trusted parent. Runs only inside a disposable,
// opaque-origin worker. No provider credentials or application state.
self.onmessage = async ({
  data: { files, entry, resources },
  ports: [port],
}) => {
  const send = port.postMessage.bind(port);
  let output = "";
  const write = (...args) => {
    if (output.length < 8192)
      output += (args.join(" ") + "\n").slice(0, 8192 - output.length);
  };
  const blocked = () => {
    throw Error("Network unavailable in test worker");
  };
  try {
    const python = entry.endsWith(".py");
    let py;
    if (python) {
      self.fetch = async (url) => {
        const file = new URL(url).pathname.slice(1);
        if (!Object.hasOwn(resources, file)) return blocked();
        return new Response(resources[file], {
          headers: {
            "Content-Type": file.endsWith(".wasm")
              ? "application/wasm"
              : "application/octet-stream",
          },
        });
      };
      py = await loadPyodide({
        indexURL: "https://offline.invalid/",
        stdout: write,
        stderr: write,
        stdin: () => null,
      });
      py.FS.mkdirTree("/project");
      py.FS.chdir("/project");
      for (const [path, source] of Object.entries(files)) {
        if (path.includes("/"))
          py.FS.mkdirTree("/project/" + path.slice(0, path.lastIndexOf("/")));
        py.FS.writeFile("/project/" + path, source);
      }
    }
    for (const key of [
      "fetch",
      "XMLHttpRequest",
      "WebSocket",
      "EventSource",
      "WebTransport",
      "Worker",
      "SharedWorker",
      "importScripts",
      "BroadcastChannel",
    ]) {
      Object.defineProperty(self, key, {
        value: blocked,
        configurable: false,
        writable: false,
      });
    }
    send({ ready: true });
    if (python) {
      py.globals.set("entry_path", entry);
      await py.runPythonAsync(`import sys, os, runpy
sys.path[:0]=[os.getcwd(),os.path.dirname(os.path.abspath(entry_path))]
try:
    runpy.run_path(entry_path,run_name="__main__")
except SystemExit as e:
    if e.code: raise
finally:
    sys.stdout.flush()
    sys.stderr.flush()`);
    } else {
      const cache = new Map();
      function run(path) {
        if (cache.has(path)) return cache.get(path).exports;
        if (!Object.hasOwn(files, path))
          throw Error("Module unavailable: " + path);
        const mod = { exports: {} };
        cache.set(path, mod);
        const require = (name) => {
          if (!name.startsWith("."))
            throw Error("Only project modules supported");
          const url = new URL(name, "https://offline.invalid/" + path);
          const key = decodeURIComponent(url.pathname.slice(1));
          return run(Object.hasOwn(files, key) ? key : key + ".js");
        };
        const result = new Function(
          "module",
          "exports",
          "require",
          "console",
          '"use strict";\n' + files[path],
        )(mod, mod.exports, require, {
          log: write,
          error: write,
          warn: write,
          info: write,
          assert: (ok, ...args) => {
            if (!ok) throw Error(args.join(" ") || "Assertion failed");
          },
        });
        return result ?? mod.exports;
      }
      await run(entry);
    }
    send({ ok: true, output });
  } catch (e) {
    send({
      ok: false,
      output,
      error: String(
        e?.message || (e?.errno ? "Filesystem error " + e.errno : e),
      ).slice(0, 4096),
    });
  }
};
