"use client";

// 온보딩 데이터 동작. USE_SAMPLE이면 샘플 저장소, 아니면 실제 API(remote.ts).
// 화면 코드는 이 파일의 함수만 부른다.

import { ApiError, USE_SAMPLE, sampleDelay } from "@/shared/api";
import { availableOrnament, toServerOrnament } from "@/features/tree/ornaments";
import { getSession } from "@/shared/session";
import { isClosed, newId, newInviteCode, readDb, writeDb, endsAtFor, now } from "@/shared/sampleStore";
import * as remote from "./remote";
import {
  LIMITS,
  MAX_ITEMS,
  MAX_MEMBERS,
  type InvitePreview,
  type Member,
  type MyTreeSummary,
  type OrnamentId,
  type ScheduleItem,
  type Timetable,
  type Tree,
  type TreeDay,
} from "@/shared/types";

function requireSession() {
  const s = getSession();
  if (!s) throw new ApiError("NO_SESSION", "닉네임을 먼저 입력해 주세요.");
  return s;
}

function freeOrnament(members: Member[]): OrnamentId {
  const id = availableOrnament(members.map(m => m.ornament));
  if (id !== null) return id;
  throw new ApiError("FULL", "남은 장식이 없어요.");
}

function findTree(treeId: string) {
  const db = readDb();
  const tree = db.trees.find((t) => t.id === treeId);
  if (!tree) throw new ApiError("NOT_FOUND", "트리를 찾을 수 없어요.");
  return { db, tree };
}

function requireMember(treeId: string) {
  const s = requireSession();
  const { db, tree } = findTree(treeId);
  const members = db.members.filter((m) => m.treeId === treeId);
  const me = members.find((m) => m.userId === s.userId);
  if (!me) throw new ApiError("NOT_MEMBER", "이 트리의 멤버가 아니에요.");
  return { db, tree, members, me, session: s };
}

function requireOpen(tree: Tree) {
  if (isClosed(tree)) throw new ApiError("CLOSED", "종료된 트리예요. 더는 바꿀 수 없어요.");
}

// ── R1 랜딩: 내 트리 목록 ──────────────────────────────

export async function listMyTrees(): Promise<MyTreeSummary[]> {
  if (!USE_SAMPLE) return remote.listMyTrees();
  await sampleDelay();
  const s = getSession();
  if (!s) return [];
  const db = readDb();
  const mine = db.members.filter((m) => m.userId === s.userId);
  return mine
    .map((m) => db.trees.find((t) => t.id === m.treeId))
    .filter((t): t is Tree => !!t)
    .map((tree) => ({
      tree,
      memberCount: db.members.filter((m) => m.treeId === tree.id).length,
      closed: isClosed(tree),
    }))
    .sort((a, b) => b.tree.createdAt.localeCompare(a.tree.createdAt));
}

// ── R3 트리 만들기 ──────────────────────────────────

export async function createTree(name: string, day: TreeDay): Promise<{ tree: Tree; me: Member }> {
  if (!USE_SAMPLE) return remote.createTree(name, day);
  await sampleDelay();
  const s = requireSession();
  const trimmed = name.trim();
  if (trimmed.length < LIMITS.treeName.min || trimmed.length > LIMITS.treeName.max)
    throw new ApiError("INVALID", "트리 이름은 1~20자로 입력해 주세요.");
  if (day !== "24" && day !== "25") throw new ApiError("INVALID", "날짜를 골라 주세요.");
  const db = readDb();
  const at = new Date(now()).toISOString();
  const tree: Tree = {
    id: newId("tree"),
    name: trimmed,
    day,
    inviteCode: newInviteCode(new Set(db.trees.map((t) => t.inviteCode))),
    ownerId: s.userId,
    endsAt: endsAtFor(day),
    createdAt: at,
  };
  const me: Member = { treeId: tree.id, userId: s.userId, nickname: s.nickname, ornament: 0, joinedAt: at };
  db.trees.push(tree);
  db.members.push(me);
  db.timetables.push({ treeId: tree.id, userId: s.userId, confirmedAt: null, items: [] });
  writeDb(db);
  return { tree, me };
}

