"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import Landing from "@/features/onboarding/Landing";

/**
 * R1 랜딩. 주소에 #장면 이름이 있으면(예: /#board) 기준본 클릭 시안을 그대로 띄운다.
 * 시연·비교용 시안 진입을 유지하기 위해서다 (docs/frontend-handoff.md).
 */
export default function Home() {
  const [mode, setMode] = useState<"pending" | "landing" | "story">("pending");

  useEffect(() => {
    const pick = () => setMode(window.location.hash.length > 1 || window.location.search === "?compare" ? "story" : "landing");
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, []);

  if (mode === "pending") return null;
  if (mode === "landing") return <Landing />;
  return <Storyboard />;
}

function Storyboard() {
  // The storyboard scripts share one DOM and must run in this order.
  const [storyReady, setStoryReady] = useState(false);

  return (
    <>
      <main id="app" />
      <dialog id="sheet" aria-labelledby="sheetTitle" />
      <div id="toast" role="status" aria-live="polite" />
      <Script src="/preview/story.js" onReady={() => setStoryReady(true)} />
      {storyReady && <Script src="/preview/steps.js" />}
    </>
  );
}
