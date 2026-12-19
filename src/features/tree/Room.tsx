"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { now } from "@/shared/sampleStore";
import { apiFetch, USE_SAMPLE } from "@/shared/api";
import { getSession } from "@/shared/session";
import type { ScheduleStatus } from "@/shared/types";
import { useRequireSession } from "@/features/onboarding/useRequireSession";
import { Icon, Nav, Loading, ErrorBox, Orn, dayLabel, errorMessage } from "@/features/onboarding/ui";
import InviteShare from "@/features/onboarding/InviteShare";
import { loadRoom, updateRecord, type RoomData } from "./actions";
import { createRoomApi, type RoomApi } from "./roomApi";
import type { RecordDetail } from "./treeReader";
import RoomTree, { type Entry, type Person } from "./RoomTree";
import styles from "./room.module.css";

const statusLabel = { planned: "예정", done: "완료", skipped: "건너뜀" };
const finished = (p: Person) => p.confirmed && p.items.length > 0 && p.items.every(i => i.status !== "planned");
const titles = { people: "함께 꾸미는 친구들", star: "완주의 별", detail: "기록 보기", write: "오늘의 기록", remove: "기록을 삭제할까요?" };
type Panel = keyof typeof titles | "invite" | null;

// Temporary boundary for the legacy client, which otherwise puts userId in
// Authorization. Remove the wrapper once shared/api owns JWT injection.
const live = createRoomApi(async (path, init) => {
  const session = getSession();
  const token = session && "accessToken" in session && session.accessToken;
  if (USE_SAMPLE || typeof token !== "string" || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) {
    throw new Error("로그인 세션이 필요해요. 내 트리에서 다시 시작해 주세요.");
  }
  if (!process.env.NEXT_PUBLIC_API_URL) throw new Error("서버 주소가 설정되지 않았어요.");
  return apiFetch(path, { ...init, headers: { ...init?.headers, Authorization: "Bearer " + token } });
});

export default function Room({ treeId }: { treeId: string }) {
  const session = useRequireSession();
  return <RoomView key={treeId + ":" + session?.userId} treeId={treeId} userId={session?.userId}
    api={USE_SAMPLE ? undefined : live} />;
}

