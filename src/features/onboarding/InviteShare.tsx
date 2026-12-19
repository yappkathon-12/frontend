"use client";

// 초대 링크 복사·시스템 공유 시트. 트리 생성 직후(R3)에 열린다.

import { useState } from "react";
import type { Tree } from "@/shared/types";
import { Icon, Sheet, dayLabel } from "./ui";

export default function InviteShare({
  open,
  tree,
  memberCount,
  created,
  onClose,
}: {
  open: boolean;
  tree: Tree | null;
  memberCount: number;
  created?: boolean;
  onClose: () => void;
}) {
  const [hint, setHint] = useState("");
  const link = tree && typeof window !== "undefined" ? `${window.location.origin}/t/${tree.inviteCode}` : "";
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setHint("링크를 복사했어요.");
    } catch {
      const box = document.getElementById("codebox") as HTMLInputElement | null;
      box?.focus();
      box?.select();
      setHint("선택한 주소를 복사해 주세요.");
    }
  }

  async function share() {
    if (!tree) return;
    try {
      await navigator.share({ title: `${tree.name} · Merry Us`, text: "크리스마스 트리를 같이 꾸며요!", url: link });
    } catch {
      // 공유를 취소하면 그대로 둔다
    }
  }

  return (
    <Sheet open={open && !!tree} title={created ? "트리를 만들었어요" : "친구 초대"} onClose={onClose} className="invitePanel">
      {tree && (
        <>
          <div className="sharePreview">
            <div className="thumb" />
            <div className="col">
              <b>{tree.name}</b>
              <small>
                {dayLabel(tree.day)} · {memberCount}명 참여 중
              </small>
            </div>
          </div>
          <label className="field" htmlFor="codebox">
            초대 링크
          </label>
          <input readOnly id="codebox" value={link} onFocus={(e) => e.currentTarget.select()} />
          <p className="hint" role="status">
            {hint || "링크를 받은 친구는 닉네임만 입력하면 바로 참여해요. (최대 8명)"}
          </p>
          <div className="shareActions">
            <button type="button" className="btn secondary" onClick={copy}>
              <Icon name="link" />
              링크 복사
            </button>
            {canShare && (
              <button type="button" className="btn secondary" onClick={share}>
                <Icon name="share" />
                공유하기
              </button>
            )}
          </div>
          {created && (
            <button type="button" className="btn gap" onClick={onClose}>
              내 오너먼트 보러 가기
            </button>
          )}
        </>
      )}
    </Sheet>
  );
}
