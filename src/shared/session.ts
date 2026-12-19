"use client";

// 세션: 지금은 브라우저 저장소에 닉네임과 사용자 ID를 둔다 (샘플).
// Supabase 익명 로그인을 붙일 때 이 파일만 바꾸면 되도록 화면은 아래 함수만 쓴다.

import { useSyncExternalStore } from "react";
import type { Session } from "./types";
import { LIMITS } from "./types";

const KEY = "merry-us:session";
const listeners = new Set<() => void>();

function read(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    return s?.userId && s?.nickname ? s : null;
  } catch {
    return null;
  }
}

// useSyncExternalStore는 같은 값이면 같은 참조를 돌려줘야 해서 캐시한다.
let cachedRaw: string | null | undefined;
let cached: Session | null = null;
function snapshot(): Session | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = read();
  }
  return cached;
}

function emit() {
  listeners.forEach((l) => l());
}

export function getSession(): Session | null {
  return snapshot();
}

export function validNickname(value: string): boolean {
  const n = value.trim().length;
  return n >= LIMITS.nickname.min && n <= LIMITS.nickname.max;
}

/** 닉네임으로 시작하기. 이미 세션이 있으면 그 사용자를 그대로 쓴다. */
export async function startSession(nickname: string): Promise<Session> {
  const name = nickname.trim();
  if (!validNickname(name)) throw new Error("닉네임은 2~10자로 입력해 주세요.");
  const existing = read();
  const session: Session = { userId: existing?.userId ?? crypto.randomUUID(), nickname: name };
  localStorage.setItem(KEY, JSON.stringify(session));
  emit();
  return session;
}

export function clearSession() {
  localStorage.removeItem(KEY);
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * 현재 세션. 서버 렌더링 중에는 `undefined`(아직 모름), 브라우저에서는 세션 또는 `null`.
 */
export function useSession(): Session | null | undefined {
  return useSyncExternalStore(subscribe, snapshot, () => undefined);
}

/** `?next=`로 받은 주소가 이 앱 안의 경로일 때만 돌려준다 (외부 주소로 튕기지 않게). */
export function safeNext(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
