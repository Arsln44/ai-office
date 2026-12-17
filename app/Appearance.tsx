import { useState } from "react";
import dynamic from "next/dynamic";
import { wardrobe, type Outfit } from "./look";
import type { Agent } from "./client";
const Avatar = dynamic(() => import("./People").then((m) => m.Avatar), {
  ssr: false,
});
export function Appearance({
  agent,
  edit,
}: {
  agent: Agent;
  edit: (changes: Partial<Agent>) => void;
}) {
  const [open, toggle] = useState(false);
  const outfit = agent.outfit ?? {};
  return (
    <details onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>Appearance</summary>
      {open && (
        <>
          <div style={{ height: 185, background: "#ede8fd", borderRadius: 15 }}>
            <Avatar agent={agent} />
          </div>
          {wardrobe.map((part) => (
            <label key={part.id}>
              {part.title}
              <select
                aria-label={part.title}
                value={outfit[part.id] ?? ""}
                onChange={(e) =>
                  edit({
                    outfit: { ...outfit, [part.id]: e.target.value } as Outfit,
                  })
                }
              >
                <option value="">Default</option>
                {part.id === "hair" ? (
                  <>
                    <option value="#b0754a">Honey</option>
                    <option value="#302a3b">Midnight</option>
                    <option value="#ce9e9d">Rose</option>
                  </>
                ) : part.id === "shirt" ? (
                  <>
                    <option value="#556481">Navy knit</option>
                    <option value="#629887">Sage knit</option>
                    <option value="#be8179">Clay knit</option>
                  </>
                ) : (
                  <>
                    <option value="on">Wear</option>
                    <option value="off">Remove</option>
                  </>
                )}
              </select>
            </label>
          ))}
          <button type="button" onClick={() => edit({ outfit: {} })}>
            Reset look
          </button>
        </>
      )}
    </details>
  );
}
