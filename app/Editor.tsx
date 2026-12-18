import { themes } from "./look";
import { Offices } from "./Offices";
import { useEffect } from "react";
import { analyze, categories, table, wallItem } from "./layoutData";
import {
  studio,
  defaults,
  assign,
  cancel,
  commit,
  modify,
  place,
  remove,
  select,
  undo,
  editOffice,
} from "./studio";
import { useOffice } from "./store";
import { useRun } from "./engine";
import { PencilRuler } from "lucide-react";
import "./studio.css";

export function EditButton({ icon = false }: { icon?: boolean }) {
  const busy = useRun((s) => s.running),
    demo = useOffice((s) => s.demo);
  return (
    <button
      disabled={busy || demo}
      aria-label={icon ? "Edit office" : "Open layout editor"}
      title="Ofisi düzenle"
      onClick={editOffice}
    >
      {icon ? <PencilRuler size={18} /> : "Edit office"}
    </button>
  );
}
export function Editor() {
  const { draft: d, selected, past, future, library, fault, tool } = studio();
  const team = useOffice((s) => s.team);
  useEffect(() => {
    if (!d) return;
    function key(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "Escape") cancel();
      if (
        (e.ctrlKey || e.metaKey) &&
        ["z", "y"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        undo(e.key.toLowerCase() === "y" || e.shiftKey);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [d]);
  if (!d) return null;
  const o = d.items.find((i) => i.id === selected),
    error = analyze(d, team).error;
  const choices = [0, 1, 2]
    .map((i) => defaults(i))
    .concat(library.saved.filter((l) => l.theme === d.theme));
  return (
    <>
      <div className="editbar">
        <strong>Office studio</strong>
        <input
          aria-label="Layout name"
          value={d.name}
          onChange={(e) => modify((a) => (a.name = e.target.value))}
        />
        <button disabled={!past.length} onClick={() => undo()}>
          Undo
        </button>
        <button disabled={!future.length} onClick={() => undo(true)}>
          Redo
        </button>
        <button onClick={cancel}>Cancel</button>
        <button
          className="save"
          disabled={!!error || !d.name.trim()}
          onClick={() => void commit()}
        >
          Save layout
        </button>
      </div>
      <div className="palette">
        <Offices />
        <h3>Object library</h3>
        {Object.entries({
          "Bu ofise özel": [themes.find((t) => t.id === d.theme)!.special],
          ...categories,
        }).map(([label, items]) => (
          <details open key={label}>
            <summary>{label}</summary>
            <div>
              {items.map((k) => (
                <button
                  key={k}
                  aria-pressed={tool === k}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", k)}
                  onClick={() => {
                    if (k === "Table" || k === "Oval")
                      modify((a) => {
                        const m = a.items.find(table);
                        if (m) m.kind = k;
                        else studio.setState({ tool: k });
                      });
                    else studio.setState({ tool: k, selected: "" });
                  }}
                >
                  {k}
                </button>
              ))}
            </div>
          </details>
        ))}
      </div>
      <div className="inspector">
        <h3>{o?.kind || "Properties"}</h3>
        {o ? (
          <>
            <p>
              Grid {o.x}, {o.z} · {o.r * 90}°
            </p>
            {o.slot !== undefined && (
              <label>
                Assigned agent
                <select
                  value={team.find((a) => a.id === o.slot)?.id ?? ""}
                  onChange={(e) => assign(+e.target.value, o.slot!)}
                >
                  <option disabled value="">
                    Vacant
                  </option>
                  {team.map((a) => (
                    <option key={a.uid} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              disabled={wallItem(o.kind)}
              onClick={() =>
                modify(
                  (a) =>
                    (a.items.find((i) => i.id === selected)!.r = (o.r + 1) % 4),
                )
              }
            >
              Rotate 90°
            </button>
            <button
              disabled={table(o)}
              onClick={() => place([o.x + 1, o.z], o.kind)}
            >
              Duplicate
            </button>
            <button onClick={() => remove(o)}>Delete</button>
          </>
        ) : (
          <p>Drag an item onto the grid or select a desk.</p>
        )}
        <h3>Team</h3>
        {team.map((a) => (
          <button
            style={{ borderLeft: "5px solid " + a.color }}
            key={a.uid}
            draggable
            onDragStart={(e) =>
              e.dataTransfer.setData("text/plain", "agent:" + a.id)
            }
            onClick={() =>
              select(d.items.find((i) => i.slot === a.id)?.id ?? "")
            }
          >
            {a.name} · {d.items.find((i) => i.slot === a.id)?.x}
          </button>
        ))}
        <h3>Room</h3>
        <label>
          Size
          <select
            value={d.edge}
            onChange={(e) => modify((a) => (a.edge = +e.target.value))}
          >
            {["Small", "Medium", "Large"].map((s, i) => (
              <option key={s} value={8 + 4 * i}>
                {s}
              </option>
            ))}
          </select>
        </label>
        {(["wall", "floor"] as const).map((key) => (
          <label key={key}>
            {key}
            <select
              value={d[key]}
              onChange={(e) => modify((a) => (a[key] = e.target.value))}
            >
              <option value="">Theme</option>
              {Object.entries(
                key === "floor"
                  ? { Oak: "#d3ab85", Ash: "#bba999", Stone: "#abb5bf" }
                  : { Cream: "#eedbc0", Sage: "#b7c9bc", Mist: "#c6cfdf" },
              ).map(([name, c]) => (
                <option key={name} value={c}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Layouts
          <select
            value=""
            onChange={(e) =>
              modify((a) =>
                Object.assign(a, structuredClone(choices[+e.target.value])),
              )
            }
          >
            <option value="" disabled>
              Choose layout
            </option>
            {choices.map((l, i) => (
              <option key={i} value={i}>
                {i >= 3 ? "Saved · " : ""}
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <button onClick={() => modify((a) => Object.assign(a, defaults()))}>
          Reset layout
        </button>
      </div>
      <div className="validity" role="status" data-error={!!error}>
        {error ||
          fault ||
          (tool && "Place " + tool + " on the grid") ||
          team.length +
            " agents · " +
            d.items.filter((i) => i.kind === "Desk").length +
            " desks · All paths clear"}
      </div>
    </>
  );
}
