"use client";

// R4 초대 랜딩 (/t/[code]): 미리보기 · 참여 · 재참여 · 만석 · 종료 · 잘못된 링크

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/shared/api";
import { useSession } from "@/shared/session";
import type { InvitePreview } from "@/shared/types";
import { getInvitePreview, joinTree } from "./actions";
import { ErrorBox, Icon, Loading, Nav, Screen, dayLabel, errorMessage } from "./ui";

export default function Invite({ code, autoJoin }: { code: string; autoJoin: boolean }) {
  const router = useRouter();
  const session = useSession();
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loadError, setLoadError] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState("");
  const autoTried = useRef(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      setPreview(await getInvitePreview(code));
    } catch (e) {
      setLoadError(errorMessage(e));
    }
  }, [code]);

  // 세션이 확인된 뒤에 미리보기를 읽는다 (이미 멤버인지 판정하려고)
  useEffect(() => {
    if (session !== undefined) load();
  }, [session, load]);

  // 이미 멤버면 닉네임을 다시 묻지 않고 트리 홈으로
  useEffect(() => {
    if (preview?.status === "member") router.replace(`/trees/${preview.treeId}`);
  }, [preview, router]);

  const join = useCallback(async () => {
    if (joining) return;
    if (!session) {
      // 닉네임 입력 후 이 링크로 돌아와 바로 참여
      router.push(`/start?next=${encodeURIComponent(`/t/${code}?join=1`)}`);
      return;
    }
    setJoining(true);
    setJoinError("");
    try {
      const { tree, alreadyMember } = await joinTree(code);
      router.replace(alreadyMember ? `/trees/${tree.id}` : `/trees/${tree.id}/ornament`);
    } catch (e) {
      if (e instanceof ApiError && (e.code === "FULL" || e.code === "CLOSED")) {
        await load(); // 그 사이 만석·종료가 됐으면 최신 상태로 다시 보여준다
      } else {
        setJoinError(errorMessage(e));
      }
      setJoining(false);
    }
  }, [joining, session, router, code, load]);

  // 닉네임 입력 후 돌아온 경우 자동 참여
  useEffect(() => {
    if (autoJoin && session && preview?.status === "open" && !autoTried.current) {
      autoTried.current = true;
      join();
    }
  }, [autoJoin, session, preview, join]);

  const head = <Nav backHref="/" backLabel="처음으로" />;

  if (loadError) {
    return (
      <Screen view="invite" head={head} art>
        <ErrorBox message={loadError} onRetry={load} />
      </Screen>
    );
  }

  if (!preview || preview.status === "member" || (joining && autoJoin)) {
    return (
      <Screen view="invite" head={head} art>
        <Loading label={joining ? "트리에 참여하는 중이에요" : "초대장을 여는 중이에요"} />
      </Screen>
    );
  }

  if (preview.status === "invalid") {
    return (
      <Screen view="invite" head={head} art>
        <div className="join">
          <div className="envelope">
            <Icon name="tree" />
          </div>
          <h1>초대 링크를 확인해 주세요</h1>
          <p className="intro">이 링크로는 트리를 찾을 수 없어요.</p>
        </div>
      </Screen>
    );
  }

  return (
    <Screen view="invite" head={head} art>
      <div className="join">
        <div className="envelope">
          <Icon name="tree" />
        </div>
        <p className="kicker">크리스마스 트리에 초대받았어요</p>
        <h1>{preview.name}</h1>
        <p className="intro">
          {dayLabel(preview.day)} &nbsp;·&nbsp; {preview.memberCount}명 참여 중
        </p>
        {preview.status === "full" && <p className="notice">인원이 가득 찼어요</p>}
        {preview.status === "closed" && <p className="notice">종료된 트리예요</p>}
        {preview.status === "open" && (
          <>
            <button type="button" className="btn" onClick={join} disabled={joining}>
              {joining ? "참여하는 중…" : "참여하기"}
            </button>
            {!session && <p className="hint">닉네임만 입력하면 바로 참여해요.</p>}
          </>
        )}
        {joinError && <ErrorBox message={joinError} onRetry={join} />}
      </div>
    </Screen>
  );
}
