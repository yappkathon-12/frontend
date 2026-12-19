"use client";

// 온보딩 화면 공용 부품. 모양은 기준본 시안(story.css)의 클래스를 그대로 쓴다.

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { USE_SAMPLE } from "@/shared/api";
import type { OrnamentId, TreeDay } from "@/shared/types";
import styles from "./onboarding.module.css";

const PATHS = {
  plus: "M5 12h14M12 5v14",
  back: "m15 5-7 7 7 7",
  right: "m9 5 7 7-7 7",
  close: "M5 5l14 14M5 19 19 5",
  calendar: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M7 3v4M17 3v4M3 10h18M7 14h2m3 0h2m-7 3h2",
  users: "M3 20v-2q0-5 6-5t6 5v2M9 11a4 4 0 1 1 .01 0M16 4q6 3 0 7M17 14q4 1 4 6",
  invite: "M2 20q0-6 7-6t7 6M9 11a4 4 0 1 1 .01 0M16 9h6m-3-3v6",
  edit: "M14 5 18 9M5 14 16.6 2.6a1.6 1.6 0 0 1 2.3 0l2.5 2.5a1.6 1.6 0 0 1 0 2.3L10 19l-6 1ZM13 21h8",
  tree: "m12 2-6 8h3l-5 6h4l-5 4h18l-5-4h4l-5-6h3zM12 20v2",
  link: "M9 15l6-6M7 10l-2 2a5 5 0 0 0 7 7l2-2M17 14l2-2a5 5 0 0 0-7-7l-2 2",
  share: "M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2",
  lock: "M7 10V7a5 5 0 1 1 10 0v3M4 10h16v11H4zM12 14v3",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      Merry Us
      <svg viewBox="0 0 30 32" fill="currentColor" aria-hidden="true">
        <path d="M12 1Q12 13 23 14Q12 15 12 28Q10 16 1 14Q11 13 12 1M25 0Q25 6 30 6Q25 7 25 13Q24 7 19 6Q24 6 25 0" />
      </svg>
    </span>
  );
}

/** 상단 내비게이션: 뒤로 가기 + 로고 + (오른쪽 버튼) */
export function Nav({ backHref, backLabel, right }: { backHref: string; backLabel: string; right?: ReactNode }) {
  return (
    <nav className="nav">
      <Link href={backHref} className={`back ${styles.navLink}`}>
        <Icon name="back" />
        {backLabel}
      </Link>
      <Logo />
      {right ?? <span aria-hidden="true" />}
    </nav>
  );
}

export function PageTitle({ title, intro }: { title: ReactNode; intro?: ReactNode }) {
  return (
    <div className="room-title">
      <h1>{title}</h1>
      {intro && <p className="intro">{intro}</p>}
    </div>
  );
}

/** 장식 없는 풍경 그림 (랜딩·초대). 오너먼트가 걸린 트리는 B의 트리 홈이 그린다. */
export function Scenery() {
  return (
    <section className="scenery" aria-label="크리스마스 풍경">
      <div className="art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="night" src="/preview/assets/night.png" alt="눈 내린 마을에서 곰과 펭귄이 올려다보는 전나무" />
        <div className="topstar lit">
          <svg viewBox="-8 -8 116 116" aria-hidden="true">
            <path className="rays" d="M50-7v-15M85 14l11-13M105 69l15 6M15 14 4 1M-5 69l-15 6M50 96v15" stroke="#ffe29c" strokeWidth="4" strokeLinecap="round" />
            <path d="M50 4L64 34 97 38 73 61 79 94 50 78 21 94 27 61 3 38 36 34Z" fill="#ffdb58" stroke="#fff2a9" strokeWidth="4.5" strokeLinejoin="round" />
            <path d="M50 8 50 54 37 36ZM50 54 93 39 72 60ZM50 54 76 89 50 76ZM50 54 25 89 29 60ZM50 54 8 40 38 36Z" fill="#f5a91f" />
            <path d="m39 36 11-26 1 33-4 6Z" fill="#fff3b1" />
          </svg>
        </div>
      </div>
      <Logo />
    </section>
  );
}

/** 화면 틀. 기준본의 #app 한 열 구조(head + scenery? + inside)를 그대로 쓴다. */
export function Screen({ view, head, children, art }: { view: string; head: ReactNode; children: ReactNode; art?: boolean }) {
  return (
    <main id="app" className={art ? `${view} withart` : view}>
      <header className="head">{head}</header>
      {art && <Scenery />}
      <article className="inside">
        {children}
        {USE_SAMPLE && (
          <p className={styles.sample}>
            <span>샘플</span> 실제 서버에 저장되지 않고 이 브라우저에만 남아요.
          </p>
        )}
      </article>
    </main>
  );
}

export function Loading({ label = "불러오는 중이에요" }: { label?: string }) {
  return (
    <p className={styles.loading} role="status">
      {label}
    </p>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className={styles.error} role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="textbtn" onClick={onRetry}>
          다시 시도
        </button>
      )}
    </div>
  );
}

export const dayLabel = (day: TreeDay) => `12월 ${day}일 (${day === "25" ? "금" : "목"})`;

/** 날짜 · 인원 줄 */
export function TreeSub({ day, memberCount }: { day: TreeDay; memberCount: number }) {
  return (
    <div className="sub">
      <span className="inline">
        <Icon name="calendar" />
        {dayLabel(day)}
      </span>
      <span className="divider" />
      <span className="inline">
        <Icon name="users" />
        {memberCount}명
      </span>
    </div>
  );
}

// TODO(B와 맞추기): 장식 이름·그림 매핑은 B의 src/features/tree/ornaments.ts가 생기면 그걸 읽는다.
export const ORNAMENT_NAMES = ["빨간 눈꽃 구슬", "금빛 종", "진저브레드 쿠키", "하늘색 장갑", "초록 눈꽃 구슬", "푸른 종", "민트 쿠키", "분홍 장갑"];

export function Orn({ id, className }: { id: OrnamentId; className?: string }) {
  const style = { "--pos": `${(id % 2) * 100}% ${Math.floor((id % 4) / 2) * 100}%`, "--h": `${id > 3 ? 150 : 0}deg` } as React.CSSProperties;
  return <span aria-hidden="true" className={`orn ${className ?? ""}`} style={style} />;
}

/** 하단 시트 (기준본의 dialog 스타일) */
export function Sheet({
  open,
  title,
  onClose,
  children,
  className,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={className} aria-labelledby="sheetTitle" onClose={onClose} onCancel={onClose}>
      {open && (
        <div className="dialogbody">
          <div className="dialoghead">
            <h2 id="sheetTitle">{title}</h2>
            <button type="button" aria-label="닫기" onClick={onClose}>
              <Icon name="close" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** 잠깐 떴다 사라지는 안내 (기준본 #toast 스타일) */
export function useToast() {
  const [text, setText] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = (t: string) => {
    clearTimeout(timer.current);
    setText(t);
    timer.current = setTimeout(() => setText(""), 2600);
  };
  const node = (
    <div id="toast" role="status" aria-live="polite" className={text ? "show" : ""}>
      {text}
    </div>
  );
  return { show, node };
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : "문제가 생겼어요. 다시 시도해 주세요.";
}
