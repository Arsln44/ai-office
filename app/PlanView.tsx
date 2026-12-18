import { Check } from "lucide-react";
import { useEffect, useState, useRef, useMemo } from "react";
import { graphlib, layout } from "@dagrejs/dagre";
import { toPng } from "html-to-image";
import { Download, Minus, Plus, Scan, X } from "lucide-react";
import { useOffice } from "./store";
import { useRun, type Task } from "./engine";
import { useProjects } from "./projects";
import { Portrait } from "./Dialogue";
import { strings } from "./strings";
import { view } from "./planViewState";
import "@fontsource/caveat/700.css";
import "./plan.css";
const c = strings.plan;
type Note = {
  id: string;
  title: string;
  text: string;
  kind: string;
  task?: Task;
  approved?: boolean;
};
const width = 231,
  height = 168;
type Shape = { id: string; kind: string; deps?: number[] };
type Point = { x: number; y: number };
type Link = { v: string; w: string; points: Point[] };
function arrange(cards: Shape[]) {
  const graph = new graphlib.Graph();
  graph.setGraph({
    rankdir: "LR",
    nodesep: 60,
    ranksep: 94,
    marginx: 60,
    marginy: 54,
  });
  graph.setDefaultEdgeLabel(() => ({}));
  const jobs = cards.filter((n) => n.deps || n.kind === "delivery");
  const evidence = cards.filter(
    (n) =>
      n.kind === "answer" || n.kind === "research" || n.kind === "decision",
  );
  const nodes = new Map<string, Point & { width: number; height: number }>();
  const links: Link[] = [];
  if (!jobs.length) {
    nodes.set("empty", { x: 282, y: 184, width: 280, height: 168 });
    return { nodes, links, W: 564, H: 368 };
  }
  for (const n of jobs) graph.setNode(n.id, { width, height });
  for (const n of jobs) {
    if (n.deps) for (const dep of n.deps) graph.setEdge(String(dep), n.id);
    else
      for (const job of jobs)
        if (job.deps && !jobs.some((j) => j.deps?.includes(Number(job.id))))
          graph.setEdge(job.id, n.id);
  }
  layout(graph);
  const rows = Math.ceil(evidence.length / 5),
    columns = Math.min(evidence.length, 5);
  const W = Math.max(982, columns * 294 + 60, graph.graph().width!);
  const gy = rows * 222 + 152;
  const H = gy + 128 + graph.graph().height!;
  const shift = (p: Point) => ({
    x: p.x + (W - graph.graph().width!) / 2,
    y: p.y + gy + 128,
  });
  for (const job of jobs)
    nodes.set(job.id, { ...shift(graph.node(job.id)), width, height });
  for (const edge of graph.edges())
    links.push({ ...edge, points: graph.edge(edge).points.map(shift) });
  nodes.set("goal", { x: W / 2, y: gy, width: 350, height: 188 });
  evidence.forEach((n, i) => {
    const count = Math.min(5, evidence.length - 5 * Math.floor(i / 5));
    const x = W / 2 + ((i % 5) - (count - 1) / 2) * 294,
      y = 126 + Math.floor(i / 5) * 222 + Math.sin(i * 5) * 15;
    nodes.set(n.id, { x, y, width, height });
    links.push({
      v: n.id,
      w: "goal",
      points: [
        { x, y: y + height / 2 },
        { x: W / 2 + (x - W / 2) * 0.18, y: gy - 97 },
      ],
    });
  });
  for (const job of jobs)
    if (job.deps?.length === 0) {
      const p = nodes.get(job.id)!;
      links.push({
        v: "goal",
        w: job.id,
        points: [
          { x: W / 2, y: gy + 94 },
          { x: p.x, y: p.y - height / 2 },
        ],
      });
    }
  return { nodes, links, W, H };
}
export default function PlanView() {
  const { tasks, goal, brief, report } = useRun();
  const team = useOffice((s) => s.team);
  const current = useProjects((s) => s.current);
  const notes = useMemo(() => {
    if (!tasks.length)
      return [
        { id: "empty", title: c.empty, text: "", kind: "empty" },
      ] as Note[];
    const cards: Note[] = [
      {
        id: "goal",
        title: c.goal,
        text: goal,
        kind: "goal",
        approved: brief.approved.includes("confirm"),
      },
    ];
    brief.answers.forEach((a, i) =>
      cards.push({
        id: "a" + i,
        title: a.question,
        text: a.answer,
        kind: "answer",
        approved: i === 0 && brief.approved.includes("discover"),
      }),
    );
    if (brief.research)
      cards.push({
        id: "research",
        kind: "research",
        title: c.research,
        text: brief.research,
      });
    for (const d of brief.decisions || [])
      cards.push({
        id: d.path,
        title: "KARAR · " + d.title,
        text: d.text,
        kind: "decision",
        approved: true,
      });
    for (const task of tasks)
      cards.push({
        id: String(task.id),
        kind: "task",
        title: task.stage || c.task + " " + (task.id + 1),
        text: task.task,
        task,
      });
    if (brief.approved.includes("deliver"))
      cards.push({
        id: "delivery",
        kind: "delivery",
        title: c.final,
        text: report,
        approved: true,
      });
    return cards;
  }, [tasks, brief, goal, report]);
  const structure = JSON.stringify(
    notes.map(({ id, kind, task }) => ({ id, kind, deps: task?.deps })),
  );
  const { W, H, nodes, links } = useMemo(
    () => arrange(JSON.parse(structure)),
    [structure],
  );
  const [focus, select] = useState("");
  const active = notes.find((n) => n.id === focus);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [camera, move] = useState({ x: 0, y: 0, z: 1 });
  const [error, warn] = useState(false);
  const [, resize] = useState(0);
  const board = useRef<HTMLDivElement>(null);
  const scale =
    Math.min(1.25, window.innerWidth / W, (window.innerHeight - 74) / H) *
    camera.z;
  function close() {
    view.setState({ mode: "room" });
  }
  useEffect(() => {
    const size = () => resize((n) => n + 1);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (focus) select("");
        else close();
      }
    };
    window.addEventListener("resize", size);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("resize", size);
      window.removeEventListener("keydown", key);
    };
  }, [focus]);
  function zoom(f: number) {
    move((s) => ({ ...s, z: Math.max(0.35, Math.min(24, s.z * f)) }));
  }
  async function download() {
    try {
      warn(false);
      await document.fonts.ready;
      const link = document.createElement("a");
      link.download = "ai-office-plan.png";
      link.href = await toPng(board.current!, {
        pixelRatio: Math.min(2, 12000 / Math.max(W, H)),
      });
      link.click();
    } catch {
      warn(true);
    }
  }
  return (
    <div className="case cork" role="dialog" aria-label={c.view}>
      <div className="case-tools">
        <strong>{c.view}</strong>
        <button aria-label={c.out} onClick={() => zoom(0.8)}>
          <Minus />
        </button>
        <button aria-label={c.fit} onClick={() => move({ x: 0, y: 0, z: 1 })}>
          <Scan />
        </button>
        <button aria-label={c.in} onClick={() => zoom(1.25)}>
          <Plus />
        </button>
        <button aria-label={c.export} onClick={download}>
          <Download />
          {c.export}
        </button>
        {error && <span>{c.error}</span>}
        <button aria-label={c.close} onClick={close}>
          <X />
        </button>
      </div>
      <div
        className="pan"
        onWheel={(e) => zoom(e.deltaY > 0 ? 0.9 : 1.1)}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX - camera.x, y: e.clientY - camera.y };
        }}
        onPointerMove={(e) => {
          if (drag.current)
            move({
              ...camera,
              x: e.clientX - drag.current.x,
              y: e.clientY - drag.current.y,
            });
        }}
        onLostPointerCapture={() => (drag.current = null)}
      >
        <div
          className="map"
          style={{
            width: W,
            height: H,
            transform:
              "translate(-50%,-50%) translate(" +
              camera.x +
              "px," +
              camera.y +
              "px) scale(" +
              scale +
              ")",
          }}
        >
          <div
            className="cork"
            ref={board}
            style={{ width: W, height: H, position: "relative" }}
          >
            <svg width={W} height={H} className="twine">
              <defs>
                <marker
                  id="tip"
                  markerWidth="7"
                  markerHeight="7"
                  refX="6"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0 0L6 3L0 6" fill="#a72727" />
                </marker>
              </defs>
              {links.map((e) => {
                const points = e.points;
                const a = points[0],
                  b = points.at(-1)!;
                return (
                  <path
                    key={e.v + "-" + e.w}
                    d={
                      "M" +
                      a.x +
                      " " +
                      a.y +
                      points
                        .slice(1)
                        .map(
                          (p, i) =>
                            " Q " +
                            ((points[i].x + p.x) / 2 + 8) +
                            " " +
                            ((points[i].y + p.y) / 2 + 15) +
                            " " +
                            p.x +
                            " " +
                            (p === b ? p.y - 4 : p.y),
                        )
                        .join("")
                    }
                    markerEnd="url(#tip)"
                    fill="none"
                    stroke="#ae2929"
                    strokeWidth="3"
                  />
                );
              })}
            </svg>
            {notes.map((n, i) => {
              const agent = team.find((a) => a.id === n.task?.agent);
              const pos = nodes.get(n.id)!;
              const status = n.task?.status;
              return (
                <button
                  key={n.id}
                  className={
                    "sheet " + n.kind + (status === 4 ? " failed" : "")
                  }
                  style={{
                    left: pos.x - pos.width / 2,
                    top: pos.y - pos.height / 2,
                    width: pos.width,
                    height: pos.height,
                    rotate: Math.sin(i * 9 + 2) * 3 + "deg",
                  }}
                  onClick={() => select(n.id)}
                >
                  <span
                    className={
                      "pin " +
                      (status === 1 || status === 2 ? "active-pin" : "")
                    }
                    style={{ backgroundColor: agent?.color }}
                  />
                  <strong>{n.title}</strong>
                  <span className="excerpt">{n.text}</span>
                  {agent && (
                    <div className="polaroid">
                      <Portrait agent={agent} />
                      {agent.name}
                      <small>{strings.run.columns[status!]}</small>
                    </div>
                  )}
                  {n.approved && <span className="seal">{c.approved}</span>}
                  {status === 3 && (
                    <span className="complete">
                      <Check size={16} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {active && (
        <div className="evidence">
          <button aria-label={c.dismiss} onClick={() => select("")}>
            <X />
          </button>
          <h2>{active.title}</h2>
          {active.text}
          {active.kind === "goal" && (
            <p>{[brief.summary, brief.plan, ...brief.changes].join("\n\n")}</p>
          )}
          {active.task && (
            <>
              <h3>
                {team.find((a) => a.id === active.task?.agent)?.name} ·{" "}
                {strings.run.columns[active.task.status]}
              </h3>
              {active.task.error || active.task.output}
              <h3>{c.review}</h3>
              {active.task.notes || "—"}
              <h3>
                {strings.run.report} · {c.files}
              </h3>
              {current?.history
                .filter((f) => f.task === active.task?.id)
                .map((f, i) => (
                  <details key={i}>
                    <summary>{f.path}</summary>
                    <pre>{f.content}</pre>
                  </details>
                ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
