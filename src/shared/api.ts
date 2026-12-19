// 공통 호출. 각 기능 폴더의 actions.ts가 USE_SAMPLE이면 샘플 저장소, 아니면 apiFetch를 쓴다.
// 백엔드 계약: 백엔드 레포 docs/entry-tree.md, docs/schedule-record.md
// 인증: Authorization: Bearer <Supabase 액세스 토큰>, 에러 본문: { statusCode, code, message }

import { getAccessToken } from "./auth";
import { API_URL } from "./config";
import { clearSession } from "./session";

export { USE_SAMPLE } from "./config";

export type ApiErrorCode =
  | "INVALID"
  | "NOT_FOUND"
  | "NOT_MEMBER"
  | "FULL"
  | "CLOSED"
  | "DUPLICATE_TIME"
  | "LIMIT"
  | "EMPTY"
  | "TAKEN"
  | "HAS_RECORD"
  | "NO_SESSION"
  | "NETWORK";

/** 서버나 샘플 저장소가 거절한 이유. 화면은 code로 분기한다. */
export class ApiError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    /** 백엔드가 준 원래 코드 (예: TREE_FULL) */
    public serverCode?: string,
  ) {
    super(message);
  }
}

/** 백엔드 에러 코드 → 화면 분기 코드 */
const CODE_MAP: Record<string, ApiErrorCode> = {
  TREE_NOT_FOUND: "NOT_FOUND",
  INVITE_NOT_FOUND: "NOT_FOUND",
  SCHEDULE_ITEM_NOT_FOUND: "NOT_FOUND",
  NOT_MEMBER: "NOT_MEMBER",
  TREE_FULL: "FULL",
  TREE_CLOSED: "CLOSED",
  TREE_DATE_PASSED: "INVALID",
  ORNAMENT_TAKEN: "TAKEN",
  SCHEDULE_TIME_TAKEN: "DUPLICATE_TIME",
  TOO_MANY_SCHEDULE_ITEMS: "LIMIT",
  EMPTY_TIMETABLE: "EMPTY",
  LAST_SCHEDULE_ITEM: "EMPTY",
  ITEM_HAS_RECORD: "HAS_RECORD",
  PROFILE_REQUIRED: "NO_SESSION",
};

/** 샘플 모드에서 로딩 화면을 확인할 수 있게 넣는 지연 */
export const sampleDelay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

/**
 * 실제 API 호출. 로그인 상태면 토큰을 붙인다.
 * `auth: "optional"`이면 비로그인도 허용 (초대 미리보기).
 */
export async function apiFetch<T>(
  path: string,
  init: RequestInit & { json?: unknown; auth?: "required" | "optional" } = {},
): Promise<T> {
  const { json, auth = "required", ...rest } = init;
  let token: string | null = null;
  try {
    token = await getAccessToken();
  } catch (e) {
    if (auth === "required") throw new ApiError("NO_SESSION", e instanceof Error ? e.message : "닉네임을 먼저 입력해 주세요.");
  }

  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      ...rest,
      body: json === undefined ? rest.body : JSON.stringify(json),
      headers: {
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...rest.headers,
      },
    });
  } catch {
    throw new ApiError("NETWORK", "연결이 불안정해요. 다시 시도해 주세요.");
  }

  if (res.status === 204) return undefined as T;
  // 서버가 토큰을 거절하면(만료·다른 프로젝트 토큰) 세션을 지워 닉네임 화면으로 보낸다
  if (res.status === 401 && token) clearSession();
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { code?: string; message?: string | string[] } | null;
    const serverCode = body?.code;
    const message = Array.isArray(body?.message) ? body.message[0] : body?.message;
    const code: ApiErrorCode =
      (serverCode && CODE_MAP[serverCode]) || (res.status === 401 ? "NO_SESSION" : res.status === 404 ? "NOT_FOUND" : "INVALID");
    throw new ApiError(code, message || `요청이 거절됐어요 (${res.status})`, serverCode);
  }
  return (await res.json()) as T;
}
