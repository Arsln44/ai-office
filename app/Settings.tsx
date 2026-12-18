import { switchOffice } from "./studio";
import { Offices } from "./Offices";
import dynamic from "next/dynamic";
const TourSettings = dynamic(
  () => import("./Explore").then((m) => m.TourSettings),
  { ssr: false },
);
import { EditButton } from "./Editor";
import { MeetingSettings } from "./MeetingSettings";
import { Alerts } from "./Alerts";
import { themes, look } from "./look";
import { Play, Square } from "lucide-react";
import { RunSettings } from "./Board";
import { Connections, type RequestUnlock } from "./Connections";
import { useRun } from "./engine";
import { History } from "./Extras";
import { demo, set, useOffice } from "./store";
import { strings } from "./strings";

export function Settings({
  requestUnlock,
  ready,
}: {
  requestUnlock: RequestUnlock;
  ready: boolean;
}) {
  const { winter, demo: playing } = useOffice();
  const theme = look((s) => s.theme);
  const running = useRun((s) => s.running);
  return (
    <>
      <Connections requestUnlock={requestUnlock} ready={ready} />
      <RunSettings />
      <EditButton />
      <TourSettings />
      <MeetingSettings />
      <details className="panel-card">
        <summary>{strings.office.title}</summary>
        <Offices />
        <label>
          Office theme
          <select
            value={theme.id}
            onChange={(e) => void switchOffice(e.target.value)}
          >
            {themes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            disabled={theme.id !== "winter"}
            checked={winter && theme.id === "winter"}
            onChange={(e) => {
              set({ winter: e.target.checked });
              localStorage.setItem("winter", String(e.target.checked));
            }}
          />{" "}
          {strings.office.winter}
        </label>
        <Alerts />
        <button disabled={running} onClick={demo}>
          {playing ? <Square size={16} /> : <Play size={16} />}
          {playing ? strings.office.stopDemo : strings.office.demo}
        </button>
      </details>
      <History />
    </>
  );
}
