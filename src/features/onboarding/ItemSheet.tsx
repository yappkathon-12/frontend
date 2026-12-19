"use client";

// 일정 추가·수정 시트. 시안의 itemForm을 옮겼다.

import { useEffect, useState } from "react";
import { LIMITS, type ScheduleItem } from "@/shared/types";
import type { ItemInput } from "./actions";
import { Sheet, errorMessage } from "./ui";

const pad = (n: number) => String(n).padStart(2, "0");

/** 새 일정의 기본 시각: 14:00부터 비어 있는 정시 */
function firstFreeHour(items: ScheduleItem[]) {
  for (let j = 0; j < 24; j++) {
    const t = `${pad((14 + j) % 24)}:00`;
    if (!items.some((x) => x.time === t)) return t;
  }
  return "14:00";
}

export default function ItemSheet({
  open,
  item,
  items,
  canDelete,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  item: ScheduleItem | null;
  items: ScheduleItem[];
  canDelete: boolean;
  onSave: (input: ItemInput) => Promise<void>;
  onDelete: () => Promise<void>;
  onClose: () => void;
}) {
  const [hh, setHh] = useState("14");
  const [mm, setMm] = useState("00");
  const [title, setTitle] = useState("");
  const [place, setPlace] = useState("");
  const [memo, setMemo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);

  // 시트를 열 때마다 대상 일정으로 채운다
  useEffect(() => {
    if (!open) return;
    const t = item ? item.time : firstFreeHour(items);
    setHh(t.slice(0, 2));
    setMm(t.slice(3));
    setTitle(item?.title ?? "");
    setPlace(item?.place ?? "");
    setMemo(item?.memo ?? "");
    setError("");
    setAsking(false);
    setBusy(false);
    // items는 열 때의 값만 쓴다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item]);

  const time = `${hh}:${mm}`;
  const duplicate = items.some((a) => a.id !== item?.id && a.time === time);
  const ok = !duplicate && title.trim().length >= LIMITS.itemTitle.min;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setError("");
    try {
      await onSave({ time, title, place, memo });
    } catch (err) {
      setError(errorMessage(err)); // 입력은 그대로 둔다
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onDelete();
    } catch (err) {
      setError(errorMessage(err));
      setAsking(false);
      setBusy(false);
    }
  }

  if (asking && item) {
    return (
      <Sheet open={open} title="일정을 지울까요?" onClose={onClose} className="ask">
        {/* TODO(B와 확인): 기록이 달린 일정이면 "기록과 장식도 사라져요" 안내 */}
        <p>{item.title} 일정을 삭제해요.</p>
        <div className="row">
          <button type="button" className="btn secondary" onClick={() => setAsking(false)} disabled={busy}>
            취소
          </button>
          <button type="button" className="btn" onClick={confirmDelete} disabled={busy}>
            {busy ? "지우는 중…" : "삭제하기"}
          </button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} title={item ? "일정 수정" : "일정 추가"} onClose={onClose} className="item">
      <form id="itemForm" onSubmit={submit} noValidate>
        <label className="field" htmlFor="hh">
          시작 시간 <small>10분 단위</small>
        </label>
        <div className="row">
          <select aria-label="시" id="hh" value={hh} onChange={(e) => setHh(e.target.value)} disabled={busy}>
            {Array.from({ length: 24 }, (_, j) => (
              <option key={j}>{pad(j)}</option>
            ))}
          </select>
          시
          <select aria-label="분" id="mm" value={mm} onChange={(e) => setMm(e.target.value)} disabled={busy}>
            {Array.from({ length: 6 }, (_, j) => (
              <option key={j}>{pad(j * 10)}</option>
            ))}
          </select>
          분
        </div>
        <p id="timeError" role="alert">
          {duplicate ? "같은 시간에 일정이 있어요. 다른 시간을 골라 주세요." : ""}
        </p>
        <label className="field" htmlFor="itTitle">
          할 일
        </label>
        <input
          id="itTitle"
          maxLength={LIMITS.itemTitle.max}
          required
          placeholder="일정 제목 1~20자"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={busy}
        />
        <label className="field" htmlFor="place">
          장소 <small>선택</small>
        </label>
        <input id="place" placeholder="어디에서 하나요?" value={place} onChange={(e) => setPlace(e.target.value)} disabled={busy} />
        <label className="field" htmlFor="memo">
          메모 <small>선택 · 50자 이내</small>
        </label>
        <input
          id="memo"
          maxLength={LIMITS.itemMemo.max}
          placeholder="기억할 내용"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          disabled={busy}
        />
        {error && (
          <p role="alert" style={{ color: "var(--red)", fontSize: 14, marginTop: 12 }}>
            {error}
          </p>
        )}
        <button className="btn gap" type="submit" disabled={!ok || busy}>
          {busy ? "저장하는 중…" : "저장하기"}
        </button>
        {item && (
          <button type="button" className="skip danger full" disabled={!canDelete || busy} onClick={() => setAsking(true)}>
            일정 삭제
          </button>
        )}
        {item && !canDelete && <p className="hint center">확정한 시간표에는 한 개 이상의 일정이 필요해요.</p>}
      </form>
    </Sheet>
  );
}
