"use client";

// 샘플 저장소: 백엔드 연결 전 두 흐름(온보딩·트리)이 같은 데이터를 보도록 브라우저 저장소에 둔다.
// 화면에서 직접 쓰지 말고 각 기능 폴더의 actions.ts를 거친다.
// 실제 서버에 저장되지 않으며, 다른 기기와 공유되지 않는다.

import type { Member, ScheduleItem, Timetable, Tree, TreeDay } from "./types";

const KEY = "merry-us:sample-db:v1";
const NOW_KEY = "merry-us:now";

export type SampleDb = {
  trees: Tree[];
  members: Member[];
  timetables: Timetable[];
};

/** 트리 날짜 다음 날 00:00 KST (= 그날 15:00 UTC) */
export function endsAtFor(day: TreeDay, year = 2026): string {
  return `${year}-12-${day}T15:00:00.000Z`;
}

/** 지금 시각. 데모용으로 localStorage `merry-us:now`(ISO)를 넣으면 그 시각을 쓴다. */
export function now(): number {
  try {
    const v = localStorage.getItem(NOW_KEY);
    if (v && !Number.isNaN(Date.parse(v))) return Date.parse(v);
  } catch {}
  return Date.now();
}

export function isClosed(tree: Tree): boolean {
  return now() >= Date.parse(tree.endsAt);
}

const item = (id: string, time: string, title: string, status: ScheduleItem["status"] = "planned"): ScheduleItem => ({
  id,
  time,
  title,
  place: "",
  memo: "",
  status,
});

function seed(): SampleDb {
  const at = "2026-12-19T00:00:00.000Z";
  const snow: Tree = {
    id: "sample-snow",
    name: "우리끼리 크리스마스",
    day: "25",
    inviteCode: "SNOW1225",
    ownerId: "sample-moca",
    endsAt: endsAtFor("25"),
    createdAt: at,
  };
  const full: Tree = { ...snow, id: "sample-full", name: "여덟 명의 크리스마스", inviteCode: "FULL8888", ownerId: "sample-f0" };
  const over: Tree = {
    ...snow,
    id: "sample-over",
    name: "지난 크리스마스",
    day: "24",
    inviteCode: "OVER1224",
    ownerId: "sample-o0",
    // 샘플용으로 이미 끝난 트리
    endsAt: "2026-12-18T15:00:00.000Z",
  };
  const people: [string, string, number][] = [
    ["sample-moca", "모카", 1],
    ["sample-winter", "겨울", 3],
    ["sample-rudol", "루돌", 2],
  ];
  const members: Member[] = [
    ...people.map(([userId, nickname, ornament]) => ({ treeId: snow.id, userId, nickname, ornament, joinedAt: at })),
    ...["눈송이", "호두", "솔방울", "별빛", "쿠키", "장갑", "모과", "유자"].map((nickname, i) => ({
      treeId: full.id,
      userId: `sample-f${i}`,
      nickname,
      ornament: i,
      joinedAt: at,
    })),
    { treeId: over.id, userId: "sample-o0", nickname: "산타", ornament: 0, joinedAt: at },
  ];
  const timetables: Timetable[] = [
    {
      treeId: snow.id,
      userId: "sample-moca",
      confirmedAt: at,
      items: [item("s-m1", "09:30", "늦은 아침 만들기", "done"), item("s-m2", "15:00", "작은 책방 들르기", "done"), item("s-m3", "18:00", "혼자서도 근사한 저녁", "done")],
    },
    {
      treeId: snow.id,
      userId: "sample-winter",
      confirmedAt: at,
      items: [item("s-w1", "11:00", "창가에서 커피 한 잔", "done"), item("s-w2", "16:00", "눈사람 만들기", "done"), item("s-w3", "20:00", "밤 산책하기")],
    },
    {
      treeId: snow.id,
      userId: "sample-rudol",
      confirmedAt: at,
      items: [item("s-r1", "10:30", "아침 러닝", "done"), item("s-r2", "13:00", "쿠키 굽기", "done"), item("s-r3", "17:30", "레코드 가게 가기", "skipped")],
    },
  ];
  return { trees: [snow, full, over], members, timetables };
}

export function readDb(): SampleDb {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as SampleDb;
  } catch {}
  const db = seed();
  writeDb(db);
  return db;
}

export function writeDb(db: SampleDb) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // 저장 공간 부족 등: 이 탭에서만 유지된다
  }
}

/** 샘플 데이터를 처음 상태로 되돌린다 (데모·테스트용) */
export function resetDb() {
  writeDb(seed());
}

export function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

/** 추측하기 어려운 8자 초대코드 (헷갈리는 글자 제외) */
export function newInviteCode(taken: Set<string>): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const code = Array.from(bytes, (b) => chars[b % chars.length]).join("");
    if (!taken.has(code)) return code;
  }
}
