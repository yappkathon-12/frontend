"use client";

// R1 랜딩 (/): 서비스 소개 · 트리 만들기 · 내가 참여한 트리 목록

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/shared/session";
import type { MyTreeSummary } from "@/shared/types";
import treeStyles from "@/app/tree-3d/tree.module.css";
import { listMyTrees } from "./actions";
import { ErrorBox, Icon, Loading, Logo, Screen, errorMessage } from "./ui";
import styles from "./onboarding.module.css";

export default function Landing() {
  const session = useSession();
  const [trees, setTrees] = useState<MyTreeSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // Enhance only this screen's static scenery. The shared invite illustration
    // stays unchanged, and no member, record or interactive ornament is mounted.
    const host = document.querySelector<HTMLElement>("main#app.landing > .scenery");
    if (!host) return;
    let disposed = false;
    let scene: ReturnType<typeof import("@/app/tree-3d/scene").createTree>;
    import("@/app/tree-3d/scene").then(({ createTree }) => {
      if (disposed) return;
      scene = createTree(treeStyles.live);
      scene?.attach(host);
    }).catch(() => {
      // The original image remains visible until the first successful render.
      scene?.dispose();
    });
    return () => {
      disposed = true;
      scene?.dispose();
    };
  }, []);

  const load = useCallback(async () => {
    setError("");
    try {
      setTrees(await listMyTrees());
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    if (session !== undefined) load();
  }, [session, load]);

  // 닉네임이 없으면 /start를 거쳐 /new로 (useRequireSession이 처리)
  const head = (
    <div className="nav welcome">
      <Logo />
      {session && <span className="muted" style={{ marginInlineStart: "auto" }}>{session.nickname} 님</span>}
    </div>
  );

  return (
    <Screen view="landing" head={head} art>
      <div className="welcomeTitle">
        <h1>
          각자의 하루를
          <br />한 그루에 담아요
        </h1>
        <p className="intro">
          크리스마스에 하고 싶은 일을 정해 보세요.
          <br />
          기록을 남길 때마다 친구들과 나눈 트리에 오너먼트가 하나씩 걸려요.
        </p>
        <Link href="/new" className={`btn ${styles.linkButton}`}>
          <Icon name="plus" />
          트리 만들기
        </Link>
      </div>

      <section className="mytrees">
        <h2>내가 참여한 트리</h2>
        {error ? (
          <ErrorBox message={error} onRetry={load} />
        ) : session === undefined || (session && trees === null) ? (
          <Loading />
        ) : !trees?.length ? (
          <p className="hint">참여한 트리가 여기에 모여요.</p>
        ) : (
          trees.map(({ tree, memberCount, closed }) => (
            <Link key={tree.id} href={`/trees/${tree.id}`} className={`roomrow ${styles.linkButton}`}>
              <span className="thumb" />
              <span className="fill">
                <b>{tree.name}</b>
                <small>
                  12월 {tree.day}일 · {memberCount}명{closed ? " · 읽기 전용" : ""}
                </small>
              </span>
              <Icon name="right" />
            </Link>
          ))
        )}
      </section>
    </Screen>
  );
}
