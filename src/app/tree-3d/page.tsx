"use client";

import { useEffect } from "react";
import Home from "../page";
import styles from "./tree.module.css";

// The preview rewrites #app when a scene changes. Keep its accessible buttons
// and history intact, replacing just the background while the room is visible.
export default function TreeStudy() {
  useEffect(() => {
    const app = document.getElementById("app")!;
    let host: HTMLElement | null = null;
    let stage: ReturnType<typeof import("./scene").createTree>;
    let stopped = false;

    async function sync() {
      const next = app.classList.contains("home")
        ? app.querySelector<HTMLElement>(".scenery")
        : null;
      if (next === host) return;
      stage?.detach();
      host = next;
      if (!next) return;
      try {
        const { createTree } = await import("./scene");
        if (stopped || host !== next) return;
        stage ??= createTree(styles.live);
        stage?.attach(next);
      } catch {
        // The original illustration and interactions remain usable without WebGL.
        stage?.dispose();
        stage = undefined;
        next.classList.remove(styles.live);
      }
    }
    const observer = new MutationObserver(sync);
    observer.observe(app, { childList: true });
    sync();
    return () => {
      stopped = true;
      observer.disconnect();
      stage?.dispose();
    };
  }, []);

  return <Home />;
}
