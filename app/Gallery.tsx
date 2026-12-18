import { useState, useRef } from "react";
import {
  ArrowUpRight,
  PanelsTopLeft,
  Smartphone,
  ChartSpline,
  CalendarRange,
  BriefcaseBusiness,
  BookOpen,
  ScanSearch,
  Rocket,
} from "lucide-react";
import templates from "../templates/gallery.json";
import catalog from "./catalog.json";
import { useRun } from "./engine";
import { useOffice } from "./store";
export type Template = (typeof templates)[number];
export function Gallery({
  choose,
}: {
  choose: (t: Template) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    [group, filter] = useState("All");
  const busy = useRun((s) => s.running),
    empty = useRun((s) => !s.goal),
    team = useOffice((s) => s.team);
  return (
    <>
      {empty && (
        <div className="starter">
          <strong>What would you like to do?</strong>
          <div>
            {templates.slice(0, 3).map((t) => (
              <button key={t.id} disabled={busy} onClick={() => choose(t)}>
                {t.title} <ArrowUpRight size={16} aria-hidden />
              </button>
            ))}
          </div>
        </div>
      )}
      <button disabled={busy} onClick={() => dialog.current?.showModal()}>
        Browse templates
      </button>
      <dialog className="market" ref={dialog}>
        <button className="dismiss" onClick={() => dialog.current?.close()}>
          Close
        </button>
        <h1>What would you like to do?</h1>
        <div className="filters">
          {["All", ...new Set(templates.map((t) => t.category))].map((g) => (
            <button
              key={g}
              aria-pressed={g === group}
              onClick={() => filter(g)}
            >
              {g}
            </button>
          ))}
        </div>
        <div className="shelves">
          {templates.map((t, i) => {
            const Icon = [
              PanelsTopLeft,
              Smartphone,
              ChartSpline,
              CalendarRange,
              BriefcaseBusiness,
              BookOpen,
              ScanSearch,
              Rocket,
            ][i];
            const added = t.team.filter(
              (id) => !team.some((a) => a.packageId === id),
            );
            return group !== "All" && group !== t.category ? null : (
              <article key={t.id}>
                <div
                  className="art"
                  style={{
                    background: ["#ded6f8", "#cde6df", "#ffdfbc", "#f6d7da"][
                      i % 4
                    ],
                  }}
                >
                  <Icon />
                </div>
                <h2>{t.title}</h2>
                <p>{t.goal}</p>
                <small>
                  {t.team
                    .map((id) => catalog.find((a) => a.id === id)?.name)
                    .join(" · ")}
                </small>
                <footer>
                  {added.length} new agents
                  <button
                    disabled={busy}
                    onClick={() => {
                      dialog.current?.close();
                      void choose(t);
                    }}
                  >
                    Start {t.title}
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      </dialog>
    </>
  );
}
