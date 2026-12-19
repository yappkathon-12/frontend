// 백엔드 응답 형식(DTO)과 화면용 형식 사이 변환.
// 출처: backend src/api/application/*/dto (2026-12-19 main, PR #5·#6)

import { fromServerOrnament, toServerOrnament } from "@/features/tree/ornaments";
import type { Member, OrnamentId, ScheduleItem, Timetable, Tree, TreeDay } from "./types";

export type OrnamentColor = "red" | "green" | "gold" | "blue" | "purple" | "pink" | "silver" | "white";
export type OrnamentShape = "ball" | "star" | "bell" | "heart";
export type ApiOrnament = { color: OrnamentColor; shape: OrnamentShape };

export type TreeSummaryDto = {
  id: string;
  name: string;
  /** "YYYY-12-24" | "YYYY-12-25" */
  date: string;
  endsAt: string;
  inviteCode: string;
  ownerId: string;
  isOpen: boolean;
  memberCount: number;
  maxMembers: number;
  /** 꼭대기 별: 확정한 멤버가 1명 이상이고 그 전원이 완주 (미확정 멤버는 제외) */
  starOn: boolean;
  createdAt: string;
};

export type MemberDto = {
  userId: string;
  nickname: string;
  ornament: ApiOrnament;
  isOwner: boolean;
  joinedAt: string;
  /** tree_progress 뷰에서 계산 */
  progress: {
    confirmed: boolean;
    totalCount: number;
    doneCount: number;
    skippedCount: number;
    plannedCount: number;
    finished: boolean;
  };
};

export type TreeDetailDto = TreeSummaryDto & { members: MemberDto[]; me: MemberDto };

export type InvitePreviewDto = {
  name: string;
  date: string;
  memberCount: number;
  maxMembers: number;
  isFull: boolean;
  isOpen: boolean;
  joinedTreeId: string | null;
};

export type JoinDto = { tree: TreeSummaryDto; member: MemberDto; joined: boolean };

export type ScheduleItemDto = {
  id: string;
  userId: string;
  /** KST "HH:MM" */
  startTime: string;
  startAt: string;
  title: string;
  place: string | null;
  memo: string | null;
  status: "planned" | "done" | "skipped";
  recordId: string | null;
};

export type TimetableDto = { userId: string; confirmedAt: string | null; items: ScheduleItemDto[] };

// ── 오너먼트 ──────────────────────────────────────────
// 색×모양 ↔ 화면 장식 ID 매핑은 B 단독 담당(src/features/tree/ornaments.ts)을 그대로 읽는다.

/** 서버 조합 → 장식 ID. 모르는 조합이면 0 (그림 폴백은 B의 Orn이 처리) */
export function toOrnamentId(o: ApiOrnament): OrnamentId {
  return fromServerOrnament(o) ?? 0;
}

/** 장식 ID → 서버 조합. 서버 조합이 없는 옛 샘플 장식(쿠키·장갑)이면 null */
export function toApiOrnament(id: OrnamentId): ApiOrnament | null {
  return toServerOrnament(id);
}

// ── 변환 ─────────────────────────────────────────────

export const toTreeDay = (date: string): TreeDay => (date.slice(8, 10) === "24" ? "24" : "25");

/** 화면의 "24"/"25"를 백엔드 날짜로. 연도는 지금(KST) 기준 */
export function toApiDate(day: TreeDay, nowMs = Date.now()): string {
  const year = new Date(nowMs + 9 * 3_600_000).getUTCFullYear();
  return `${year}-12-${day}`;
}

export function toTree(t: TreeSummaryDto): Tree {
  return {
    id: t.id,
    name: t.name,
    day: toTreeDay(t.date),
    inviteCode: t.inviteCode,
    ownerId: t.ownerId,
    endsAt: t.endsAt,
    createdAt: t.createdAt,
  };
}

export function toMember(treeId: string, m: MemberDto): Member {
  return { treeId, userId: m.userId, nickname: m.nickname, ornament: toOrnamentId(m.ornament), joinedAt: m.joinedAt };
}

export function toItem(i: ScheduleItemDto): ScheduleItem {
  return { id: i.id, time: i.startTime, title: i.title, place: i.place ?? "", memo: i.memo ?? "", status: i.status };
}

export function toTimetable(treeId: string, t: TimetableDto): Timetable {
  return {
    treeId,
    userId: t.userId,
    confirmedAt: t.confirmedAt,
    items: t.items.map(toItem).sort((a, b) => a.time.localeCompare(b.time)),
  };
}
