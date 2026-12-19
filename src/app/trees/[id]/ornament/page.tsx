import type { Metadata } from "next";
import Ornament from "@/features/onboarding/Ornament";

export const metadata: Metadata = { title: "내 오너먼트 · Merry Us" };

export default async function OrnamentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Ornament treeId={id} />;
}
