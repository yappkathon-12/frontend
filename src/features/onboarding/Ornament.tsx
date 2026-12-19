"use client";

// R5 내 오너먼트 (/trees/[id]/ornament): 자동 배정 결과 확인 · 다른 장식 고르기

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/shared/api";
import type { Member, OrnamentId, Tree } from "@/shared/types";
import { changeOrnament, getMyOrnament } from "./actions";
import { ORNAMENTS } from "@/features/tree/ornaments";
import InviteShare from "./InviteShare";
import { ErrorBox, Icon, Loading, Nav, ORNAMENT_NAMES, Orn, PageTitle, Screen, Sheet, errorMessage, useToast } from "./ui";
import { useRequireSession } from "./useRequireSession";
import styles from "./onboarding.module.css";

/** 받침에 따라 "로"/"으로" (ㄹ 받침은 "로") */
function withRo(word: string) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  const jong = c >= 0 && c < 11172 ? c % 28 : 0;
  return word + (jong === 0 || jong === 8 ? "로" : "으로");
}

type Data = { tree: Tree; me: Member; taken: OrnamentId[]; closed: boolean };

export default function Ornament({ treeId }: { treeId: string }) {
  const session = useRequireSession();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<{ message: string; fatal: boolean } | null>(null);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState<OrnamentId | null>(null);
  const [inviting, setInviting] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getMyOrnament(treeId));
    } catch (e) {
      const fatal = e instanceof ApiError && (e.code === "NOT_MEMBER" || e.code === "NOT_FOUND");
      setError({ message: errorMessage(e), fatal });
    }
  }, [treeId]);

  useEffect(() => {
    if (session) load();
  }, [session, load]);

  async function choose(id: OrnamentId) {
    if (!data || saving !== null || id === data.me.ornament) return;
    setSaving(id);
    try {
      const me = await changeOrnament(treeId, id);
      setData({ ...data, me });
      setPicking(false);
      toast.show(`${withRo(ORNAMENT_NAMES[id])} 바꿨어요.`);
    } catch (e) {
      toast.show(errorMessage(e));
      if (e instanceof ApiError && e.code === "TAKEN") await load(); // 점유 목록 새로 읽기
    } finally {
      setSaving(null);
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
      <PageTitle title="내 오너먼트" intro="같은 트리에서 나만 쓰는 장식이에요." />
    </>
  );

  if (error) {
    return (
      <Screen view="ornament" head={head}>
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
      <Screen view="ornament" head={head}>
        <Loading />
      </Screen>
    );
  }

  const { me, taken, closed, tree } = data;

  return (
    <Screen view="ornament" head={head}>
      <section className="ornPick">
        <div className="bigorn">
          <Orn id={me.ornament} />
        </div>
        <h2>{ORNAMENT_NAMES[me.ornament]}</h2>
        <p className="muted">기록을 남길 때마다 이 장식이 트리에 하나씩 걸려요.</p>
        {!closed && (
          <button type="button" className="textbtn" onClick={() => setPicking(true)}>
            다른 장식 고르기
          </button>
        )}
        <Link href={`/trees/${treeId}/plan`} className={`btn ${styles.linkButton}`}>
          타임테이블 작성하기
        </Link>
      </section>

      <Sheet open={picking} title="장식 고르기" onClose={() => setPicking(false)} className="pick">
        <p className="muted">친구가 먼저 고른 조합은 선택할 수 없어요.</p>
        <div className="choices">
          {ORNAMENTS.map(({ id: k }) => {
            const used = taken.includes(k);
            const mine = me.ornament === k;
            return (
              <button
                key={k}
                type="button"
                className={mine ? "chosen" : ""}
                disabled={used || saving !== null}
                aria-pressed={mine}
                onClick={() => choose(k)}
              >
                <Orn id={k} />
                <span>{ORNAMENT_NAMES[k]}</span>
                <small>{used ? "사용 중" : mine ? "내 장식" : saving === k ? "바꾸는 중…" : "선택 가능"}</small>
              </button>
            );
          })}
        </div>
      </Sheet>

      <InviteShare open={inviting} tree={tree} memberCount={taken.length + 1} onClose={() => setInviting(false)} />
      {toast.node}
    </Screen>
  );
}
