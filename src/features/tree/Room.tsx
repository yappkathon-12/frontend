"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { now } from "@/shared/sampleStore";
import type { ScheduleStatus } from "@/shared/types";
import { useRequireSession } from "@/features/onboarding/useRequireSession";
import { Icon, Nav, Loading, ErrorBox, Orn, dayLabel, errorMessage } from "@/features/onboarding/ui";
import InviteShare from "@/features/onboarding/InviteShare";
import { loadRoom, updateRecord, type RoomData } from "./actions";
import RoomTree, { type Entry, type Person } from "./RoomTree";
import styles from "./room.module.css";

const statusLabel = { planned: "예정", done: "완료", skipped: "건너뜀" };
const finished = (p: Person) => p.confirmed && p.items.length > 0 && p.items.every(i => i.status !== "planned");
const titles = { people: "함께 꾸미는 친구들", star: "완주의 별", detail: "기록 보기", write: "오늘의 기록", remove: "기록을 삭제할까요?" };
type Panel = keyof typeof titles | "invite" | null;

export default function Room({ treeId }: { treeId: string }) {
  const session = useRequireSession();
  const userId = session?.userId;
  const router = useRouter();
  const [data, setData] = useState<RoomData>();
  const [error, setError] = useState("");
  const [table, setTable] = useState(false);
  const [memberId, setMemberId] = useState("");
  const [panel, setPanel] = useState<Panel>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);
  const detailOffset = useRef<number | null>(null);
  const focusAfterSave = useRef<"star" | "record" | "schedule" | null>(null);
  const activeSheet = panel === "invite" ? null : panel;
  const [target, setTarget] = useState<{ owner: string; id: string }>();
  const [draft, setDraft] = useState("");
  const [warning, setWarning] = useState("");
  const [fresh, setFresh] = useState<string>();
  const [ignite, setIgnite] = useState(false);

  // Switch the native dialog and its contents before paint. Avoid a queued
  // close event from a previous sheet dismissing the next one.
  useLayoutEffect(() => {
    const dialog = sheet.current;
    if (!dialog) return;
    if (!activeSheet) {
      if (dialog.open) dialog.close();
      delete dialog.dataset.closing;
      detailOffset.current = null;
      const destination = focusAfterSave.current;
      if (destination) {
        const room = dialog.closest("main");
        const selector = destination === "star" ? ".topstar" :
          destination === "record" ? ".hang.fresh" : ".next button";
        const next = room?.querySelector<HTMLButtonElement>(selector)
          ?? room?.querySelector<HTMLButtonElement>("[data-return-item]");
        next?.focus({ preventScroll: true });
        focusAfterSave.current = null;
      }
      return;
    }
    const editing = dialog.open && activeSheet === "write";
    if (!dialog.open) dialog.showModal();
    const returning = activeSheet === "detail" && detailOffset.current !== null;
    dialog.scrollTop = returning ? detailOffset.current! : 0;
    const focus = returning ? removeButton.current :
      editing ? dialog.querySelector("textarea") : dialog.querySelector("button");
    focus?.focus({ preventScroll: true });
    if (activeSheet !== "remove") detailOffset.current = null;
  }, [activeSheet]);
  const refresh = useCallback(() => {
    try {
      setData(loadRoom(treeId));
      setError("");
    } catch (e) {
      setError(errorMessage(e));
      setData(undefined);
    }
  }, [treeId]);
  useEffect(() => {
    setPanel(null);
    setDraft("");
    if (!userId) return;
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh, userId]);

  const endsAt = data?.tree.endsAt;
  useEffect(() => {
    if (!endsAt || data?.closed) return;
    const remaining = Date.parse(endsAt) - now();
    if (remaining > 2147483647) return;
    const timer = window.setTimeout(refresh, Math.max(0, remaining) + 50);
    return () => window.clearTimeout(timer);
  }, [endsAt, data?.closed, refresh]);

  if (!userId || !data || data.people[0].userId !== userId) {
    return <main id="app"><header className="head"><Nav backHref="/" backLabel="내 트리" /></header>
      <article className="inside">{error ? <ErrorBox message={error} onRetry={refresh} /> : <Loading />}</article>
    </main>;
  }

  const { tree, people, closed } = data;
  const me = people[0];
  const selected = people.find(p => p.userId === memberId) ?? me;
  const records = people.flatMap(person => person.confirmed
    ? person.items.filter(i => i.status === "done").map(item => ({ person, item })) : []);
  const lit = people.every(finished);
  const next = me.items.find(i => i.status === "planned");
  const owner = people.find(p => p.userId === target?.owner);
  const current = owner?.items.find(item => item.id === target?.id);
  const editable = !closed && owner === me && me.confirmed;
  const editPlan = () => router.push("/trees/" + encodeURIComponent(treeId) + "/plan");
  const close = () => dismiss();
  function dismiss(afterExit?: () => void) {
    const dialog = sheet.current;
    const finish = () => { setPanel(null); setWarning(""); afterExit?.(); };
    if (!dialog?.open || !dialog.getAnimations || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    if (dialog.dataset.closing) return;
    // Keep the content mounted until the exit ends, including when animations
    // are cancelled by a motion preference change. No timeout on close.
    dialog.dataset.closing = "true";
    const exits = dialog.getAnimations().map(animation => animation.finished);
    void Promise.allSettled(exits).then(() => {
      if (sheet.current === dialog && dialog.dataset.closing) finish();
    });
  }
  function showTable(p: Person) {
    close();
    setMemberId(p.userId);
    setTable(true);
    setFresh(undefined);
    setIgnite(false);
  }
  function open({ person, item }: Entry) {
    setTarget({ owner: person.userId, id: item.id });
    setDraft(item.treeNote ?? "");
    setWarning("");
    setPanel(item.status === "done" ? "detail" : "write");
  }
  function save(status: ScheduleStatus) {
    if (!editable || !current || sheet.current?.dataset.closing) return;
    try {
      const updated = updateRecord(treeId, me.userId, current.id, status, draft);
      const added = status === "done" && current.status !== "done";
      const won = !lit && updated.people.every(finished);
      // A successful save should not turn the exiting compose form into an edit form.
      dismiss(() => {
        focusAfterSave.current = won ? "star" : added ? "record" : status === "done" ? null : "schedule";
        setData(updated);
        setFresh(added ? current.id : undefined);
        setIgnite(won);
        if (added || won) setTable(false);
      });
    } catch (e) {
      setWarning(errorMessage(e));
    }
  }

  return (
    <main id="app" className={styles.room + (table ? " table" : " home withart")}>
      <header className="head">
        <Nav backHref="/" backLabel="내 트리" right={!closed &&
          <button className="invite" onClick={() => setPanel("invite")}><Icon name="invite" />친구 초대</button>} />
        <div className="room-title">
          <h1 className={styles.wrap}>{tree.name}</h1>
          <div className="sub">
            <span className="inline"><Icon name="calendar" />{dayLabel(tree.day)}</span>
            <span className="divider" />
            <button className="inline peopleLink" aria-label={`친구 목록 ${people.length}명`} onClick={() => setPanel("people")}>
              <Icon name="users" />{people.length}명<Icon name="right" />
            </button>
            {closed && <span className="inline"><Icon name="lock" />읽기 전용</span>}
          </div>
        </div>
        <div className="tabs">
          <button className={table ? "" : "chosen"} aria-pressed={!table} onClick={() => setTable(false)}><Icon name="tree" />트리</button>
          <button className={table ? "chosen" : ""} aria-pressed={table} onClick={() => showTable(table ? selected : me)}>
            <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 3" /></svg>타임테이블
          </button>
        </div>
      </header>
      {!table && <RoomTree records={records} lit={lit} fresh={fresh} ignite={ignite} open={open} showStar={() => setPanel("star")} />}
      <article className="inside">
        {table ? <>
          <div className="memberTabs">
            {people.map(p => <button key={p.userId} className={p === selected ? "chosen" : ""} aria-pressed={p === selected}
              onClick={() => showTable(p)}><Orn id={p.ornament} />{p.nickname}{p === me && " (나)"}</button>)}
          </div>
          <div className="between">
            <h2>{selected === me ? "내" : selected.nickname + "의"} 일정</h2>
            {selected === me && !closed && <button className="textbtn" onClick={editPlan}><Icon name="edit" />일정 편집</button>}
          </div>
          {!selected.confirmed && <p className="hint">{selected === me ? "확정 전까지 나만 볼 수 있어요." : "아직 시간표를 확정하지 않았어요."}</p>}
          <div className="events">
            {selected.items.map(item => <div key={item.id} className="entry">
              <time>{item.time}</time>
              <div className={"fill " + styles.wrap}>
                <strong>{item.title}</strong>
                {[item.place, item.memo].filter(Boolean).map((v, i) => <p key={i} className="hint">{v}</p>)}
                <div className={"status " + item.status}>{statusLabel[item.status]}</div>
              </div>
              {item.status === "done"
                ? <button className="textbtn" onClick={() => open({ person: selected, item })}>기록 보기<Icon name="right" /></button>
                : selected === me && me.confirmed && !closed && <button className="little"
                  data-return-item={target?.id === item.id ? "" : undefined}
                  onClick={() => open({ person: me, item })}>기록 남기기</button>}
            </div>)}
            {selected === me && !me.items.length && <p className="empty">아직 등록한 일정이 없어요.</p>}
          </div>
        </> : <div className="next">
          {closed ? <>
            <h2>{records.length}개의 기록을 모았어요</h2>
            <p className="hint">트리의 장식을 눌러 그날의 이야기를 다시 보세요.</p>
          </> : !me.confirmed ? <>
            <h2>내 시간표를 완성해 주세요</h2>
            <button className="btn gap" onClick={editPlan}>내 시간표 작성하기</button>
          </> : next ? <>
            <div className="kicker">다음 내 일정</div>
            <div className="event"><time>{next.time}</time><span className={styles.wrap}>{next.title}</span></div>
            <button className="btn" onClick={() => open({ person: me, item: next })}><Icon name="edit" />기록 남기기</button>
          </> : <>
            <h2>{lit ? "모두 완주했어요!" : "내 일정을 모두 마쳤어요"}</h2>
            <button className="btn secondary gap" onClick={() => showTable(me)}>내 타임테이블 보기</button>
          </>}
        </div>}
        <p className={styles.sample}>샘플 · 이 브라우저에만 저장돼요.</p>
      </article>
      <InviteShare tree={tree} memberCount={people.length} open={panel === "invite" && !closed} onClose={close} />
      <dialog ref={sheet} className={"compose " + styles.sheet} aria-labelledby="room-sheet-title"
        onCancel={e => { e.preventDefault(); close(); }}>
        {activeSheet && <div className="dialogbody">
          <div className="dialoghead">
            <h2 id="room-sheet-title">{titles[activeSheet]}</h2>
            <button type="button" aria-label="닫기" onClick={close}><Icon name="close" /></button>
          </div>
        {panel === "people" ? <div className="people">
          {people.map(p => <button className={styles.friend} key={p.userId} onClick={() => showTable(p)}>
            <Orn id={p.ornament} /><b>{p.nickname}{p === me && " (나)"}</b>
            <small>{!p.confirmed ? "작성 중" : finished(p) ? "완주" : "진행 중"}</small><Icon name="right" />
          </button>)}
        </div> : panel === "star" ?
          <p>{lit ? "모두의 일정이 끝나 별이 켜졌어요!" : "모두 시간표를 확정하고 남은 일정이 없으면 별이 켜져요."}</p>
          : !current || !owner ? <p>이 일정을 찾지 못했어요.</p> : <>
            <div className="event"><time>{current.time}</time><span className={styles.wrap}>{current.title}</span></div>
            {panel === "detail" ? <>
              <div className="byline row"><Orn id={owner.ornament} /><b>{owner.nickname}</b></div>
              <p className={styles.note}>{current.treeNote || "글이 없는 샘플 기록이에요."}</p>
              {editable && <div className="between">
                <button className="textbtn" onClick={() => setPanel("write")}><Icon name="edit" />기록 수정</button>
                <button ref={removeButton} className="textbtn" onClick={() => {
                  detailOffset.current = sheet.current?.scrollTop ?? 0;
                  setPanel("remove");
                }}><Icon name="trash" />기록 삭제</button>
              </div>}
            </> : !editable ? <p>이제 이 기록은 읽기만 가능해요.</p> : panel === "remove" ? <>
              <p>장식이 내려가고 일정은 예정으로 돌아가요.</p>
              <button className="btn gap" onClick={() => save("planned")}>삭제하기</button>
              <button className={styles.cancel} onClick={() => setPanel("detail")}>취소</button>
            </> : <>
              <textarea className={styles.input} aria-label="오늘의 기록" placeholder="오늘은 어떻게 보냈나요?" maxLength={300}
                value={draft} onChange={e => setDraft(e.target.value)} />
              <button className="btn gap" disabled={!draft.trim()} onClick={() => save("done")}>
                {current.status === "done" ? "수정 저장" : "트리에 걸기"}
              </button>
              {current.status !== "done" && <button className={styles.cancel} onClick={() => save(current.status === "planned" ? "skipped" : "planned")}>
                {current.status === "planned" ? "이 일정 건너뛰기" : "예정으로 되돌리기"}
              </button>}
            </>}
            {warning && <ErrorBox message={warning} />}
          </>}
        </div>}
      </dialog>
    </main>
  );
}
