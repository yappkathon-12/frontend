"use client";

// R3 트리 만들기 (/new)

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LIMITS, type Tree, type TreeDay } from "@/shared/types";
import { createTree } from "./actions";
import InviteShare from "./InviteShare";
import { ErrorBox, Loading, Nav, PageTitle, Screen, dayLabel, errorMessage } from "./ui";
import { useRequireSession } from "./useRequireSession";

export default function CreateTree() {
  const router = useRouter();
  const session = useRequireSession();
  const [name, setName] = useState("");
  const [day, setDay] = useState<TreeDay | "">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Tree | null>(null);

  const ok = name.trim().length >= LIMITS.treeName.min && day !== "" && !created;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ok || busy || !day) return;
    setBusy(true);
    setError("");
    try {
      const { tree } = await createTree(name, day);
      setCreated(tree); // 성공하면 폼을 잠그고 초대 시트를 연다 (중복 생성 방지)
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const head = (
    <>
      <Nav backHref="/" backLabel="내 트리" />
      <PageTitle title="트리 만들기" />
    </>
  );

  if (!session) {
    return (
      <Screen view="new" head={head}>
        <Loading />
      </Screen>
    );
  }

  return (
    <Screen view="new" head={head}>
      <form className="panelForm" onSubmit={submit} noValidate>
        <label className="field" htmlFor="treeName">
          트리 이름
        </label>
        <input
          id="treeName"
          name="treeName"
          placeholder="예) 우리끼리 크리스마스"
          required
          maxLength={LIMITS.treeName.max}
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={busy || !!created}
        />
        <div className="count">
          {name.length} / {LIMITS.treeName.max}
        </div>
        <fieldset disabled={busy || !!created}>
          <legend>함께할 날짜</legend>
          <div className="dates">
            {(["24", "25"] as const).map((d) => (
              <label key={d}>
                <input type="radio" required name="date" value={d} checked={day === d} onChange={() => setDay(d)} />
                <span>{dayLabel(d)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="hint">만든 뒤에는 이름과 날짜를 바꿀 수 없어요.</p>
        {error && <ErrorBox message={error} />}
        <button className="btn" type="submit" disabled={!ok || busy}>
          {busy ? "만드는 중…" : "트리 만들기"}
        </button>
      </form>

      <InviteShare
        open={!!created}
        created
        tree={created}
        memberCount={1}
        onClose={() => created && router.push(`/trees/${created.id}/ornament`)}
      />
    </Screen>
  );
}
