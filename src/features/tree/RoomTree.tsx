"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Orn } from "@/features/onboarding/ui";
import styles from "@/app/tree-3d/tree.module.css";
import type { RoomData, RoomItem } from "./actions";

export type Person = RoomData["people"][number];
export type Entry = { person: Person; item: RoomItem };

const slots = [
  [49,27], [38,40], [59,37], [51,50], [30,54], [69,52], [42,63], [23,66], [62,65], [78,65],
  [34,76], [70,76], [52,75], [57,58], [44,47], [52,39], [36,70], [64,44], [27,72], [47,56],
];

function placement(index: number, count: number) {
  let [x, y] = slots[index] ?? [];
  if (count > slots.length) {
    let row = 0;
    while (index >= 4 + row) index -= 4 + row++;
    const width = 12 + row * 52 / 9;
    x = 50 + width * (index / (3 + row) - .5);
    y = 26 + row * 51 / 9;
  }
  return {
    "--x": x + "%", "--y": y + "%", "--tilt": (index * 7 % 19 - 9) + "deg",
    "--sz": count > slots.length ? "5%" : count > 13 ? "8%" : undefined,
  } as CSSProperties;
}

type Props = {
  records: Entry[];
  fresh?: string;
  lit: boolean;
  ignite: boolean;
  showStar: () => void;
  open: (entry: Entry) => void;
};

export default function RoomTree({ records, fresh, lit, ignite, showStar, open }: Props) {
  const host = useRef<HTMLElement>(null);
  const stage = useRef<ReturnType<typeof import("@/app/tree-3d/scene").createTree>>(undefined);
  const extent = Math.max(records.length, ...records.map(({ item }) => item.ornamentSlot ?? 0));
  const layout = JSON.stringify(records.map(({ person, item }) => [person.userId, person.ornament, item.id, item.ornamentSlot]));
  useEffect(() => () => {
    stage.current?.dispose();
    stage.current = undefined;
  }, []);
  useEffect(() => {
    let stopped = false;
    const node = host.current!;
    import("@/app/tree-3d/scene").then(({ createTree }) => {
      if (stopped) return;
      stage.current ??= createTree(styles.live);
      stage.current?.attach(node);
    }).catch(() => {
      // Static artwork and the same native buttons remain available without WebGL.
      if (stopped) return;
      stage.current?.dispose();
      stage.current = undefined;
    });
    return () => {
      stopped = true;
      stage.current?.detach();
    };
  }, [layout]);

  return (
    <section ref={host} className="scenery" aria-label={`공유 트리 · 오너먼트 ${records.length}개`}>
      <div className="art">
        <img className="night" src="/preview/assets/night.png" alt="" />
        <button className={`topstar${lit ? " lit" : ""}${ignite ? " ignite" : ""}`}
          aria-label={lit ? "전원 완주, 별이 켜졌어요" : "별이 켜지는 조건 보기"} onClick={showStar}>
          <svg viewBox="-8 -8 116 116" aria-hidden="true">
            {lit && <path className="rays" d="M50-7v-15M85 14l11-13M105 69l15 6M15 14 4 1M-5 69l-15 6M50 96v15" stroke="#ffe29c" strokeWidth="4" strokeLinecap="round" />}
            <path d="M50 4L64 34 97 38 73 61 79 94 50 78 21 94 27 61 3 38 36 34Z" fill={lit ? "#ffdb58" : "#2a466e"} stroke={lit ? "#fff2a9" : "#cad5dd"} strokeWidth="4.5" strokeLinejoin="round" />
            <path d="M50 8 50 54 37 36ZM50 54 93 39 72 60ZM50 54 76 89 50 76ZM50 54 25 89 29 60ZM50 54 8 40 38 36Z" fill={lit ? "#f5a91f" : "#7088a6"} />
            <path d="m39 36 11-26 1 33-4 6Z" fill={lit ? "#fff3b1" : "#9fb3c9"} />
          </svg>
        </button>
        {records.map(({ person, item }, i) => (
          <button key={person.userId + ":" + item.id} className={"hang" + (fresh === item.id ? " fresh" : "")}
            style={placement(item.ornamentSlot ? item.ornamentSlot - 1 : i, extent)} aria-label={person.nickname + " · " + item.title}
            onClick={() => open({ person, item })}>
            <Orn id={person.ornament} />
          </button>
        ))}
      </div>
    </section>
  );
}
