import { useEffect, useRef } from "react";
import { cn } from "~/lib/utils";
import { OrchestraLogo } from "./OrchestraLogo";

const notes = [
  { glyph: "♪", drift: -9, turn: -18, color: "#F43F5E", delay: 0 },
  { glyph: "♫", drift: 1, turn: 6, color: "#F59E0B", delay: 110 },
  { glyph: "♬", drift: 10, turn: 20, color: "#10B981", delay: 220 },
] as const;

function prefersStill() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function play(logo: HTMLElement | null, burst: HTMLElement | null) {
  if (logo === null || logo.getAnimations().length > 0) return;
  logo.animate(
    [
      { transform: "scale(1) rotate(0)" },
      { transform: "scale(1.28) rotate(-10deg)", offset: 0.4 },
      { transform: "scale(1) rotate(0)" },
    ],
    { duration: 460, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
  );
  Array.from(burst?.children ?? []).forEach((node, index) => {
    const note = notes[index];
    if (!note) return;
    node.animate(
      [
        { opacity: 0, transform: "translate(-50%, 2px) scale(0.5)" },
        { opacity: 1, transform: "translate(-50%, -6px) scale(1)", offset: 0.3 },
        {
          opacity: 0,
          transform: `translate(calc(-50% + ${note.drift}px), -20px) scale(0.9) rotate(${note.turn}deg)`,
        },
      ],
      { duration: 950, delay: note.delay, easing: "ease-out" },
    );
  });
}

export function SingingLogo(props: { enabled: boolean; className?: string }) {
  const logo = useRef<HTMLSpanElement>(null);
  const burst = useRef<HTMLSpanElement>(null);
  const root = useRef<HTMLSpanElement>(null);
  const before = useRef(props.enabled);
  useEffect(() => {
    const turnedOn = props.enabled && !before.current;
    before.current = props.enabled;
    if (turnedOn && !prefersStill()) play(logo.current, burst.current);
  }, [props.enabled]);
  useEffect(() => {
    const target = root.current?.closest("button") ?? root.current;
    if (!props.enabled || target === null) return;
    const sing = () => {
      if (!prefersStill()) play(logo.current, burst.current);
    };
    target.addEventListener("pointerenter", sing);
    return () => target.removeEventListener("pointerenter", sing);
  }, [props.enabled]);
  return (
    <span ref={root} className="relative inline-flex shrink-0">
      <span ref={logo} className="inline-flex">
        <OrchestraLogo
          className={cn(
            "transition-[filter,opacity] duration-500 ease-out",
            !props.enabled && "opacity-60 grayscale",
            props.className,
          )}
        />
      </span>
      <span ref={burst} aria-hidden className="pointer-events-none absolute inset-x-0 top-0">
        {notes.map((note) => (
          <span
            key={note.glyph}
            className="absolute left-1/2 top-0 text-[11px] font-semibold leading-none opacity-0"
            style={{ color: note.color }}
          >
            {note.glyph}
          </span>
        ))}
      </span>
    </span>
  );
}
