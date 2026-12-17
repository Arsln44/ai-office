"use client";
import { Board, Goal } from "./Board";
import { useRun } from "./engine";
import { Settings } from "./Settings";
import dynamic from "next/dynamic";
import { Boxes, UsersRound, House } from "lucide-react";
import { useOffice, set, demo } from "./store";
const Office = dynamic(() => import("./Office"), { ssr: false });
export default function Home() {
  const running = useRun((s) => s.running);
  const { team, selected, states } = useOffice();
  return (
    <>
      <header>
        <i>
          <Boxes />
        </i>{" "}
        AI Office{" "}
        <small>
          <House size={16} /> Main workspace
        </small>
      </header>
      <main>
        <section>
          <Office />
          <Goal />
        </section>
        <aside>
          <Board />
          <fieldset disabled={running}>
            <Settings />
            <button onClick={demo}>
              {useOffice.getState().demo ? "Stop demo" : "▷ Animation demo"}
            </button>
            <h2>
              <UsersRound /> Team <small>{team.length}</small>
            </h2>
            {team.map((a) => (
              <button
                key={a.id}
                className={selected === a.id ? "active" : ""}
                onClick={() => set({ selected: a.id })}
              >
                <b style={{ background: a.color }}>• ᴗ •</b>
                <div>
                  {a.name}
                  <p>{a.role}</p>
                </div>
                <small>{states[a.id]?.split(":")[0] || "Idle"}</small>
              </button>
            ))}
          </fieldset>
        </aside>
      </main>
    </>
  );
}
