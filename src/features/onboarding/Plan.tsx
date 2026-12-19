"use client";

// R6 내 타임테이블 (/trees/[id]/plan): 일정 추가·수정·삭제·확정

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/shared/api";
import { MAX_ITEMS, type Member, type ScheduleItem, type Timetable, type Tree } from "@/shared/types";
import { addItem, confirmTimetable, deleteItem, getMyPlan, updateItem, type ItemInput } from "./actions";
import InviteShare from "./InviteShare";
import ItemSheet from "./ItemSheet";
import { ErrorBox, Icon, Loading, Nav, PageTitle, Screen, TreeSub, errorMessage, useToast } from "./ui";
import { useRequireSession } from "./useRequireSession";
import styles from "./onboarding.module.css";

type Data = { tree: Tree; me: Member; memberCount: number; timetable: Timetable; closed: boolean };
/** 시트 상태: 닫힘 | 새 일정 | 기존 일정 수정 */
type Editing = null | { item: ScheduleItem | null };

export default function Plan({ treeId }: { treeId: string }) {
  const router = useRouter();
  const session = useRequireSession();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<{ message: string; fatal: boolean } | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [confirming, setConfirming] = useState(false);
  const [inviting, setInviting] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getMyPlan(treeId));
    } catch (e) {
      const fatal = e instanceof ApiError && (e.code === "NOT_MEMBER" || e.code === "NOT_FOUND");
      setError({ message: errorMessage(e), fatal });
    }
  }, [treeId]);

  useEffect(() => {
    if (session) load();
  }, [session, load]);

  const setTimetable = (timetable: Timetable) => setData((d) => (d ? { ...d, timetable } : d));

  // 시트에서 쓰는 저장·삭제. 실패하면 오류를 던져 시트가 입력을 유지한 채 보여준다.
  async function save(input: ItemInput) {
    const target = editing?.item;
    const tt = target ? await updateItem(treeId, target.id, input) : await addItem(treeId, input);
    setTimetable(tt);
    setEditing(null);
    toast.show(target ? "일정을 고쳤어요." : "일정을 추가했어요.");
  }

  async function remove() {
    const target = editing?.item;
    if (!target) return;
    setTimetable(await deleteItem(treeId, target.id));
    setEditing(null);
    toast.show("일정을 지웠어요.");
  }

  async function confirm() {
    if (!data || confirming) return;
    if (data.timetable.confirmedAt) {
      router.push(`/trees/${treeId}`);
      return;
    }
    setConfirming(true);
    try {
      await confirmTimetable(treeId);
      // 인계: 확정 성공 → 트리 홈. 트리 홈(B)이 최신 일정을 다시 읽는다.
      router.push(`/trees/${treeId}`);
    } catch (e) {
      toast.show(errorMessage(e));
      setConfirming(false);
    }
  }

  const head = (
    <>
      <Nav
        backHref={`/trees/${treeId}`}
        backLabel="트리 홈"
        right={
          data && !data.closed ? (
            <button type="button" className="invite" onClick={() => setInviting(true)}>
              <Icon name="invite" />
              친구 초대
            </button>
          ) : undefined
        }
      />
      <PageTitle title="내 타임테이블" />
      {data && <TreeSub day={data.tree.day} memberCount={data.memberCount} />}
    </>
  );

  if (error) {
    return (
      <Screen view="plan" head={head}>
        <ErrorBox message={error.message} onRetry={error.fatal ? undefined : load} />
        {error.fatal && (
          <Link href="/" className={`btn gap ${styles.linkButton}`}>
            처음으로
          </Link>
        )}
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen view="plan" head={head}>
        <Loading />
      </Screen>
    );
  }

  const { timetable, closed } = data;
  const items = timetable.items;
  const confirmed = !!timetable.confirmedAt;
  const atLimit = items.length >= MAX_ITEMS;

  return (
    <Screen view="plan" head={head}>
      <div className="planBody">
        <div className="between">
          <span className="inline muted">
            <Icon name={confirmed ? "users" : "lock"} />
            {closed ? "종료된 트리예요. 더는 바꿀 수 없어요." : confirmed ? "친구들에게 공개 중" : "확정 전까지 나만 볼 수 있어요"}
          </span>
          <small>
            {items.length} / {MAX_ITEMS}
          </small>
        </div>

        {items.length ? (
          items.map((a) => (
            <button
              key={a.id}
              type="button"
              className="entry planItem full"
              onClick={() => setEditing({ item: a })}
              disabled={closed}
              aria-label={`${a.time} ${a.title} 수정`}
            >
              <time>{a.time}</time>
              <span className="fill">
                <strong>{a.title}</strong>
                {a.place && <p className="muted">{a.place}</p>}
                {a.memo && <p className="muted">{a.memo}</p>}
              </span>
              {!closed && <Icon name="edit" />}
            </button>
          ))
        ) : (
          <div className="examples" aria-label="입력 예시">
            <small>입력 예시</small>
            <p>14:00　성수 카페</p>
            <p>16:00　마켓 구경</p>
            <p>19:00　저녁</p>
            <p>21:00　트리 점등 보기</p>
          </div>
        )}

        {!closed && (
          <button type="button" className="btn secondary gap" disabled={atLimit} onClick={() => setEditing({ item: null })}>
            <Icon name="plus" />
            {atLimit ? "일정은 10개까지 가능해요" : "일정 추가"}
          </button>
        )}

        {confirmed && !closed && (
          // 미결정 정책: 확정 뒤 추가 허용 여부. 지금은 기획서 본문대로 허용해 둔다.
          <p className="decision">기획 미정 · 확정 뒤 추가는 지금 허용해 둔 상태예요</p>
        )}

        <button type="button" className="btn gap" disabled={(!items.length && !confirmed) || confirming} onClick={confirm}>
          {confirmed || closed ? "트리 홈으로" : confirming ? "확정하는 중…" : "타임테이블 확정"}
        </button>
        {!confirmed && !closed && items.length > 0 && <p className="hint center">확정하면 친구들도 이 시간표를 볼 수 있어요.</p>}
      </div>

      <ItemSheet
        open={!!editing}
        item={editing?.item ?? null}
        items={items}
        canDelete={!(confirmed && items.length <= 1)}
        onSave={save}
        onDelete={remove}
        onClose={() => setEditing(null)}
      />
      <InviteShare open={inviting} tree={data.tree} memberCount={data.memberCount} onClose={() => setInviting(false)} />
      {toast.node}
    </Screen>
  );
}
