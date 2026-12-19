// The member DTO uses { color, shape }. Numbers are local presentation IDs only.
// Keep rows and IDs explicit so a palette reorder cannot change stored samples.
export const SHAPES = ["ball", "star", "bell", "heart"] as const;
export const PAINT = {
  red:    { name: "빨간", hex: "#d22a30", ids: [0, 8, 9, 10] },
  green:  { name: "초록", hex: "#269968", ids: [4, 11, 12, 13] },
  gold:   { name: "금색", hex: "#e6a035", ids: [14, 15, 1, 16] },
  blue:   { name: "파란", hex: "#3379db", ids: [17, 18, 5, 19] },
  purple: { name: "보라", hex: "#9555ce", ids: [20, 21, 22, 23] },
  pink:   { name: "분홍", hex: "#f17fa9", ids: [24, 25, 26, 27] },
  silver: { name: "은색", hex: "#95a7bd", ids: [28, 29, 30, 31] },
  white:  { name: "흰색", hex: "#fff9ef", ids: [32, 33, 34, 35] },
} as const;
type Color = keyof typeof PAINT;
type Shape = typeof SHAPES[number];
export type ServerOrnament = { color: Color; shape: Shape };

const names = { ball: "구슬", star: "별", bell: "종", heart: "하트" };
export const ORNAMENTS = (Object.keys(PAINT) as Color[]).flatMap(color =>
  SHAPES.map((shape, index) => ({
    id: PAINT[color].ids[index], color, shape, name: PAINT[color].name + " " + names[shape],
  }))
);
export const ORNAMENT_NAMES: Record<number, string> = {
  2: "진저브레드 쿠키", 3: "하늘색 장갑", 6: "민트 쿠키", 7: "분홍 장갑",
  ...Object.fromEntries(ORNAMENTS.map(o => [o.id, o.name])),
};

export function fromServerOrnament(value: unknown): number | null {
  if (!value || typeof value !== "object" || !("color" in value) || !("shape" in value)) return null;
  return ORNAMENTS.find(o => o.color === value.color && o.shape === value.shape)?.id ?? null;
}

// Legacy sample cookies and mittens have no valid server payload.
export function toServerOrnament(id: number): ServerOrnament | null {
  const match = ORNAMENTS.find(o => o.id === id);
  return match ? { color: match.color, shape: match.shape } : null;
}

// For display only. A failed request can keep the last known assignment, never
// manufacture a new one or send a sample ID as a real membership update.
export function displayOrnament(value: unknown, previous?: number): number | null {
  const known = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && Object.hasOwn(ORNAMENT_NAMES, n);
  if (known(value)) return value;
  return fromServerOrnament(value) ?? (known(previous) ? previous : null);
}

export function availableOrnament(taken: number[]): number | null {
  const used = taken.map(toServerOrnament);
  const free = ORNAMENTS.filter(o => !taken.includes(o.id));
  const score = (o: ServerOrnament) => used.filter(t => t?.color === o.color).length * 100
    + used.filter(t => t?.shape === o.shape).length;
  return free.sort((a, b) => score(a) - score(b))[0]?.id ?? null;
}
