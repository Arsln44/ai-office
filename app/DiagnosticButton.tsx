import { useState } from "react";
import { exportRun } from "./diagnostics";
import { useRun } from "./engine";
import { player } from "./replay";
export function DiagnosticButton({ id }: { id: string }) {
  const running = useRun((s) => s.running && s.runId === id);
  const playback = player((s) => s.active);
  const [error, fail] = useState(false);
  if (!id || running || playback) return null;
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          fail(false);
          void exportRun(id).catch(() => fail(true));
        }}
      >
        Tanılama dosyası indir
      </button>
      <p>
        Bu dosya proje içeriğini ve AI konuşmalarını içerir; API key&apos;lerin
        dahil değildir.
      </p>
      {error && <small role="alert">Tanılama dosyası indirilemedi.</small>}
    </div>
  );
}
