import { Volume2, VolumeX } from "lucide-react";
import { useState, useEffect } from "react";
import { get, set } from "idb-keyval";
import { useRun } from "./engine";
let audio: AudioContext | undefined;
function tone(hz: number) {
  if (!audio) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.value = hz;
  gain.gain.setValueAtTime(0.06, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.32);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.33);
}
export function Sound() {
  const [enabled, enable] = useState(false);
  useEffect(
    () =>
      useRun.subscribe((s, prev) => {
        if (enabled && s.logs.length > prev.logs.length)
          tone(s.logs.length === 1 ? 440 : 660);
      }),
    [enabled],
  );
  return (
    <button
      aria-label="Toggle sounds"
      aria-pressed={enabled}
      onClick={() => {
        if (!enabled) {
          audio ??= new AudioContext();
          tone(520);
        }
        enable(!enabled);
      }}
    >
      {enabled ? <Volume2 /> : <VolumeX />}
    </button>
  );
}
type Snapshot = { date: string; report: string; results: string[] };
export function History() {
  const { tasks, report, running } = useRun();
  const [list, update] = useState<Snapshot[]>([]);
  useEffect(() => {
    get("history").then((x) => update(x || []));
  }, []);
  async function save(next: Snapshot[]) {
    await set("history", next);
    update(next);
  }
  return (
    <details>
      <summary>Local history · {list.length}</summary>
      <p>Saved reports and outputs are unencrypted on this device.</p>
      {!running && tasks.length > 0 && (
        <button
          onClick={() =>
            save(
              [
                {
                  date: new Date().toLocaleString(),
                  report,
                  results: tasks.map((t) => t.task + "\n" + t.output),
                },
                ...list,
              ].slice(0, 10),
            )
          }
        >
          Save this run
        </button>
      )}
      {list.length ? (
        list.map((x, i) => (
          <details key={i}>
            <summary>{x.date}</summary>
            <article>{[x.report, ...x.results].join("\n\n")}</article>
            <button onClick={() => save(list.filter((y) => y !== x))}>
              Delete
            </button>
          </details>
        ))
      ) : (
        <p>No saved runs yet.</p>
      )}
    </details>
  );
}
