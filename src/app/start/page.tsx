import type { Metadata } from "next";
import Nickname from "@/features/onboarding/Nickname";

export const metadata: Metadata = { title: "닉네임 입력 · Merry Us" };

export default async function StartPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <Nickname next={next} />;
}
