import { USE_SAMPLE } from "@/shared/api";
import { getSession } from "@/shared/session";
import { isClosed, readDb, writeDb } from "@/shared/sampleStore";
import type { ScheduleItem, ScheduleStatus } from "@/shared/types";

// The note belongs to the local sample item. Removing that item also removes its note.
export type RoomItem = ScheduleItem & {
  treeNote?: string;
  recordId?: string | null;
  ornamentSlot?: number;
};

function context(treeId: string) {
  if (!USE_SAMPLE) throw new Error("트리 홈의 서버 연결을 준비하고 있어요.");
  const session = getSession();
  if (!session) throw new Error("닉네임을 다시 확인해 주세요.");
  const db = readDb();
  const tree = db.trees.find(t => t.id === treeId);
  if (!tree) throw new Error("이 브라우저에서 트리를 찾지 못했어요. 내 트리에서 다시 선택해 주세요.");
  const members = db.members.filter(m => m.treeId === treeId);
  const me = members.find(m => m.userId === session.userId);
  if (!me) throw new Error("먼저 초대 링크로 이 트리에 참여해 주세요.");
  const plans = db.timetables.filter(t => t.treeId === treeId);
  return { db, tree, members, me, plans, closed: isClosed(tree) };
}

export function loadRoom(treeId: string) {
  const { tree, me, members, plans, closed } = context(treeId);
  const people = [me, ...members.filter(m => m !== me)].map(member => {
    const plan = plans.find(p => p.userId === member.userId);
    const confirmed = !!plan?.confirmedAt;
    const items: RoomItem[] = plan && (confirmed || member === me) ? plan.items : [];
    return { ...member, confirmed, items };
  });
  return { tree, people, closed };
}

export type RoomData = ReturnType<typeof loadRoom> & { starOn?: boolean };

export function updateRecord(treeId: string, userId: string, itemId: string, status: ScheduleStatus, text: string) {
  const { db, me, plans, closed } = context(treeId);
  if (closed) throw new Error("종료된 트리예요. 기록은 읽기만 가능해요.");
  if (me.userId !== userId) throw new Error("내 기록만 변경할 수 있어요.");
  const plan = plans.find(p => p.userId === me.userId && p.confirmedAt);
  const item: RoomItem | undefined = plan?.items.find(i => i.id === itemId);
  if (!item) throw new Error("확정한 일정을 다시 확인해 주세요.");
  if (status === "done") {
    const note = text.trim();
    if (!note || note.length > 300) throw new Error("기록은 1~300자로 남겨 주세요.");
    item.treeNote = note;
  } else {
    if (status === "skipped" && item.status === "done") throw new Error("먼저 기록을 삭제해 주세요.");
    delete item.treeNote;
  }
  item.status = status;
  writeDb(db);
  const result = loadRoom(treeId);
  const saved = result.people[0].items.find(i => i.id === itemId);
  if (saved?.status !== status || saved.treeNote !== item.treeNote) {
    throw new Error("저장하지 못했어요. 브라우저의 저장 공간을 확인해 주세요.");
  }
  return result;
}
