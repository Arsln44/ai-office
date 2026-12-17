import { configure, policy, triggers, type Trigger } from "./council";
export function MeetingSettings() {
  const p = policy();
  return (
    <details className="panel-card">
      <summary>Decision meetings</summary>
      <p>
        Enable plan reviews to consult specialists before each plan. Meetings
        use additional model calls.
      </p>
      {(Object.keys(triggers) as Trigger[]).map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={p[k]}
            onChange={(e) => configure({ [k]: e.target.checked })}
          />
          {triggers[k]}
        </label>
      ))}
      <label>
        Calls per meeting
        <input
          type="number"
          min={1}
          max={24}
          value={p.limit}
          onChange={(e) => configure({ limit: Number(e.target.value) })}
        />
      </label>
    </details>
  );
}
