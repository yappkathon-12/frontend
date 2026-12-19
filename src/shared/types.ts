// 온보딩(A)과 트리(B)가 함께 쓰는 화면용 데이터 형식.
// 백엔드 응답(DTO)과 다른 부분은 src/shared/apiTypes.ts의 변환 함수가 맞춘다.

/** 트리 날짜. 기획상 12/24 또는 12/25 중 하루. */
export type TreeDay = "24" | "25";

/**
 * 오너먼트 ID. 시안 기준 0~7 (4가지 모양 × 2가지 색).
 * 서버 ID는 미정이라 B의 `src/features/tree/ornaments.ts` 매핑이 생기면 그쪽을 따른다.
 */
export type OrnamentId = number;

export type Session = {
  userId: string;
  nickname: string;
  /** 실제 API 모드의 Supabase 익명 세션 토큰 (샘플 모드에는 없음) */
  auth?: { accessToken: string; refreshToken: string; expiresAt: number };
};

export type Tree = {
  id: string;
  name: string;
  day: TreeDay;
  inviteCode: string;
  ownerId: string;
  /** 읽기 전용이 되는 시각 (트리 날짜 다음 날 00:00 KST), ISO 문자열 */
  endsAt: string;
  createdAt: string;
};

export type Member = {
  treeId: string;
  userId: string;
  nickname: string;
  ornament: OrnamentId;
  joinedAt: string;
};

export type ScheduleStatus = "planned" | "done" | "skipped";

export type ScheduleItem = {
  id: string;
  /** "HH:MM" (KST, 10분 단위) */
  time: string;
  title: string;
  place: string;
  memo: string;
  status: ScheduleStatus;
};

export type Timetable = {
  treeId: string;
  userId: string;
  /** null이면 미확정 */
  confirmedAt: string | null;
  items: ScheduleItem[];
};

/** 내 트리 목록 한 줄 */
export type MyTreeSummary = {
  tree: Tree;
  memberCount: number;
  closed: boolean;
};

/** 초대 링크 미리보기 결과. 트리 ID는 이미 멤버일 때만 알 수 있다 (비멤버에게는 이름·날짜·인원만). */
export type InvitePreview =
  | { status: "invalid" }
  | { status: "member"; treeId: string; name: string; day: TreeDay; memberCount: number }
  | { status: "open" | "full" | "closed"; treeId?: string; name: string; day: TreeDay; memberCount: number };

export const MAX_MEMBERS = 8;
export const MAX_ITEMS = 10;
export const LIMITS = {
  nickname: { min: 2, max: 10 },
  treeName: { min: 1, max: 20 },
  itemTitle: { min: 1, max: 20 },
  itemMemo: { max: 50 },
} as const;
