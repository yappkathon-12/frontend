"use client";

// Supabase 익명 로그인 (실제 API 모드에서만 쓴다).
// supabase-js를 아직 설치하지 않아서 GoTrue REST를 직접 부른다:
//   익명 가입  POST {SUPABASE_URL}/auth/v1/signup               { data: { nickname } }
//   토큰 갱신  POST {SUPABASE_URL}/auth/v1/token?grant_type=refresh_token  { refresh_token }
// TODO(키 받은 뒤 확인): 실제 프로젝트에서 응답 형식 확인. supabase-js를 넣기로 하면 이 파일만 교체한다.
// 백엔드 계약: 백엔드 레포 docs/entry-tree.md "로그인 (닉네임 = 익명 세션)"

import { API_URL, SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";
import { clearSession, getSession, saveSession } from "./session";
import type { Session } from "./types";

type TokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at?: number;
  user: { id: string };
};

class AuthError extends Error {
  code = "NO_SESSION" as const;
}

function requireConfig() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !API_URL)
    throw new AuthError("서버 연결 설정이 없어요. (.env.local 확인)");
}

async function gotrue(path: string, body: unknown): Promise<TokenResponse> {
  requireConfig();
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/auth/v1${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthError("연결이 불안정해요. 다시 시도해 주세요.");
  }
  if (!res.ok) throw new AuthError("로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
  return (await res.json()) as TokenResponse;
}

function toSession(t: TokenResponse, nickname: string): Session {
  const expiresAt = t.expires_at ? t.expires_at * 1000 : Date.now() + t.expires_in * 1000;
  return { userId: t.user.id, nickname, auth: { accessToken: t.access_token, refreshToken: t.refresh_token, expiresAt } };
}

/** 닉네임으로 익명 세션을 만들고, 백엔드 프로필 닉네임도 맞춘다. 이미 세션이 있으면 그 사용자를 쓴다. */
export async function startApiSession(nickname: string): Promise<Session> {
  const existing = getSession();
  let session: Session;
  if (existing?.auth) {
    session = { ...existing, nickname };
  } else {
    session = toSession(await gotrue("/signup", { data: { nickname } }), nickname);
  }
  saveSession(session);
  // 가입 트리거가 프로필을 만들지만, 이미 있던 세션이거나 트리거가 건너뛴 경우를 위해 맞춘다 (PUT /me는 덮어쓰기)
  const token = await getAccessToken();
  const res = await fetch(`${API_URL}/me`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ nickname }),
  }).catch(() => null);
  if (!res?.ok) throw new AuthError("닉네임을 저장하지 못했어요. 다시 시도해 주세요.");
  return session;
}

let refreshing: Promise<string> | null = null;

/** 유효한 액세스 토큰. 만료 1분 전이면 갱신하고, 갱신이 실패하면 세션을 지운다. */
export async function getAccessToken(): Promise<string> {
  const s = getSession();
  if (!s?.auth) throw new AuthError("닉네임을 먼저 입력해 주세요.");
  if (s.auth.expiresAt - Date.now() > 60_000) return s.auth.accessToken;
  refreshing ??= gotrue("/token?grant_type=refresh_token", { refresh_token: s.auth.refreshToken })
    .then((t) => {
      const next = toSession(t, s.nickname);
      saveSession(next);
      return next.auth!.accessToken;
    })
    .catch((e) => {
      clearSession();
      throw e;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}
