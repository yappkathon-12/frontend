// 공통 호출. 백엔드(NestJS) 엔드포인트가 확정되기 전까지 화면은 샘플 저장소를 쓴다.
// 실제 연결 시 각 기능 폴더의 actions.ts에서 USE_SAMPLE 분기 대신 apiFetch를 호출한다.

import { getSession } from "./session";

/** true면 샘플 데이터. `.env.local`에 NEXT_PUBLIC_USE_SAMPLE=false를 넣으면 실제 API. */
export const USE_SAMPLE = process.env.NEXT_PUBLIC_USE_SAMPLE !== "false";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

/** 서버나 샘플 저장소가 거절한 이유. 화면은 code로 분기한다. */
export class ApiError extends Error {
  constructor(
    public code:
      | "INVALID"
      | "NOT_FOUND"
      | "NOT_MEMBER"
      | "FULL"
      | "CLOSED"
      | "DUPLICATE_TIME"
      | "LIMIT"
      | "EMPTY"
      | "TAKEN"
      | "NO_SESSION"
      | "NETWORK",
    message: string,
  ) {
    super(message);
  }
}

/** 샘플 모드에서 로딩 화면을 확인할 수 있게 넣는 지연 */
export const sampleDelay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

/**
 * 실제 API 호출. 메서드·경로·인증 전달 형식은 백엔드와 확인 전이라 아직 쓰는 곳이 없다.
 * TODO(백엔드 확인): Supabase 세션 JWT를 Authorization 헤더로 보내는지 확인.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = getSession();
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(session ? { Authorization: `Bearer ${session.userId}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError("NETWORK", "연결이 불안정해요. 다시 시도해 주세요.");
  }
  if (!res.ok) throw new ApiError("INVALID", `요청이 거절됐어요 (${res.status})`);
  return (await res.json()) as T;
}
