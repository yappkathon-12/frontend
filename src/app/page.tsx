"use client";

import Script from "next/script";
import { useState } from "react";

export default function Home() {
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
