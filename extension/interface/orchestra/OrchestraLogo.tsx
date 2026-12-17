import { useId } from "react";

const players = [
  { x: 10, y: 38, color: "#F43F5E" },
  { x: 22, y: 31.5, color: "#F59E0B" },
  { x: 34, y: 25, color: "#10B981" },
] as const;

const stemTops = [13, 10, 7] as const;

export function OrchestraLogo(props: { className?: string }) {
  const beam = "orchestra-beam-" + useId().replace(/[^\w-]/g, "");
  return (
    <svg viewBox="0 0 48 48" aria-hidden focusable="false" className={props.className}>
      <defs>
        <linearGradient id={beam} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#A78BFA" />
          <stop offset="1" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <g stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" fill="none">
        <path d="M3 18H45M3 24H45M3 30H45M3 36H45M3 42H45" />
      </g>
      {players.map((player, index) => (
        <path
          key={"stem" + index}
          d={`M${player.x + 4.4} ${player.y - 3}V${stemTops[index]}`}
          stroke="#7C3AED"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ))}
      {players.map((player) => (
        <g key={player.x}>
          <rect
            x={player.x - 5}
            y={player.y - 4}
            width="10"
            height="8"
            rx="3"
            fill={player.color}
          />
          <circle cx={player.x - 2} cy={player.y - 0.3} r="1" fill="#fff" />
          <circle cx={player.x + 2} cy={player.y - 0.3} r="1" fill="#fff" />
        </g>
      ))}
      <path d="M14.4 10.8 38.4 5.2V9L14.4 14.6z" fill={`url(#${beam})`} />
      <path
        d="M42.2 1l1.02 2.38 2.38 1.02-2.38 1.02-1.02 2.38-1.02-2.38-2.38-1.02 2.38-1.02z"
        fill="#F59E0B"
      />
    </svg>
  );
}
