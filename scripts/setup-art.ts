export type Rgb = readonly [number, number, number];
export type ColorMode = "truecolor" | "256" | "none";
type Layer = Readonly<{
  stage: number;
  color: (x: number) => Rgb;
  hit: (x: number, y: number, unit: number) => boolean;
}>;

const rose: Rgb = [244, 63, 94];
const amber: Rgb = [245, 158, 11];
const green: Rgb = [16, 185, 129];
const violet: Rgb = [124, 58, 237];
const lilac: Rgb = [167, 139, 250];
const staff: Rgb = [112, 112, 132];
const white: Rgb = [255, 255, 255];

const players = [
  { x: 10, y: 38, color: rose, stem: 13 },
  { x: 22, y: 31.5, color: amber, stem: 10 },
  { x: 34, y: 25, color: green, stem: 7 },
] as const;

const beam = [
  [14.4, 10.8],
  [38.4, 5.2],
  [38.4, 9],
  [14.4, 14.6],
] as const;

const star = [
  [42.2, 1],
  [43.22, 3.38],
  [45.6, 4.4],
  [43.22, 5.42],
  [42.2, 7.8],
  [41.18, 5.42],
  [38.8, 4.4],
  [41.18, 3.38],
] as const;

export const lastStage = 5;

function inside(polygon: readonly (readonly [number, number])[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i] ?? [0, 0];
    const [xj, yj] = polygon[j] ?? [0, 0];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function roundedRect(cx: number, cy: number, x: number, y: number) {
  const dx = Math.max(Math.abs(x - cx) - 2, 0);
  const dy = Math.max(Math.abs(y - cy) - 1, 0);
  return Math.abs(x - cx) <= 5 && Math.abs(y - cy) <= 4 && dx * dx + dy * dy <= 9;
}

export function mix(from: Rgb, to: Rgb, share: number): Rgb {
  return [0, 1, 2].map((i) =>
    Math.round((from[i] ?? 0) + ((to[i] ?? 0) - (from[i] ?? 0)) * share),
  ) as unknown as Rgb;
}

const layers: readonly Layer[] = [
  {
    stage: 0,
    color: () => staff,
    hit: (x, y, unit) =>
      x >= 3 &&
      x <= 45 &&
      [18, 24, 30, 36, 42].some((line) => Math.floor(line / unit + 1e-9) === Math.floor(y / unit)),
  },
  ...players.map((player) => ({
    stage: 4,
    color: () => violet,
    hit: (x: number, y: number) =>
      Math.abs(x - (player.x + 4.4)) <= 1.1 && y >= player.stem && y <= player.y - 3,
  })),
  ...players.flatMap((player, index) => [
    {
      stage: 1 + index,
      color: () => player.color,
      hit: (x: number, y: number) => roundedRect(player.x, player.y, x, y),
    },
    {
      stage: 1 + index,
      color: () => white,
      hit: (x: number, y: number) =>
        [-2, 2].some((side) => (x - player.x - side) ** 2 + (y - player.y + 0.3) ** 2 <= 1.7),
    },
  ]),
  {
    stage: 4,
    color: (x) => mix(lilac, violet, (x - 14.4) / 24),
    hit: (x, y) => inside(beam, x, y),
  },
  {
    stage: 5,
    color: () => amber,
    hit: (x, y) => inside(star, 42.2 + (x - 42.2) / 1.7, 4.4 + (y - 4.4) / 1.7),
  },
];

export function logoPixels(size: number, stage = lastStage): (Rgb | null)[][] {
  const unit = 48 / size;
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, column) => {
      const x = (column + 0.5) * unit;
      const y = (row + 0.5) * unit;
      const top = layers.findLast((layer) => layer.stage <= stage && layer.hit(x, y, unit));
      return top ? top.color(x) : null;
    }),
  );
}

const reset = "\x1b[0m";

function code(color: Rgb, mode: ColorMode, ground: 38 | 48) {
  if (mode === "truecolor") return "\x1b[" + ground + ";2;" + color.join(";") + "m";
  const [r, g, b] = color.map((part) => Math.round((part / 255) * 5));
  return "\x1b[" + ground + ";5;" + (16 + 36 * (r ?? 0) + 6 * (g ?? 0) + (b ?? 0)) + "m";
}

function paint(text: string, mode: ColorMode, fg?: Rgb, bg?: Rgb) {
  if (mode === "none" || (!fg && !bg)) return text;
  return (fg ? code(fg, mode, 38) : "") + (bg ? code(bg, mode, 48) : "") + text + reset;
}

export function renderLogo(pixels: readonly (readonly (Rgb | null)[])[], mode: ColorMode) {
  const lines: string[] = [];
  const shown = (pixel: Rgb | null | undefined) =>
    pixel === undefined || (mode === "none" && pixel === staff) ? null : pixel;
  for (let row = 0; row < pixels.length; row += 2) {
    const top = pixels[row] ?? [];
    const bottom = pixels[row + 1] ?? [];
    lines.push(
      top
        .map((pixel, column) => {
          const upper = shown(pixel);
          const lower = shown(bottom[column]);
          if (upper && lower) return paint("▀", mode, upper, lower);
          if (upper) return paint("▀", mode, upper);
          if (lower) return paint("▄", mode, lower);
          return " ";
        })
        .join(""),
    );
  }
  return lines;
}

const glyphs: Readonly<Record<string, readonly string[]>> = {
  O: [" ██████╗ ", "██╔═══██╗", "██║   ██║", "██║   ██║", "╚██████╔╝", " ╚═════╝ "],
  R: ["██████╗ ", "██╔══██╗", "██████╔╝", "██╔══██╗", "██║  ██║", "╚═╝  ╚═╝"],
  C: [" ██████╗", "██╔════╝", "██║     ", "██║     ", "╚██████╗", " ╚═════╝"],
  H: ["██╗  ██╗", "██║  ██║", "███████║", "██╔══██║", "██║  ██║", "╚═╝  ╚═╝"],
  E: ["███████╗", "██╔════╝", "█████╗  ", "██╔══╝  ", "███████╗", "╚══════╝"],
  S: ["███████╗", "██╔════╝", "███████╗", "╚════██║", "███████║", "╚══════╝"],
  T: ["████████╗", "╚══██╔══╝", "   ██║   ", "   ██║   ", "   ██║   ", "   ╚═╝   "],
  A: [" █████╗ ", "██╔══██╗", "███████║", "██╔══██║", "██║  ██║", "╚═╝  ╚═╝"],
};

const wordmarkStops = [rose, amber, green, violet] as const;

function gradient(share: number): Rgb {
  const scaled = Math.min(Math.max(share, 0), 1) * (wordmarkStops.length - 1);
  const index = Math.min(Math.floor(scaled), wordmarkStops.length - 2);
  return mix(wordmarkStops[index] ?? rose, wordmarkStops[index + 1] ?? violet, scaled - index);
}

export function wordmarkRows(word = "ORCHESTRA") {
  return Array.from({ length: 6 }, (_, row) =>
    [...word].map((letter) => glyphs[letter]?.[row] ?? "").join(""),
  );
}

export function renderWordmark(mode: ColorMode, shown = Infinity) {
  const rows = wordmarkRows();
  const width = rows[0]?.length ?? 1;
  return rows.map((row) =>
    [...row]
      .map((character, column) => {
        if (column >= shown || character === " ") return " ";
        const color = gradient(column / (width - 1));
        return paint(character, mode, character === "█" ? color : mix(color, staff, 0.55));
      })
      .join(""),
  );
}
