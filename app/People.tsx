import { indicator, type Indicator } from "./indicator";
import { strings } from "./strings";
import type { RefObject } from "react";
import {
  Mail,
  Check,
  Coffee,
  Droplets,
  PanelsTopLeft,
  MessageCircle,
  Armchair,
  PersonStanding,
  CircleHelp,
} from "lucide-react";
import { visitor } from "./tour";
import { scene, studio } from "./studio";
import { offset, table } from "./layoutData";
import { current, room, revise } from "./deliberate";
import { seats } from "./routes";
import { Canvas } from "@react-three/fiber";
import type { Outfit } from "./look";
import { player } from "./replay";
import catalog from "./catalog.json";
import { chat } from "./checkpoints";
import { Focus } from "./Focus";
import { tableRow, tile } from "./routes";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import { Group, MathUtils, Color } from "three";
import { Model, Parts } from "./Shapes";
import { set, useOffice, team } from "./store";
import { presentation } from "./meetings";
import { Walker, advance } from "./walk";
import { useRun } from "./engine";
const ink = "#32253b",
  cream = "#fff2d4",
  gold = "#b69f77";
const looks = ["Orchestrator", "Researcher", "Developer", "Tester", "Reviewer"];
function style(a: (typeof team)[number]) {
  const i = looks.findIndex((r) => r.toLowerCase() === a.role.toLowerCase());
  const index = ["bow", "glasses", "headphones", "hat", "scarf"].indexOf(
    catalog.find((p) => p.id === a.packageId)?.accessory,
  );
  return i >= 0 ? i : index < 0 ? 5 : index;
}
export function doll(i: number, base: string, outfit: Outfit = {}) {
  const color = outfit.shirt || base;
  const wear = (part: string, defaultOn: boolean) =>
    outfit[part] ? outfit[part] === "on" : defaultOn;

  const p = new Parts(),
    { orb: o, box: b } = p;
  const hair =
      outfit.hair ||
      ["#544149", "#644935", "#25233c", "#956650", "#43393e", "#86614b"][i],
    skin = ["#ffceac", "#d68962", "#ffddba", "#ffbb91", "#c88662", "#ffe1be"][
      i
    ];
  o(0, 0.99, 0, 1.05, 1.13, 0.85, color);
  b(0, 1.22, 0.32, 0.6, 0.16, 0.24, cream);
  for (let j = 0; j < 3; j++)
    o(0, 0.8 + 0.12 * j, 0.44, 0.073, 0.076, 0.055, cream);
  o(0, 1.91, -0.09, 1.62, 1.57, 1.39, hair);
  o(0, 1.84, 0.16, 1.49, 1.36, 1.28, skin);
  for (const s of [-1, 1]) {
    o(s * 0.41, 1.75, 0.678, 0.2, 0.094, 0.07, "#ff8680");
    o(s * 0.69, 1.86, 0.13, 0.25, 0.32, 0.23, skin);
    p.add("orb", s * 0.39, 2.42, 0.47, 0.87, 0.46, 0.48, hair, -s * 0.45);
    if (wear("glasses", i === 1 || i === 4))
      p.add(
        "ring",
        s * 0.285,
        1.94,
        0.798,
        0.55,
        0.5,
        0.53,
        i === 1 ? ink : gold,
      );
    if (i === 0) o(s * 0.65, 2.38, -0.2, 0.62, 0.68, 0.64, hair);
    if (wear("headphones", i === 2)) {
      o(s * 0.77, 1.89, 0.04, 0.37, 0.74, 0.68, ink);
      o(s * 0.87, 1.89, 0.04, 0.27, 0.49, 0.5, color);
    }
    if (i === 4) o(s * 0.62, 1.59, -0.18, 0.53, 1.37, 0.7, hair);
  }
  if (wear("glasses", i === 1 || i === 4))
    b(0, 1.97, 0.81, 0.15, 0.04, 0.05, ink);
  o(0, 1.73, 0.799, 0.14, 0.07, 0.045, ink);
  if (wear("bow", i === 0 || i === 4)) {
    for (const s of [-1, 1])
      p.add(
        "orb",
        0.46 + s * 0.17,
        2.62,
        0.37,
        0.47,
        0.33,
        0.29,
        i === 0 ? "#b98790" : color,
        s * 0.4,
      );
    o(0.46, 2.62, 0.53, 0.21, 0.21, 0.18, gold);
  }
  if (i === 1) {
    for (let j = 0; j < 6; j++)
      o(
        -0.59 + j * 0.235,
        2.54 + Math.sin(j) * 0.07,
        0.19,
        0.55,
        0.49,
        0.83,
        hair,
      );
    b(-0.39, 1.02, 0.55, 0.56, 0.67, 0.17, "#306d60");
    b(-0.39, 1.18, 0.65, 0.4, 0.1, 0.04, gold);
  }
  if (wear("headphones", i === 2)) {
    p.add("ring", 0, 1.98, 0, 1.86, 1.77, 1, ink);
    b(0, 1.33, 0.33, 1.01, 0.23, 0.5, "#556956");
  }
  if (wear("hat", i === 3 || i === 5)) {
    o(0, 2.51, -0.04, 1.74, 0.95, 1.57, color);
    p.tube(0, 2.43, -0.01, 1.76, 0.25, 1.61, color);
    o(0, 3, 0, 0.43, 0.43, 0.43, cream);
  }
  if (wear("scarf", i === 3 || i === 5)) {
    b(0, 1.34, 0.23, 1.07, 0.23, 0.7, "#84736c");
    b(0.28, 1.1, 0.48, 0.24, 0.57, 0.13, "#84736c");
  }
  if (i === 3) {
    p.add("ring", 0.64, 1.27, 0.74, 0.59, 0.59, 0.58, ink);
    p.add("box", 0.51, 0.91, 0.75, 0.105, 0.41, 0.1, ink, -0.4);
  }
  return p;
}
const symbols = {
  Coffee,
  Water: Droplets,
  Window: PanelsTopLeft,
  Chat: MessageCircle,
  Host: MessageCircle,
  Lounge: Armchair,
  Stretch: PersonStanding,
  Question: CircleHelp,
  Success: Check,
  Handoff: Mail,
};
type Visibility = { walls: RefObject<Group>; exploring: boolean };
function Caption({
  value,
  agent,
  crown,
  walls,
  exploring,
}: { value: Indicator | ""; agent: string; crown: number } & Visibility) {
  const [shown, show] = useState(value);
  useEffect(() => {
    if (value === shown) return;
    const timer = setTimeout(() => show(value), value ? 0 : 160);
    return () => clearTimeout(timer);
  }, [value, shown]);
  const kind = value || shown;
  if (!kind) return null;
  const text =
    strings.bubbles[
      navigator.language.toLowerCase().startsWith("tr") ? "tr" : "en"
    ][kind];
  const Icon = kind in symbols ? symbols[kind as keyof typeof symbols] : null;
  return (
    <Html
      center
      position={[0, crown + 0.33, 0]}
      style={{ pointerEvents: "none" }}
      zIndexRange={[2, 1]}
      occlude={exploring ? [walls] : false}
    >
      <div
        key={kind}
        className="speech headNote"
        data-agent={agent}
        data-activity={kind}
        data-leaving={!value}
      >
        {kind === "Question" ? (
          <button
            aria-label={text}
            onClick={() => chat.setState({ mini: false })}
          >
            <CircleHelp size={17} />
          </button>
        ) : Icon ? (
          <Icon aria-label={text} size={16} />
        ) : (
          text
        )}
      </div>
    </Html>
  );
}
function Person({
  a,
  w,
  walls,
  exploring,
}: { a: (typeof team)[number]; w: Walker } & Visibility) {
  const selected = useOffice((s) => s.selected === a.id);
  const [hover, highlight] = useState(false);
  const i = style(a),
    parts = useMemo(
      () =>
        doll(
          i,
          new Color(a.color).lerp(new Color("#979899"), 0.25).getStyle(),
          a.outfit,
        ),
      [i, a.color, a.outfit],
    );
  const crown = useMemo(
    () =>
      Math.max(
        ...Array.from(parts.batches.values())
          .flat()
          .map((row) => row[1] + row[4] / 2),
      ),
    [parts],
  );
  const root = useRef<Group>(null),
    torso = useRef<Group>(null),
    eyes = useRef<Group>(null),
    arms = useRef<Group>(null),
    feet = useRef<Group>(null),
    cup = useRef<Group>(null),
    water = useRef<Group>(null);
  const speaking = room((s) => !!s.current?.streams[a.id]);
  const layout = studio(scene),
    desk = layout?.items.find((o) => o.slot === a.id),
    center = layout?.items.find(table);
  const pending = chat(
    (s) =>
      s.mini &&
      s.card?.agent.id === a.id &&
      s.card.kind !== "typing" &&
      s.card.kind !== "final",
  );
  const [bubble, say] = useState<Indicator | "">("");
  const last = useRef("");
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime + i * 2.3,
      moving = !!w.next,
      step = Math.sin(t * 9),
      state = useOffice.getState().states[w.id] || "Idle",
      act = w.arrived ? w.action : "";
    const meet = ["Plan", "Review", "Summary"].includes(act);
    const seated = w.arrived && (!act || meet);
    const idle = state === "Idle" && !act && !moving;
    const gesture = Math.pow(Math.max(0, Math.cos(t * 0.22 + 2)), 65);
    const session = current(),
      speaker =
        session?.agents.findIndex((p) => session.streams[p.id] !== undefined) ??
        -1;
    const focus =
      meet && speaker >= 0 && session?.agents[speaker].id !== a.id
        ? seats[[0, 1, 3, 2, 4][speaker]]
        : undefined;
    const angle = moving
      ? Math.atan2(w.next![0] - w.cell[0], w.next![1] - w.cell[1])
      : meet
        ? Math.atan2(
            (focus?.[0] ?? center?.x ?? 0) * tile - w.x,
            (focus?.[1] ?? center?.z ?? tableRow) * tile - w.z,
          )
        : act === "Window"
          ? Math.PI
          : act === "Coffee"
            ? 1.57
            : idle
              ? ((desk?.r ?? 0) * Math.PI) / 2 + gesture * 0.08
              : 0;
    root.current!.rotation.y +=
      Math.atan2(
        Math.sin(angle - root.current!.rotation.y),
        Math.cos(angle - root.current!.rotation.y),
      ) *
      (1 - Math.exp(-dt * 7));
    const body = torso.current!;
    const vx = visitor.x * tile - w.x,
      vz = visitor.z * tile - w.z;
    const lookAtVisitor =
      visitor.active && !moving && !meet && Math.hypot(vx, vz) < 3.5;
    body.rotation.y = MathUtils.damp(
      body.rotation.y,
      lookAtVisitor
        ? MathUtils.clamp(Math.atan2(vx, vz) - angle, -0.6, 0.6)
        : 0,
      6,
      dt,
    );
    root.current!.position.set(
      w.x,
      MathUtils.damp(
        root.current!.position.y,
        seated ? 0.27 : moving ? 0.036 * Math.abs(step) : 0,
        12,
        dt,
      ),
      w.z,
    );
    body.rotation.x = MathUtils.damp(
      body.rotation.x,
      moving ? 0.06 : -0.28 + (idle && i !== 0 ? gesture * 0.09 : 0),
      9,
      dt,
    );
    body.rotation.z = MathUtils.damp(
      body.rotation.z,
      moving ? 0.033 * step : 0,
      10,
      dt,
    );
    body.position.y = 0.012 * Math.sin(t * 1.65);
    eyes.current!.scale.y = t % 3.8 < 0.14 ? 0.08 : 1;
    const drink = act === "Coffee" || (idle && i === 0 && gesture > 0.04);
    cup.current!.visible = drink;
    water.current!.visible = act === "Water";
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1,
        arm = arms.current!.children[j];
      arm.position.y =
        1.02 +
        (state === "Typing"
          ? 0.11 * step * s
          : state === "Success"
            ? 0.09
            : drink && j
              ? 0.51 * gesture
              : meet
                ? session
                  ? 0
                  : 0.09 * Math.sin(t * 3 + s)
                : 0);
      arm.position.z = 0.42 + (moving ? 0.21 * step * s : 0);
      feet.current!.children[j].position.z = seated
        ? 0.42
        : 0.13 + (moving ? 0.23 * step * s : 0);
    }
    const text = indicator(pending, w.action, state, w.breakKind);
    if (last.current !== text) {
      last.current = text;
      say(text);
    }
  });
  return (
    <group
      ref={root}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (visitor.active) return;
        highlight(true);
      }}
      onPointerOut={() => {
        highlight(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (
          !visitor.active &&
          !studio.getState().draft &&
          !useRun.getState().running
        )
          set({ selected: selected ? -1 : a.id });
      }}
    >
      {speaking && (
        <pointLight
          position={[0, 3.4, 1.1]}
          intensity={2.4}
          distance={4}
          color="#fff4e3"
        />
      )}
      {(hover || selected) && (
        <Focus key={String(selected)} agent={a} selected={selected} />
      )}
      <mesh position-y={0.11} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.68, 20]} />
        <meshBasicMaterial
          transparent
          opacity={0.21}
          color="#572735"
          depthWrite={false}
        />
      </mesh>
      <group scale={[0.91, [0.95, 1, 0.91, 0.85, 0.97, 0.93][i], 0.91]}>
        <group ref={feet}>
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              position={[s * 0.25, 0.31, 0]}
              scale={[0.22, 0.28, 0.32]}
            >
              <sphereGeometry args={[1, 12, 9]} />
              <meshLambertMaterial color={ink} />
            </mesh>
          ))}
        </group>
        <group ref={torso} position-z={0.33}>
          <Model parts={parts} />
          <Caption
            agent={a.name}
            crown={crown}
            value={bubble}
            walls={walls}
            exploring={exploring}
          />
          <group ref={eyes} position-y={1.935}>
            {[-1, 1].map((s) => (
              <mesh
                key={s}
                position={[s * 0.277, 0, 0.764]}
                scale={[0.061, 0.114, 0.059]}
              >
                <sphereGeometry args={[1, 12, 8]} />
                <meshBasicMaterial color={ink} />
              </mesh>
            ))}
          </group>
          <group ref={arms}>
            {[-1, 1].map((s) => (
              <group key={s} position-x={s * 0.51}>
                <mesh scale={[0.185, 0.19, 0.27]}>
                  <sphereGeometry args={[1, 12, 8]} />
                  <meshLambertMaterial color="#ffcea4" />
                </mesh>
                {s === 1 && (
                  <>
                    <group ref={cup}>
                      <mesh position={[-0.16, 0.12, 0.17]}>
                        <cylinderGeometry args={[0.18, 0.15, 0.34]} />
                        <meshLambertMaterial color={cream} />
                      </mesh>
                    </group>
                    <group ref={water}>
                      <mesh rotation-z={0.8}>
                        <cylinderGeometry args={[0.26, 0.28, 0.49]} />
                        <meshLambertMaterial color="#69ced6" />
                      </mesh>
                      {[0, 1, 2].map((k) => (
                        <mesh
                          key={k}
                          position={[0.21, 0.1 - k * 0.21, 0.32 + k * 0.13]}
                        >
                          <sphereGeometry args={[0.06]} />
                          <meshBasicMaterial color="#71dfff" />
                        </mesh>
                      ))}
                    </group>
                  </>
                )}
              </group>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}
export function People({ walls, exploring }: Visibility) {
  const team = useOffice((s) => s.team);
  const layout = studio(scene);
  const walkers = useMemo(
    () =>
      team.map((a) => {
        const w = new Walker(a.id);
        const d = layout?.items.find((i) => i.slot === a.id);
        if (d) w.cell = w.goal = offset(d, 0, 0);
        return w;
      }),
    [team, layout],
  );
  const transit = useRef(0);
  const timeline = useRef<ReturnType<typeof presentation> | null>(null);
  useEffect(() => {
    const events = presentation();
    timeline.current = events;
    return events.unsubscribe;
  }, []);
  useFrame(({ clock }, dt) => {
    visitor.walkers = walkers;
    if (studio.getState().draft || !timeline.current) return;
    const playback = player.getState();
    if (playback.active && playback.paused) return;
    // Give the longer walk to the front row time to finish. Never stall the workflow.
    const approaching = walkers.some(
      (w) => !w.arrived && ["Plan", "Review", "Summary"].includes(w.action),
    );
    transit.current = approaching ? transit.current + Math.min(dt, 0.15) : 0;
    const { phase, ids } = timeline.current.step(
        approaching && transit.current < 10 ? 0 : dt,
      ),
      { states } = useOffice.getState();
    const session = current(),
      group =
        session && !["Estimate", "Agenda"].includes(session.stage)
          ? session.agents.map((a) => a.id)
          : null;
    if (
      group &&
      !session?.seated &&
      group.every((id) =>
        walkers.some((w) => w.id === id && w.action === "Review" && w.arrived),
      )
    )
      revise({ seated: true });
    for (let pass = 0; pass < (playback.active ? playback.speed : 1); pass++)
      advance(
        walkers,
        dt,
        clock.elapsedTime,
        states,
        group ? "Review" : phase,
        group ?? ids,
        !!group,
      );
  }, -1);
  return (
    <>
      {team.map((a, i) => (
        <Person
          walls={walls}
          exploring={exploring}
          key={a.uid}
          a={a}
          w={walkers[i]}
        />
      ))}
    </>
  );
}

export function Avatar({ agent }: { agent: (typeof team)[number] }) {
  const parts = useMemo(() => {
    const p = doll(style(agent), agent.color, agent.outfit);
    for (const x of [-1, 1]) {
      p.orb(x * 0.277, 1.935, 0.764, 0.12, 0.22, 0.12, ink);
      p.orb(x * 0.49, 0.94, 0.26, 0.34, 0.42, 0.34, cream);
    }
    return p;
  }, [agent]);
  return (
    <Canvas
      orthographic
      frameloop="demand"
      camera={{ position: [0, 0, 7], zoom: 57 }}
    >
      <ambientLight intensity={1.7} />
      <directionalLight position={[3, 4, 6]} intensity={2} />
      <group position-y={-1.79}>
        <Model parts={parts} />
      </group>
    </Canvas>
  );
}
