import type { Metadata } from "next";
import Invite from "@/features/onboarding/Invite";

// TODO(P1): 초대 미리보기 API가 생기면 트리 이름·인원으로 OG 메타데이터 생성
export const metadata: Metadata = {
  title: "크리스마스 트리 초대 · Merry Us",
  description: "친구가 크리스마스 트리에 초대했어요. 닉네임만 입력하면 바로 참여해요.",
};

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ join?: string }>;
}) {
  const [{ code }, { join }] = await Promise.all([params, searchParams]);
  return <Invite code={decodeURIComponent(code)} autoJoin={join === "1"} />;
}