// ── R4 초대 ─────────────────────────────────────────

export async function getInvitePreview(code: string): Promise<InvitePreview> {
  if (!USE_SAMPLE) return remote.getInvitePreview(code);
  await sampleDelay();
  const db = readDb();
  const tree = db.trees.find((t) => t.inviteCode === code.trim().toUpperCase());
  if (!tree) return { status: "invalid" };
  const members = db.members.filter((m) => m.treeId === tree.id);
  const s = getSession();
  const base = { treeId: tree.id, name: tree.name, day: tree.day, memberCount: members.length };
  // 이미 멤버면 만석·종료여도 들어갈 수 있다
  if (s && members.some((m) => m.userId === s.userId)) return { status: "member", ...base };
  if (isClosed(tree)) return { status: "closed", ...base };
  if (members.length >= MAX_MEMBERS) return { status: "full", ...base };
  return { status: "open", ...base };
}

/** 참여하기. 이미 멤버면 기존 멤버를 그대로 돌려준다 (반복 탭에도 1명만). */
export async function joinTree(code: string): Promise<{ tree: Tree; me: Member; alreadyMember: boolean }> {
  if (!USE_SAMPLE) return remote.joinTree(code);
  await sampleDelay();
  const s = requireSession();
  const db = readDb();
  const tree = db.trees.find((t) => t.inviteCode === code.trim().toUpperCase());
  if (!tree) throw new ApiError("NOT_FOUND", "이 링크로는 트리를 찾을 수 없어요.");
  const members = db.members.filter((m) => m.treeId === tree.id);
  const existing = members.find((m) => m.userId === s.userId);
  if (existing) return { tree, me: existing, alreadyMember: true };
  requireOpen(tree);
  if (members.length >= MAX_MEMBERS) throw new ApiError("FULL", "인원이 가득 찼어요.");
  const me: Member = {
    treeId: tree.id,
    userId: s.userId,
    nickname: s.nickname,
    ornament: freeOrnament(members),
    joinedAt: new Date(now()).toISOString(),
  };
  db.members.push(me);
  db.timetables.push({ treeId: tree.id, userId: s.userId, confirmedAt: null, items: [] });
  writeDb(db);
  return { tree, me, alreadyMember: false };
}

// ── R5 오너먼트 ──────────────────────────────────────

export async function getMyOrnament(treeId: string): Promise<{ tree: Tree; me: Member; taken: OrnamentId[]; closed: boolean }> {
  if (!USE_SAMPLE) return remote.getMyOrnament(treeId);
  await sampleDelay();
  const { tree, members, me } = requireMember(treeId);
  return { tree, me, taken: members.filter((m) => m !== me).map((m) => m.ornament), closed: isClosed(tree) };
}

export async function changeOrnament(treeId: string, ornament: OrnamentId): Promise<Member> {
  if (!USE_SAMPLE) return remote.changeOrnament(treeId, ornament);
  await sampleDelay();
  const { db, tree, members, me } = requireMember(treeId);
  requireOpen(tree);
  if (!toServerOrnament(ornament)) throw new ApiError("INVALID", "없는 장식이에요.");
  if (members.some((m) => m.userId !== me.userId && m.ornament === ornament))
    throw new ApiError("TAKEN", "다른 친구가 먼저 골랐어요. 다른 장식을 골라 주세요.");
  const row = db.members.find((m) => m.treeId === treeId && m.userId === me.userId)!;
  row.ornament = ornament;
  writeDb(db);
  const saved = readDb().members.find(m => m.treeId === treeId && m.userId === me.userId);
  if (saved?.ornament !== ornament) throw new ApiError("NETWORK", "장식을 저장하지 못했어요. 다시 시도해 주세요.");
  return row;
}

// ── R6 내 일정 ───────────────────────────────────────

function myTimetable(treeId: string) {
  const ctx = requireMember(treeId);
  let tt = ctx.db.timetables.find((t) => t.treeId === treeId && t.userId === ctx.session.userId);
  if (!tt) {
    tt = { treeId, userId: ctx.session.userId, confirmedAt: null, items: [] };
    ctx.db.timetables.push(tt);
  }
  return { ...ctx, tt };
}

