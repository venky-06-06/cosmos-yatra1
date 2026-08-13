import { useEffect, useMemo, useRef, useState } from "react";
import {
  ACHIEVEMENTS,
  ASTRA_TOPICS,
  DISTANCES,
  LIGHT_POLLUTION,
  QUIZ,
  STAGES,
  ZOOM_LADDER,
  type StageId,
} from "@/lib/space-data";
import { spaceAudio } from "@/lib/space-audio";

/* --------------------------------------------------------------- primitives */

export function Panel({
  title,
  eyebrow,
  children,
  onClose,
  className = "",
}: {
  title?: string;
  eyebrow?: string;
  children: React.ReactNode;
  onClose?: () => void;
  className?: string;
}) {
  return (
    <div className={`glass animate-drift-up rounded-2xl p-4 sm:p-5 ${className}`}>
      {(title || eyebrow) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            {eyebrow && <p className="label-eyebrow">{eyebrow}</p>}
            {title && <h3 className="mt-1 text-lg leading-tight font-semibold">{title}</h3>}
          </div>
          {onClose && (
            <button
              onClick={() => {
                spaceAudio.blip(520);
                onClose();
              }}
              aria-label="Close panel"
              className="rounded-full border border-border px-2 py-0.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              ✕
            </button>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

export function DataRows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-border/60">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-4 py-1.5">
          <dt className="font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">{k}</dt>
          <dd className="text-right text-sm">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ActionButton({
  children,
  onClick,
  variant = "solid",
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "solid" | "ghost" | "outline";
  className?: string;
}) {
  const styles =
    variant === "solid"
      ? "bg-primary/90 text-primary-foreground hover:bg-primary glow-primary"
      : variant === "outline"
        ? "border border-primary/50 text-foreground hover:bg-primary/15"
        : "text-muted-foreground hover:text-foreground";
  return (
    <button
      onClick={() => {
        spaceAudio.interfacePulse(700);
        spaceAudio.speak(typeof children === "string" ? `Action selected: ${children}` : "Action selected.", {
          interrupt: false,
          rate: 0.96,
        });
        onClick?.();
      }}
      className={`rounded-full px-4 py-2 font-mono text-[11px] tracking-[0.2em] uppercase transition-all ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------- stage chrome */

export function StageRail({ stage, onJump }: { stage: StageId; onJump: (s: StageId) => void }) {
  return (
    <div className="pointer-events-auto glass hidden max-h-[70vh] flex-col gap-1 overflow-y-auto rounded-2xl p-2 lg:flex">
      {STAGES.map((s) => {
        const active = s.id === stage;
        return (
          <button
            key={s.id}
            onClick={() => onJump(s.id)}
            className={`group flex items-center gap-2 rounded-xl px-3 py-1.5 text-left transition-colors ${
              active ? "bg-primary/20" : "hover:bg-secondary/60"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-primary animate-soft-pulse" : "bg-muted-foreground/50"}`} />
            <span className={`font-mono text-[10px] tracking-[0.18em] uppercase ${active ? "text-foreground" : "text-muted-foreground"}`}>
              {s.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function StageCaption({ stage }: { stage: StageId }) {
  const meta = STAGES.find((s) => s.id === stage);
  if (!meta) return null;
  return (
    <div key={stage} className="animate-drift-up">
      <p className="label-eyebrow">{meta.caption}</p>
      <h2 className="mt-1 text-2xl leading-tight font-semibold sm:text-4xl">{meta.label}</h2>
    </div>
  );
}

export function LayerSwitcher({
  layers,
  active,
  onChange,
}: {
  layers: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="glass pointer-events-auto flex flex-wrap gap-1 rounded-full p-1">
      {layers.map((l) => (
        <button
          key={l.id}
          onClick={() => {
            spaceAudio.blip(640);
            onChange(l.id);
          }}
          className={`rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors ${
            active === l.id ? "bg-primary/25 text-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------- ASTRA */

export function Astra({ context }: { context: string }) {
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState<{ me: boolean; text: string }[]>([]);
  const [input, setInput] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  const intro = useMemo(
    () => `You're viewing ${context}. Ask me about planets, galaxies, nebulae, stars, satellites, the ISS, Chandrayaan, Mangalyaan, black holes, space travel, gravity, GPS or NavIC.`,
    [context],
  );

  useEffect(() => {
    if (open) setLog((l) => (l.length ? l : [{ me: false, text: intro }]));
  }, [open, intro]);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight, behavior: "smooth" });
  }, [log]);

  const answer = (q: string) => {
    const lower = q.toLowerCase();
    const hit = ASTRA_TOPICS.find((t) => t.keys.some((k) => lower.includes(k)));
    if (hit) return `${hit.title} — ${hit.body}`;
    return `I don't have a briefing on that yet. Right now you're looking at ${context}. Try asking about planets, galaxies, nebulae, stars, satellites, the ISS, Chandrayaan, Mangalyaan, black holes, space travel, gravity, GPS or NavIC.`;
  };

  const send = (text: string) => {
    if (!text.trim()) return;
    spaceAudio.blip(880);
    setLog((l) => [...l, { me: true, text }, { me: false, text: answer(text) }]);
    setInput("");
  };

  return (
    <div className="pointer-events-auto">
      {open ? (
        <div className="glass-strong w-[min(92vw,22rem)] rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="label-eyebrow">Onboard guide</p>
              <h3 className="text-base font-semibold">🤖 ASTRA</h3>
            </div>
            <button onClick={() => setOpen(false)} className="font-mono text-xs text-muted-foreground hover:text-foreground">
              ✕
            </button>
          </div>
          <div ref={boxRef} className="mb-3 max-h-56 space-y-2 overflow-y-auto pr-1">
            {log.map((m, i) => (
              <p
                key={i}
                className={`rounded-xl px-3 py-2 text-sm ${m.me ? "ml-6 bg-primary/20" : "mr-2 bg-secondary/70 text-muted-foreground"}`}
              >
                {m.text}
              </p>
            ))}
          </div>
          <div className="mb-2 flex flex-wrap gap-1">
            {["Planets", "ISS", "Chandrayaan", "Black holes", "NavIC"].map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] tracking-[0.16em] uppercase text-muted-foreground hover:text-foreground"
              >
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask ASTRA…"
              className="min-w-0 flex-1 rounded-full border border-input bg-background/50 px-3 py-2 text-sm outline-none focus:border-primary/70"
            />
            <ActionButton onClick={() => send(input)}>Ask</ActionButton>
          </form>
        </div>
      ) : (
        <button
          onClick={() => {
            spaceAudio.blip(900);
            setOpen(true);
          }}
          className="glass flex items-center gap-2 rounded-full px-4 py-2.5 font-mono text-[11px] tracking-[0.2em] uppercase glow-primary"
        >
          🤖 ASTRA
        </button>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- distances */

export function DistanceTicker() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % DISTANCES.length), 5200);
    return () => clearInterval(t);
  }, []);
  const d = DISTANCES[i] ?? DISTANCES[0]!;
  return (
    <div key={i} className="glass animate-drift-up rounded-2xl px-4 py-3">
      <p className="label-eyebrow">Distance · educational estimate</p>
      <p className="mt-1 font-display text-sm font-semibold">{d.pair}</p>
      <div className="mt-2 grid grid-cols-3 gap-3 font-mono text-[10px] tracking-[0.12em] uppercase text-muted-foreground">
        <span>
          <span className="block text-foreground">{d.distance}</span>distance
        </span>
        <span>
          <span className="block text-foreground">{d.light}</span>light time
        </span>
        <span>
          <span className="block text-foreground">{d.craft}</span>spacecraft
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- zoom ladder */

export function ZoomLadder({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const step = ZOOM_LADDER[i] ?? ZOOM_LADDER[0]!;
  return (
    <Panel eyebrow="Continuous zoom" title="From you to the observable universe" className="w-[min(92vw,30rem)]">
      <div className="mb-4 flex flex-wrap gap-1">
        {ZOOM_LADDER.map((z, idx) => (
          <button
            key={z.label}
            onClick={() => {
              spaceAudio.blip(620 + idx * 30);
              setI(idx);
            }}
            className={`rounded-full px-2 py-0.5 font-mono text-[9px] tracking-[0.14em] uppercase transition-colors ${
              idx === i ? "bg-primary/25 text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {z.label}
          </button>
        ))}
      </div>
      <div key={i} className="animate-drift-up">
        <h4 className="font-display text-2xl font-semibold">{step.label}</h4>
        <p className="mt-1 font-mono text-xs tracking-[0.16em] uppercase text-primary">{step.scale}</p>
        <p className="mt-2 text-sm text-muted-foreground">{step.note}</p>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <ActionButton variant="outline" onClick={() => setI((v) => Math.max(0, v - 1))}>
          ← Zoom in
        </ActionButton>
        {i < ZOOM_LADDER.length - 1 ? (
          <ActionButton onClick={() => setI((v) => Math.min(ZOOM_LADDER.length - 1, v + 1))}>Zoom out →</ActionButton>
        ) : (
          <ActionButton onClick={onDone}>Finish journey</ActionButton>
        )}
      </div>
    </Panel>
  );
}

/* --------------------------------------------------------- light pollution */

export function LightPollutionPanel({
  mode,
  onMode,
}: {
  mode: "city" | "dark";
  onMode: (m: "city" | "dark") => void;
}) {
  const cfg = LIGHT_POLLUTION[mode];
  return (
    <Panel eyebrow="💡 Light pollution" title="Compare your sky" className="w-[min(92vw,26rem)]">
      <div className="mb-3 flex gap-1 rounded-full border border-border p-1">
        {(["city", "dark"] as const).map((m) => (
          <button
            key={m}
            onClick={() => {
              spaceAudio.blip(560);
              onMode(m);
            }}
            className={`flex-1 rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors ${
              mode === m ? "bg-primary/25 text-foreground" : "text-muted-foreground"
            }`}
          >
            {m === "city" ? "City sky" : "Dark sky"}
          </button>
        ))}
      </div>
      <p className="font-display text-sm font-semibold">{cfg.label}</p>
      <p className="mt-1 text-sm text-muted-foreground">{cfg.note}</p>
      <p className="mt-2 font-mono text-[10px] tracking-[0.16em] uppercase text-primary">≈ {cfg.stars} stars visible</p>
      <ul className="mt-4 space-y-2">
        {LIGHT_POLLUTION.points.map((p) => (
          <li key={p.title} className="text-sm">
            <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-primary">{p.title}</span>
            <span className="block text-muted-foreground">{p.body}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ---------------------------------------------------------------- simulator */

const SIM_STEPS = ["Launch", "Orbit insertion", "Transfer burn", "Destination"] as const;

export function MissionSimulator({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(-1);
  const [outcome, setOutcome] = useState<null | { ok: boolean; text: string }>(null);
  const [thrust, setThrust] = useState(62);

  const run = () => {
    setOutcome(null);
    setStep(0);
    spaceAudio.rumble(1);
    let s = 0;
    const t = setInterval(() => {
      s += 1;
      setStep(s);
      if (s >= SIM_STEPS.length - 1) {
        clearInterval(t);
        const ok = thrust >= 45 && thrust <= 85;
        setOutcome({
          ok,
          text: ok
            ? "Nominal flight. Thrust profile kept dynamic pressure inside limits, the upper stage reached the target orbit and the transfer burn placed you on an intercept trajectory."
            : thrust < 45
              ? "Insufficient thrust: the vehicle never reached orbital velocity, so gravity losses pulled the trajectory back into the atmosphere. Real launches solve this with staging and a lofted ascent."
              : "Excess thrust: peak aerodynamic load exceeded structural limits. Real vehicles throttle down through max-Q for exactly this reason.",
        });
        onComplete();
      }
    }, 1400);
  };

  return (
    <Panel eyebrow="🚀 Mission simulator" title="Fly a launch" className="w-[min(92vw,26rem)]">
      <label className="label-eyebrow">Ascent thrust profile · {thrust}%</label>
      <input
        type="range"
        min={10}
        max={100}
        value={thrust}
        onChange={(e) => setThrust(Number(e.target.value))}
        className="mt-2 w-full accent-[color:var(--primary)]"
      />
      <ol className="mt-4 space-y-2">
        {SIM_STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-3">
            <span
              className={`h-2 w-2 rounded-full transition-colors ${
                step >= i ? "bg-primary" : "bg-muted-foreground/40"
              } ${step === i ? "animate-soft-pulse" : ""}`}
            />
            <span className={`font-mono text-[10px] tracking-[0.18em] uppercase ${step >= i ? "text-foreground" : "text-muted-foreground"}`}>
              {s}
            </span>
          </li>
        ))}
      </ol>
      {outcome && (
        <p className={`mt-4 rounded-xl px-3 py-2 text-sm ${outcome.ok ? "bg-primary/15" : "bg-destructive/20"}`}>
          <span className="font-mono text-[10px] tracking-[0.18em] uppercase">{outcome.ok ? "Mission success" : "Mission failure"}</span>
          <span className="mt-1 block text-muted-foreground">{outcome.text}</span>
        </p>
      )}
      <div className="mt-4">
        <ActionButton onClick={run}>{step < 0 ? "Ignition" : "Fly again"}</ActionButton>
      </div>
    </Panel>
  );
}

/* --------------------------------------------------------------------- quiz */

export function Quiz({ onComplete }: { onComplete: () => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const q = QUIZ[i] ?? QUIZ[0]!;
  const done = i >= QUIZ.length;

  if (done)
    return (
      <Panel eyebrow="🎮 Quiz complete" title={`${score} / ${QUIZ.length} correct`} className="w-[min(92vw,26rem)]">
        <p className="text-sm text-muted-foreground">
          {score === QUIZ.length
            ? "Perfect run — you've earned Mission Commander honours."
            : "Every wrong answer is a new thing learned. Replay to lock it in."}
        </p>
        <div className="mt-4 flex gap-2">
          <ActionButton
            variant="outline"
            onClick={() => {
              setI(0);
              setScore(0);
              setPicked(null);
            }}
          >
            Replay
          </ActionButton>
          <ActionButton onClick={onComplete}>Continue</ActionButton>
        </div>
      </Panel>
    );

  return (
    <Panel eyebrow={`🎮 Quiz · ${i + 1}/${QUIZ.length}`} title={q.q} className="w-[min(92vw,26rem)]">
      <div className="space-y-2">
        {q.options.map((o, idx) => {
          const state =
            picked === null ? "idle" : idx === q.answer ? "right" : idx === picked ? "wrong" : "dim";
          return (
            <button
              key={o}
              disabled={picked !== null}
              onClick={() => {
                spaceAudio.blip(idx === q.answer ? 980 : 320);
                setPicked(idx);
                if (idx === q.answer) setScore((s) => s + 1);
              }}
              className={`w-full rounded-xl border px-3 py-2 text-left text-sm transition-all ${
                state === "right"
                  ? "border-primary bg-primary/20"
                  : state === "wrong"
                    ? "border-destructive bg-destructive/20"
                    : state === "dim"
                      ? "border-border/50 opacity-50"
                      : "border-border hover:border-primary/60 hover:bg-primary/10"
              }`}
            >
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <>
          <p className="mt-3 text-sm text-muted-foreground">{q.why}</p>
          <div className="mt-3">
            <ActionButton
              onClick={() => {
                setPicked(null);
                setI((v) => v + 1);
              }}
            >
              Next
            </ActionButton>
          </div>
        </>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------- final */

export function FinalCard({ earned, onRestart }: { earned: Set<string>; onRestart: () => void }) {
  return (
    <div className="glass-strong animate-drift-up w-[min(94vw,34rem)] rounded-3xl p-6 sm:p-8">
      <p className="label-eyebrow">Journey complete</p>
      <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">🌟 Space Explorer</h2>
      <ul className="mt-6 space-y-2">
        {ACHIEVEMENTS.map((a) => {
          const got = earned.has(a.id);
          return (
            <li
              key={a.id}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors ${
                got ? "border-primary/50 bg-primary/10" : "border-border/60 opacity-55"
              }`}
            >
              <span className="text-xl">{a.icon}</span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{a.label}</span>
                <span className="block font-mono text-[9px] tracking-[0.16em] uppercase text-muted-foreground">{a.how}</span>
              </span>
              <span className="ml-auto font-mono text-[10px] tracking-[0.18em] uppercase text-primary">
                {got ? "Unlocked" : "Locked"}
              </span>
            </li>
          );
        })}
      </ul>
      <blockquote className="mt-6 border-l-2 border-primary/60 pl-4 text-sm leading-relaxed text-muted-foreground italic">
        “Space exploration begins with curiosity. Every great journey starts by looking up.”
      </blockquote>
      <div className="mt-6">
        <ActionButton onClick={onRestart}>Travel again</ActionButton>
      </div>
    </div>
  );
}
