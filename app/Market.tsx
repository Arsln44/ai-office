import { Store, Check } from "lucide-react";
import { useState, useRef } from "react";
import catalog from "./catalog.json";
import { Portrait } from "./Dialogue";
import { recruit } from "./roster";
import { useOffice } from "./store";
import { desks } from "./routes";
import type { ModelProvider } from "./models";
import "./market.css";
export function Market({
  disabled,
  provider,
}: {
  disabled: boolean;
  provider?: ModelProvider;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const team = useOffice((s) => s.team);
  const [q, search] = useState(""),
    [category, filter] = useState("All"),
    [pending, set] = useState(false),
    [error, warn] = useState("");
  return (
    <>
      <button disabled={disabled} onClick={() => ref.current?.showModal()}>
        <Store size={16} /> Agent store
      </button>
      <dialog ref={ref} className="market">
        <button className="dismiss" onClick={() => ref.current?.close()}>
          Close
        </button>
        <h1>Agent store</h1>
        <input
          placeholder="Search specialists"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <div className="filters">
          {[
            "All",
            "Software",
            "Research",
            "Marketing",
            "Content",
            "Business",
          ].map((v) => (
            <button
              aria-pressed={v === category}
              key={v}
              onClick={() => filter(v)}
            >
              {v}
            </button>
          ))}
        </div>
        {team.length >= desks.length && (
          <p>Remove a teammate to free a desk.</p>
        )}
        {error}
        <div className="shelves">
          {["All", "Business"].includes(category) &&
            "ada meeting assistant toplantı asistanı".includes(
              q.toLowerCase(),
            ) && (
              <article>
                <Portrait agent={{ ...team[0], color: "#657888", id: 1 }} />
                <h2>Ada</h2>
                <strong>Meeting assistant · Toplantı Asistanı</strong>
                <p>
                  Records decisions, owners and open questions. Uses a low-cost
                  model on the coordinator’s provider.
                </p>
                <footer>Built in · On team</footer>
              </article>
            )}
          {catalog.map((p) => {
            if (
              (category !== "All" && p.category !== category) ||
              ![p.name, p.role, p.description, ...p.skills]
                .join(" ")
                .toLowerCase()
                .includes(q.trim().toLowerCase())
            )
              return null;
            const added = team.some((a) => a.packageId === p.id);
            return (
              <article key={p.id}>
                <Portrait
                  agent={{
                    ...team[0],
                    id: [
                      "bow",
                      "glasses",
                      "headphones",
                      "hat",
                      "scarf",
                    ].indexOf(p.accessory),
                    color: p.color,
                  }}
                />
                <h2>{p.name}</h2>
                <strong>{p.role}</strong>
                <p>{p.description}</p>
                {p.skills.map((s) => (
                  <small key={s}>
                    <Check size={14} />
                    {s}
                  </small>
                ))}
                <footer>
                  {p.tier} · v{p.version}
                  <button
                    disabled={
                      disabled ||
                      added ||
                      pending ||
                      team.length >= desks.length
                    }
                    onClick={async () => {
                      set(true);
                      try {
                        await recruit([p.id], provider);
                      } catch {
                        warn("Could not add agent");
                      } finally {
                        set(false);
                      }
                    }}
                  >
                    {added ? "On team" : "Add " + p.name}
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
