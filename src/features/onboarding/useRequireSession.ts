"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "@/shared/session";

/**
 * 닉네임이 필요한 화면에서 쓴다. 세션이 없으면 /start로 보내고, 입력 후 지금 주소로 돌아오게 한다.
 * 반환값: undefined(확인 중) | 세션 | null(이동 중)
 */
export function useRequireSession() {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (session === null) router.replace(`/start?next=${encodeURIComponent(pathname)}`);
  }, [session, router, pathname]);
  return session;
}
