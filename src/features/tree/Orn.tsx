import { useId } from "react";
import { displayOrnament, ORNAMENT_NAMES, PAINT, toServerOrnament, type ServerOrnament } from "./ornaments";

// The same icon is used in the picker, member list, detail and static tree.
// The 3D scene reads the ID, never the colour of a rendered pixel.
export function Orn({ id, className, previous }: {
  id: number | ServerOrnament | null; className?: string; previous?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const local = displayOrnament(id, previous);
  const name = local === null ? "장식 정보 없음" : ORNAMENT_NAMES[local];
  const props = {
    className: "orn " + (className ?? ""), title: name,
    "data-ornament-id": local ?? "unknown", "aria-hidden": true,
  };
  if (local === null) {
    return <span {...props} style={{ backgroundImage: "none" }}>?</span>;
  }
  const dto = toServerOrnament(local);
  if (!dto) {
    const style = { "--pos": `${(local % 2) * 100}% 100%`, "--h": local > 3 ? "150deg" : "0deg" } as React.CSSProperties;
    return <span {...props} style={style} />;
  }
  const { color, shape } = dto;
  const hex = PAINT[color].hex;
  const fill = "url(#paint-" + uid + ")";
  const cap = "url(#gold-" + uid + ")";
  const shade = "url(#shade-" + uid + ")";
  const body = {
    ball: "M50 21a36 36 0 1 1 0 72 36 36 0 1 1 0-72Z",
    star: "M47 17Q50 10 53 17L64 39 89 42Q96 43 91 48L73 65 77 89Q78 96 72 93L50 81 28 93Q22 96 23 89L27 65 9 48Q4 43 11 42L36 39Z",
    bell: "M50 20C13 20 35 55 10 74Q5 81 14 82Q50 89 86 82Q95 81 90 74C65 55 87 20 50 20Z",
    heart: "M50 92C39 82 8 59 8 38C8 15 36 9 50 29C64 9 92 15 92 38C92 59 61 82 50 92Z",
  }[shape];
  return (
    <span {...props} data-color={color} data-shape={shape}
      style={{ backgroundImage: "none", "--h": "0deg" } as React.CSSProperties}>
      <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: "block" }} aria-hidden="true">
        <defs>
          <radialGradient id={"paint-" + uid} cx=".34" cy=".27" r=".76">
            <stop stopColor="white" stopOpacity=".56" />
            <stop offset=".34" stopColor="white" stopOpacity=".05" />
            <stop offset=".56" stopColor={hex} stopOpacity="0" />
            <stop offset=".9" stopColor="#1c1122" stopOpacity=".32" />
            <stop offset="1" stopColor="#100a16" stopOpacity=".5" />
          </radialGradient>
          <linearGradient id={"gold-" + uid}>
            <stop stopColor="#98601f" /><stop offset=".38" stopColor="#ffecab" />
            <stop offset=".7" stopColor="#edb24e" /><stop offset="1" stopColor="#a87126" />
          </linearGradient>
          <linearGradient id={"shade-" + uid} x2="0" y2="1">
            <stop stopColor="white" stopOpacity=".65" /><stop offset="1" stopColor="#462212" stopOpacity=".5" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="9" r="6.3" stroke={cap} strokeWidth="3" fill="none" />
        <path d="M50 15V32" stroke={cap} strokeWidth="3" />
        {shape === "bell" && <circle cx="50" cy="85" r="9" fill={cap} />}
        <path d={body} fill={hex} stroke="#36251b" strokeOpacity=".3" strokeWidth="2.8" strokeLinejoin="round" />
        <path d={body} fill={fill} stroke={shade} strokeWidth="1.8" strokeLinejoin="round" />
        {shape === "ball" && <>
          <path d="M41 14H59L61 25H39Z" fill={cap} />
          <ellipse cx="35" cy="39" rx="9" ry="4" fill="white" opacity=".62" transform="rotate(-40 35 39)" />
        </>}
        {shape === "bell" && <>
          <path d="M12 78Q50 86 88 78M16 72Q50 79 84 72" stroke={cap} strokeWidth="3" fill="none" />
          <path d="M50 20Q24 0 26 20Q30 30 50 22Q70 30 74 20Q76 0 50 20" fill="#b93533" />
          <circle cx="50" cy="21" r="6" fill="#ee5d4c" />
        </>}
        {shape === "star" && <path d="M50 21L46 39 40 41Z" fill="white" opacity=".66" />}
        {shape === "heart" && <path d="M18 39Q20 26 33 26" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" opacity=".6" />}
      </svg>
    </span>
  );
}
