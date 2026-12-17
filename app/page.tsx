"use client";
import dynamic from "next/dynamic";
import { Boxes, UsersRound, House } from "lucide-react";
import { useOffice, set } from "./store";
const Office = dynamic(() => import("./Office"), { ssr: false });
export default function Home() {
  const { team, selected } = useOffice();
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
        </section>
        <aside>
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
              <small>Idle</small>
            </button>
          ))}
        </aside>
      </main>
    </>
  );
}
