import { Minus, ArrowRight } from "lucide-react";
import { useState } from "react";
import { chat, settings, type Card } from "./checkpoints";
import { strings } from "./strings";
import type { Agent } from "./client";
import "./dialogue.css";
const c = strings.talk;
export function Portrait({ agent: a }: { agent: Agent }) {
  const i = a.id % 5;
  const wear = (part: string, on: boolean) =>
    a.outfit?.[part] ? a.outfit[part] === "on" : on;
  const hair =
    a.outfit?.hair ||
    ["#543c41", "#785543", "#393342", "#a66c4e", "#614539"][i];
  return (
    <svg viewBox="0 0 140 145" aria-hidden="true">
      <circle cx="70" cy="74" r="64" fill={a.color} opacity=".28" />
      <path
        d="M30 137Q34 99 70 99T110 137Q70 154 30 137"
        fill={a.outfit?.shirt || a.color}
      />
      <rect x="18" y="12" width="104" height="100" rx="44" fill={hair} />
      {i === 0 && <circle cx="70" cy="18" r="18" fill={hair} />}
      <rect x="24" y="34" width="92" height="79" rx="38" fill="#ffdabd" />
      <path
        d={
          i % 2
            ? "M18 68Q21 5 73 15T121 62L80 42L85 56L50 42Z"
            : "M19 72Q14 11 70 14T120 67Q95 60 83 36Q69 57 19 72"
        }
        fill={hair}
      />
      {[49, 91].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="75" rx="5" ry="7" fill="#402d30" />
          <circle cx={x + 1} cy="72" r="2" fill="white" />
          <ellipse cx={x} cy="90" rx="8" ry="4" fill="#ec9886" opacity=".5" />
          {wear("glasses", i === 1) && (
            <circle
              cx={x}
              cy="75"
              r="18"
              fill="none"
              stroke="#463f44"
              strokeWidth="3"
            />
          )}
        </g>
      ))}
      {wear("glasses", i === 1) && (
        <path d="M67 74h6" stroke="#463f44" strokeWidth="3" />
      )}
      {wear("headphones", i === 2) && (
        <path
          d="M17 83V63a53 53 0 01106 0v20"
          stroke={a.color}
          strokeWidth="11"
          fill="none"
        />
      )}
      {wear("hat", i === 3) && (
        <path d="M15 44Q35 -25 106 13L126 44Z" fill={a.color} />
      )}
      {wear("bow", i === 4) && (
        <path d="M85 14L123 38V10L86 38Z" fill={a.color} />
      )}
      {wear("scarf", false) && (
        <path d="M42 113h56" stroke="#897262" strokeWidth="9" />
      )}
      <path
        className="mouth"
        d="M64 91Q70 99 76 91Z"
        fill="#a45953"
        stroke="#a45953"
        strokeWidth="2"
      />
    </svg>
  );
}
export function Preferences() {
  const prefs = settings();
  return (
    <fieldset>
      <legend>{c.title}</legend>
      {(Object.keys(prefs) as (keyof typeof prefs)[]).map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={prefs[k]}
            disabled={k !== "auto" && prefs.auto}
            onChange={(e) => {
              settings.setState({ [k]: e.target.checked });
              localStorage.setItem(k, String(e.target.checked));
            }}
          />
          {c[k]}
        </label>
      ))}
    </fieldset>
  );
}
export function Notice() {
  const { mini, card } = chat();
  return mini && card ? (
    <button onClick={() => chat.setState({ mini: false })}>
      {card.agent.name} · {card.kind === "typing" ? c.typing : c.wait}
    </button>
  ) : null;
}
export function Dialogue() {
  const { card, mini } = chat();
  if (!card) return null;
  return (
    <div className="shade" hidden={mini}>
      <div className="talk" role="dialog" aria-label={card.agent.name}>
        <div className={card.kind === "typing" ? "talking" : ""}>
          <Portrait agent={card.agent} />
          <strong>{card.agent.name}</strong>
          <small style={{ background: card.agent.color }}>
            {card.agent.role}
          </small>
        </div>
        <button
          className="min-talk"
          aria-label={c.min}
          onClick={() => chat.setState({ mini: true })}
        >
          <Minus size={16} />
        </button>
        <Reply
          key={
            card.kind +
            card.index +
            card.question?.id +
            (card.kind === "typing" ? "" : card.text)
          }
          {...card}
        />
      </div>
    </div>
  );
}
function Reply({
  kind,
  text,
  question: q,
  index,
  total,
  previous,
  history,
}: Card) {
  const send = chat((s) => s.send);
  const [picked, pick] = useState<string[]>([]);
  const [value, write] = useState(previous ?? "");
  const [edit, toggle] = useState(false);
  const answer = [...picked, value.trim()].filter(Boolean).join(", ");
  const ask = kind === "ask";
  return (
    <div className="lines">
      {ask && (
        <small>
          {c.discover} · {(index ?? 0) + 1} / {total}
        </small>
      )}
      {history?.slice(-1).map((h) => (
        <small key={h.question}>
          {h.question} <ArrowRight size={14} /> {h.answer}
        </small>
      ))}
      <p aria-live="polite">
        {text}
        {kind === "typing" && <em> {c.typing}</em>}
      </p>
      <div className="choices">
        {q?.options.map((o) => (
          <button
            key={o}
            aria-pressed={picked.includes(o)}
            onClick={() => {
              if (q.type === "single") send(o);
              else
                pick(
                  picked.includes(o)
                    ? picked.filter((x) => x !== o)
                    : [...picked, o],
                );
            }}
          >
            {o}
          </button>
        ))}
        {ask && <button onClick={() => send("", "decide")}>{c.decide}</button>}
        {kind === "plan" &&
          c.chips.map((v) => (
            <button key={v} onClick={() => send(v, "edit")}>
              {v}
            </button>
          ))}
        {(ask || edit) && (
          <input
            aria-label={c.other}
            placeholder={ask ? c.other : c.change}
            value={value}
            onChange={(e) => write(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && answer)
                send(answer, ask ? "next" : "edit");
            }}
          />
        )}
        {!!index ||
        (kind === "summary" && history?.length) ||
        kind === "decision" ? (
          <button onClick={() => send("", "back")}>{c.back}</button>
        ) : null}
        {["summary", "plan", "final"].includes(kind) && (
          <button onClick={() => toggle(!edit)}>
            {kind === "plan" ? c.change : kind === "final" ? c.fix : c.edit}
          </button>
        )}
        {kind !== "typing" && (
          <button
            className="primary"
            disabled={(ask || edit) && !answer}
            onClick={() => send(answer, edit ? "edit" : "next")}
          >
            {edit ? c.send : c[kind]}
          </button>
        )}
      </div>
    </div>
  );
}