export function RoomView({ treeId, userId, api }: { treeId: string; userId?: string; api?: RoomApi }) {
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
  const [detail, setDetail] = useState<RecordDetail>();
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const reading = useRef<AbortController | null>(null);
  const details = useRef<AbortController | null>(null);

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
  const refresh = useCallback(async () => {
    if (!userId || writing.current) return;
    reading.current?.abort();
    const controller = new AbortController();
    reading.current = controller;
    try {
      const updated = api ? await api.load(treeId, userId, controller.signal) : loadRoom(treeId);
      if (controller.signal.aborted) return;
      setData(updated);
      setError("");
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(errorMessage(e));
      setData(undefined);
      setPanel(null);
    }
  }, [treeId, userId, api]);
  useEffect(() => {
    setPanel(null);
    setDraft("");
    if (!userId) return;
    refresh();
    if (!api) window.addEventListener("storage", refresh);
    const onReturn = () => { if (!api || !sheet.current?.open) void refresh(); };
    window.addEventListener("pageshow", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      reading.current?.abort();
      details.current?.abort();
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", onReturn);
      window.removeEventListener("focus", onReturn);
    };
  }, [refresh, userId, api]);

  const endsAt = data?.tree.endsAt;
  useEffect(() => {
    if (!endsAt || data?.closed) return;
    const remaining = Date.parse(endsAt) - (api ? Date.now() : now());
    if (remaining > 2147483647 || (api && remaining < -60000)) return;
    const timer = window.setTimeout(refresh, Math.max(0, remaining) + 50);
    return () => window.clearTimeout(timer);
  }, [endsAt, data?.closed, refresh, api]);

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
  const lit = data.starOn ?? people.every(finished);
  const next = me.items.find(i => i.status === "planned");
  const owner = people.find(p => p.userId === target?.owner);
  const current = owner?.items.find(item => item.id === target?.id);
  const editable = !closed && owner === me && me.confirmed;
  const editPlan = () => router.push("/trees/" + encodeURIComponent(treeId) + "/plan");
  const close = () => {
    if (writing.current) return;
    details.current?.abort();
    dismiss();
  };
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
  async function open({ person, item }: Entry) {
    details.current?.abort();
    setDetail(undefined);
    setTarget({ owner: person.userId, id: item.id });
    setDraft(item.treeNote ?? "");
    setWarning("");
    setPanel(item.status === "done" ? "detail" : "write");
    if (api && item.status === "done" && item.recordId) {
      const controller = new AbortController();
      details.current = controller;
      try {
        const record = await api.detail({ id: item.recordId, itemId: item.id, userId: person.userId }, controller.signal);
        if (controller.signal.aborted) return;
        setDetail(record);
        setDraft(record.body ?? "");
      } catch (e) {
        if (!controller.signal.aborted) setWarning(errorMessage(e));
      }
    }
  }
  async function save(status: ScheduleStatus) {
    if (!data || !editable || !current || writing.current || sheet.current?.dataset.closing) return;
    writing.current = true;
    setSaving(true);
    setWarning("");
    reading.current?.abort();
    const release = () => { writing.current = false; setSaving(false); };
    let committed = false;
    try {
      let updated: RoomData;
      if (api) {
        await api.save(data, me.userId, current, status, draft, detail?.photoPath ?? undefined);
        committed = true;
        updated = await api.load(treeId, me.userId);
      } else {
        updated = updateRecord(treeId, me.userId, current.id, status, draft);
      }
      const added = status === "done" && current.status !== "done";
      const won = !lit && (updated.starOn ?? updated.people.every(finished));
      // A successful save should not turn the exiting compose form into an edit form.
      dismiss(() => {
        release();
        focusAfterSave.current = won ? "star" : added ? "record" : status === "done" ? null : "schedule";
        setData(updated);
        setFresh(added ? current.id : undefined);
        setIgnite(won);
        if (added || won) setTable(false);
      });
    } catch (e) {
      release();
      if (committed) {
        setPanel(null);
        setData(undefined);
        setError("변경사항은 저장됐어요. 트리를 다시 불러와 주세요.");
      } else setWarning(errorMessage(e));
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
        {!api && <p className={styles.sample}>샘플 · 이 브라우저에만 저장돼요.</p>}
      </article>
      <InviteShare tree={tree} memberCount={people.length} open={panel === "invite" && !closed} onClose={close} />
      <dialog ref={sheet} className={"compose " + styles.sheet} aria-labelledby="room-sheet-title"
        onCancel={e => { e.preventDefault(); close(); }}>
        {activeSheet && <div className="dialogbody">
          <div className="dialoghead">
            <h2 id="room-sheet-title">{titles[activeSheet]}</h2>
            <button type="button" aria-label="닫기" disabled={saving} onClick={close}><Icon name="close" /></button>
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
            {api && current.status === "done" && detail?.id !== current.recordId ? (
              warning ? <ErrorBox message={warning} onRetry={() => open({ person: owner, item: current })} /> : <Loading />
            ) : panel === "detail" ? <>
              <div className="byline row"><Orn id={owner.ornament} /><b>{owner.nickname}</b></div>
              {detail?.photoUrl && <img src={detail.photoUrl} alt="기록 사진" className={styles.photo} />}
              {(!api || detail?.body) && <p className={styles.note}>{api ? detail?.body : current.treeNote || "글이 없는 샘플 기록이에요."}</p>}
              {editable && <div className="between">
                <button className="textbtn" onClick={() => setPanel("write")}><Icon name="edit" />기록 수정</button>
                <button ref={removeButton} className="textbtn" onClick={() => {
                  detailOffset.current = sheet.current?.scrollTop ?? 0;
                  setPanel("remove");
                }}><Icon name="trash" />기록 삭제</button>
              </div>}
            </> : !editable ? <p>이제 이 기록은 읽기만 가능해요.</p> : panel === "remove" ? <>
              <p>장식이 내려가고 일정은 예정으로 돌아가요.</p>
              <button className="btn gap" disabled={saving} onClick={() => save("planned")}>삭제하기</button>
              <button className={styles.cancel} disabled={saving} onClick={() => { setWarning(""); setPanel("detail"); }}>취소</button>
            </> : <>
              <textarea className={styles.input} aria-label="오늘의 기록" placeholder="오늘은 어떻게 보냈나요?" maxLength={300}
                value={draft} disabled={saving} onChange={e => setDraft(e.target.value)} />
              <button className="btn gap" disabled={saving || (!draft.trim() && !detail?.photoPath)} onClick={() => save("done")}>
                {saving ? "저장 중…" : current.status === "done" ? "수정 저장" : "트리에 걸기"}
              </button>
              {current.status !== "done" && <button className={styles.cancel} disabled={saving} onClick={() => save(current.status === "planned" ? "skipped" : "planned")}>
                {current.status === "planned" ? "이 일정 건너뛰기" : "예정으로 되돌리기"}
              </button>}
            </>}
            {warning && panel !== "detail" && <ErrorBox message={warning} />}
          </>}
        </div>}
      </dialog>
    </main>
  );
}
