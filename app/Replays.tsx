import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  play,
  capture,
  player,
  library,
  samples,
  finish,
  type Tape,
} from "./replay";
import { useRun } from "./engine";
import "./replays.css";
export function Replays() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [saved, update] = useState<Tape[]>([]);
  const running = useRun((s) => s.running);
  const state = player();
  useEffect(() => capture(), []);
  if (state.active)
    return (
      <div className="playback">
        {state.reply && <span>{state.reply}</span>}
        <strong>{state.title}</strong>
        <progress value={state.time} max={state.end} />
        <button
          onClick={() =>
            state.time >= state.end
              ? finish()
              : player.setState({ paused: !state.paused })
          }
        >
          {state.time >= state.end
            ? "Done"
            : state.paused
              ? "Resume replay"
              : "Pause replay"}
        </button>
        <select
          aria-label="Playback speed"
          value={state.speed}
          onChange={(e) => player.setState({ speed: Number(e.target.value) })}
        >
          {[1, 2, 4, 8].map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
        <button onClick={finish}>Exit replay</button>
      </div>
    );
  return (
    <>
      <button
        className="watch"
        disabled={running}
        onClick={async () => {
          update(await library.list());
          dialog.current?.showModal();
        }}
      >
        Watch demo
      </button>
      <dialog ref={dialog} className="market">
        <button className="dismiss" onClick={() => dialog.current?.close()}>
          Close
        </button>
        <h1>Office cinema</h1>
        <p>Watch a sample or revisit a saved run. Playback uses no AI calls.</p>
        {state.error}
        {[...samples, ...saved].map((t) => (
          <div className="reel" key={t.id}>
            <button
              onClick={() => {
                dialog.current?.close();
                play(t);
              }}
            >
              <Play size={16} /> {t.title}
            </button>
            {!samples.includes(t) && (
              <button
                onClick={async () => {
                  await library.remove(t.id);
                  update(await library.list());
                }}
              >
                Delete recording
              </button>
            )}
          </div>
        ))}
      </dialog>
    </>
  );
}
