import { useEffect, useState } from "react";
import { get, set } from "idb-keyval";
import { useRun } from "./engine";
import { chat } from "./checkpoints";
import { player } from "./replay";
const key = "office-alerts-v1";
async function send(title: string) {
  if (
    player.getState().active ||
    !("Notification" in window) ||
    Notification.permission !== "granted" ||
    !(await get(key))
  )
    return;
  try {
    const options = { tag: "ai-office" };
    if ("serviceWorker" in navigator) {
      await navigator.serviceWorker.register("/office-notify.js");
      const sw = await navigator.serviceWorker.ready;
      await sw.showNotification(title, options);
    } else new Notification(title, options);
  } catch {
    try {
      new Notification(title);
    } catch {}
  }
}
export function useAlerts() {
  useEffect(() => {
    const unChat = chat.subscribe(({ card }, old) => {
      if (
        card &&
        card !== old.card &&
        card.kind !== "typing" &&
        card.kind !== "decision"
      )
        void send(
          card.kind === "final"
            ? "Your delivery is ready"
            : card.agent.name + " needs your reply",
        );
    });
    const unRun = useRun.subscribe((s, old) => {
      if (
        !s.running &&
        old.running &&
        !s.resumable &&
        s.tasks.length &&
        s.tasks.every((t) => t.status === 3) &&
        !s.brief.approved.includes("deliver")
      )
        void send("Your project is complete");
    });
    return () => {
      unChat();
      unRun();
    };
  }, []);
}
export function Alerts() {
  const [enabled, select] = useState(false),
    [info, show] = useState("");
  useEffect(() => {
    get(key).then((value) =>
      select(
        !!value &&
          "Notification" in window &&
          Notification.permission === "granted",
      ),
    );
  }, []);
  return (
    <>
      <button
        aria-pressed={enabled}
        onClick={async () => {
          if (!("Notification" in window)) {
            show("Notifications are unavailable in this browser.");
            return;
          }
          if (
            !enabled &&
            (await Notification.requestPermission()) !== "granted"
          ) {
            show("Allow notifications in browser settings to enable alerts.");
            return;
          }
          await set(key, !enabled);
          select(!enabled);
          show("");
        }}
      >
        {enabled ? "Disable notifications" : "Enable notifications"}
      </button>
      <p>{info}</p>
    </>
  );
}
