import type { Metadata } from "next";
import Plan from "@/features/onboarding/Plan";

export const metadata: Metadata = { title: "내 타임테이블 · Merry Us" };

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Plan treeId={id} />;
}
