import type { Metadata } from "next";
import CreateTree from "@/features/onboarding/CreateTree";

export const metadata: Metadata = { title: "트리 만들기 · Merry Us" };

export default function NewTreePage() {
  return <CreateTree />;
}