export async function getMyPlan(treeId: string): Promise<{ tree: Tree; me: Member; memberCount: number; timetable: Timetable; closed: boolean }> {
  if (!USE_SAMPLE) return remote.getMyPlan(treeId);
  await sampleDelay();
  const { tree, me, members, tt } = myTimetable(treeId);
  return { tree, me, memberCount: members.length, timetable: tt, closed: isClosed(tree) };
}

export type ItemInput = { time: string; title: string; place: string; memo: string };

function validateItem(input: ItemInput, items: ScheduleItem[], editId?: string): ItemInput {
  const time = input.time;
  if (!/^([01]\d|2[0-3]):[0-5]0$/.test(time)) throw new ApiError("INVALID", "시작 시간은 10분 단위로 골라 주세요.");
  const title = input.title.trim();
  if (title.length < LIMITS.itemTitle.min || title.length > LIMITS.itemTitle.max)
    throw new ApiError("INVALID", "할 일은 1~20자로 입력해 주세요.");
  const memo = input.memo.trim();
  if (memo.length > LIMITS.itemMemo.max) throw new ApiError("INVALID", "메모는 50자까지 쓸 수 있어요.");
  if (items.some((a) => a.id !== editId && a.time === time))
    throw new ApiError("DUPLICATE_TIME", "같은 시간에 일정이 있어요. 다른 시간을 골라 주세요.");
  return { time, title, place: input.place.trim(), memo };
}

const byTime = (a: ScheduleItem, b: ScheduleItem) => a.time.localeCompare(b.time);

export async function addItem(treeId: string, input: ItemInput): Promise<Timetable> {
  if (!USE_SAMPLE) return remote.addItem(treeId, input);
  await sampleDelay();
  const { db, tree, tt } = myTimetable(treeId);
  requireOpen(tree);
  // 확정 뒤 추가 허용 여부는 미결정. 기획서 본문("확정 전후 언제든 추가")을 따른다.
  if (tt.items.length >= MAX_ITEMS) throw new ApiError("LIMIT", "일정은 10개까지 가능해요.");
  const clean = validateItem(input, tt.items);
  tt.items.push({ id: newId("item"), status: "planned", ...clean });
  tt.items.sort(byTime);
  writeDb(db);
  return tt;
}

export async function updateItem(treeId: string, itemId: string, input: ItemInput): Promise<Timetable> {
  if (!USE_SAMPLE) return remote.updateItem(treeId, itemId, input);
  await sampleDelay();
  const { db, tree, tt } = myTimetable(treeId);
  requireOpen(tree);
  const target = tt.items.find((a) => a.id === itemId);
  if (!target) throw new ApiError("NOT_FOUND", "이미 지워진 일정이에요.");
  Object.assign(target, validateItem(input, tt.items, itemId));
  tt.items.sort(byTime);
  writeDb(db);
  return tt;
}

export async function deleteItem(treeId: string, itemId: string): Promise<Timetable> {
  if (!USE_SAMPLE) return remote.deleteItem(treeId, itemId);
  await sampleDelay();
  const { db, tree, tt } = myTimetable(treeId);
  requireOpen(tree);
  // 확정한 타임테이블의 마지막 일정은 지울 수 없다 (확정 조건: 일정 1개 이상)
  if (tt.confirmedAt && tt.items.length <= 1)
    throw new ApiError("EMPTY", "확정한 타임테이블에는 일정이 1개 이상 있어야 해요.");
  // TODO(B와 확인): 기록이 달린 일정을 지울 때 기록·장식 처리
  tt.items = tt.items.filter((a) => a.id !== itemId);
  writeDb(db);
  return tt;
}

export async function confirmTimetable(treeId: string): Promise<Timetable> {
  if (!USE_SAMPLE) return remote.confirmTimetable(treeId);
  await sampleDelay();
  const { db, tree, tt } = myTimetable(treeId);
  requireOpen(tree);
  if (tt.items.length < 1) throw new ApiError("EMPTY", "일정을 1개 이상 추가해 주세요.");
  if (!tt.confirmedAt) tt.confirmedAt = new Date(now()).toISOString();
  writeDb(db);
  return tt;
}
