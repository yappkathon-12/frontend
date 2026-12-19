// 환경 설정. 값은 `.env.local`에 넣는다 (커밋 금지).
//
//   NEXT_PUBLIC_USE_SAMPLE=false                  실제 API 사용 (기본은 샘플)
//   NEXT_PUBLIC_API_URL=https://...               NestJS 백엔드 주소 (끝에 / 없이)
//   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
//   NEXT_PUBLIC_SUPABASE_ANON_KEY=...             공개(anon/publishable) 키. service_role 키는 절대 넣지 않는다.

/** true면 샘플 데이터(브라우저 저장소), false면 실제 API */
export const USE_SAMPLE = process.env.NEXT_PUBLIC_USE_SAMPLE !== "false";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
