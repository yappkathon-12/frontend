"use client";

// R2 닉네임 입력 (/start?next=)

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { safeNext, startSession, useSession, validNickname } from "@/shared/session";
import { LIMITS } from "@/shared/types";
import { ErrorBox, Icon, Loading, Nav, PageTitle, Screen, errorMessage } from "./ui";

export default function Nickname({ next }: { next?: string }) {
  const router = useRouter();
  const session = useSession();
  const target = safeNext(next, "/new");
  const fromInvite = target.startsWith("/t/");
  const [nick, setNick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // 이미 닉네임이 있으면 다시 묻지 않는다
  useEffect(() => {
    if (session && !busy) router.replace(target);
  }, [session, busy, router, target]);

  const ok = validNickname(nick);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setError("");
    try {
      await startSession(nick);
      router.replace(target);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const head = (
    <>
      <Nav backHref={fromInvite ? target.replace(/\?.*$/, "") : "/"} backLabel="이전" />
      <PageTitle title="닉네임을 알려 주세요" intro="친구들에게 이 이름으로 보여요." />
    </>
  );

  if (session === undefined || (session && !busy)) {
    return (
      <Screen view="start" head={head}>
        <Loading />
      </Screen>
    );
  }

  return (
    <Screen view="start" head={head}>
      <form className="panelForm" onSubmit={submit} noValidate>
        <label className="field" htmlFor="nickname">
          닉네임
        </label>
        <input
          id="nickname"
          name="nickname"
          autoComplete="off"
          minLength={LIMITS.nickname.min}
          maxLength={LIMITS.nickname.max}
          required
          placeholder="2~10자"
          value={nick}
          onChange={(e) => setNick(e.target.value)}
          disabled={busy}
        />
        <p className="hint inline">
          <Icon name="lock" />이 브라우저에서만 이어서 볼 수 있어요.
        </p>
        {error && <ErrorBox message={error} />}
        <button className="btn" type="submit" disabled={!ok || busy}>
          {busy ? "시작하는 중…" : "시작하기"}
        </button>
      </form>
    </Screen>
  );
}
