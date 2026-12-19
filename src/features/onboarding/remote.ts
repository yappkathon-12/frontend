"use client";

// 온보딩 실제 API 호출 (NEXT_PUBLIC_USE_SAMPLE=false일 때 actions.ts가 부른다).
// 계약: 백엔드 레포 docs/entry-tree.md, docs/schedule-record.md

import { ApiError, apiFetch } from "@/shared/api";
import {
  toApiDate,
  toApiOrnament,
  toMember,
  toOrnamentId,
  toTimetable,
  toTree,
  toTreeDay,
  type InvitePreviewDto,
  type JoinDto,
  type MemberDto,
  type TimetableDto,
  type TreeDetailDto,
  type TreeSummaryDto,
} from "@/shared/apiTypes";
import { getSession } from "@/shared/session";
import type { InvitePreview, Member, MyTreeSummary, OrnamentId, Timetable, Tree, TreeDay } from "@/shared/types";
import type { ItemInput } from "./actions";

const enc = encodeURIComponent;

export async function listMyTrees(): Promise<MyTreeSummary[]> {
  if (!getSession()) return [];
  const list = await apiFetch<TreeSummaryDto[]>("/trees");
  return list.map((t) => ({ tree: toTree(t), memberCount: t.memberCount, closed: !t.isOpen }));
}

export async function createTree(name: string, day: TreeDay): Promise<{ tree: Tree; me: Member }> {
  const d = await apiFetch<TreeDetailDto>("/trees", { method: "POST", json: { name: name.trim(), date: toApiDate(day) } });
  return { tree: toTree(d), me: toMember(d.id, d.me) };
}

export async function getInvitePreview(code: string): Promise<InvitePreview> {
  let p: InvitePreviewDto;
  try {
    p = await apiFetch<InvitePreviewDto>(`/invites/${enc(code.trim())}`, { auth: "optional" });
  } catch (e) {
    if (e instanceof ApiError && e.code === "NOT_FOUND") return { status: "invalid" };
    throw e;
  }
  const base = { name: p.name, day: toTreeDay(p.date), memberCount: p.memberCount };
  if (p.joinedTreeId) return { status: "member", treeId: p.joinedTreeId, ...base };
  if (!p.isOpen) return { status: "closed", ...base };
  if (p.isFull) return { status: "full", ...base };
  return { status: "open", ...base };
}

export async function joinTree(code: string): Promise<{ tree: Tree; me: Member; alreadyMember: boolean }> {
  const r = await apiFetch<JoinDto>(`/invites/${enc(code.trim())}/join`, { method: "POST" });
  return { tree: toTree(r.tree), me: toMember(r.tree.id, r.member), alreadyMember: !r.joined };
}

const detail = (treeId: string) => apiFetch<TreeDetailDto>(`/trees/${enc(treeId)}`);

export async function getMyOrnament(treeId: string): Promise<{ tree: Tree; me: Member; taken: OrnamentId[]; closed: boolean }> {
  const d = await detail(treeId);
  return {
    tree: toTree(d),
    me: toMember(d.id, d.me),
    taken: d.members.filter((m) => m.userId !== d.me.userId).map((m) => toOrnamentId(m.ornament)),
    closed: !d.isOpen,
  };
}

export async function changeOrnament(treeId: string, ornament: OrnamentId): Promise<Member> {
  const body = toApiOrnament(ornament);
  if (!body) throw new ApiError("INVALID", "고를 수 없는 장식이에요.");
  const m = await apiFetch<MemberDto>(`/trees/${enc(treeId)}/members/me/ornament`, { method: "PATCH", json: body });
  return toMember(treeId, m);
}

async function myTimetable(treeId: string, userId: string): Promise<Timetable> {
  const list = await apiFetch<TimetableDto[]>(`/trees/${enc(treeId)}/timetables`);
  const mine = list.find((t) => t.userId === userId) ?? { userId, confirmedAt: null, items: [] };
  return toTimetable(treeId, mine);
}

export async function getMyPlan(treeId: string): Promise<{ tree: Tree; me: Member; memberCount: number; timetable: Timetable; closed: boolean }> {
  const d = await detail(treeId);
  const timetable = await myTimetable(treeId, d.me.userId);
  return { tree: toTree(d), me: toMember(d.id, d.me), memberCount: d.memberCount, timetable, closed: !d.isOpen };
}

const body = (input: ItemInput) => ({
  startTime: input.time,
  title: input.title.trim(),
  place: input.place.trim(),
  memo: input.memo.trim(),
});

function me() {
  const s = getSession();
  if (!s) throw new ApiError("NO_SESSION", "닉네임을 먼저 입력해 주세요.");
  return s.userId;
}

export async function addItem(treeId: string, input: ItemInput): Promise<Timetable> {
  await apiFetch(`/trees/${enc(treeId)}/schedule-items`, { method: "POST", json: body(input) });
  return myTimetable(treeId, me());
}

export async function updateItem(treeId: string, itemId: string, input: ItemInput): Promise<Timetable> {
  await apiFetch(`/trees/${enc(treeId)}/schedule-items/${enc(itemId)}`, { method: "PATCH", json: body(input) });
  return myTimetable(treeId, me());
}

export async function deleteItem(treeId: string, itemId: string): Promise<Timetable> {
  await apiFetch(`/trees/${enc(treeId)}/schedule-items/${enc(itemId)}`, { method: "DELETE" });
  return myTimetable(treeId, me());
}

export async function confirmTimetable(treeId: string): Promise<Timetable> {
  const t = await apiFetch<TimetableDto>(`/trees/${enc(treeId)}/timetable/confirm`, { method: "POST" });
  return toTimetable(treeId, t);
}
