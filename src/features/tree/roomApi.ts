import type { Member, ScheduleStatus, Tree } from "@/shared/types";
import type { RoomData, RoomItem } from "./actions";
import { fromServerOrnament, type ServerOrnament } from "./ornaments";
import { createTreeReader, resourceId, type RecordDetail } from "./treeReader";

type Request = typeof import("@/shared/api").apiFetch;
type Participant = Omit<Member, "ornament" | "treeId"> & { ornament: ServerOrnament };
type TreeResponse = Omit<Tree, "day"> & {
  date: string;
  isOpen: boolean;
  starOn: boolean;
  me: Participant;
  members: Participant[];
};

export function createRoomApi(request: Request) {
  const reader = createTreeReader(request);
  const write = <T>(path: string, method: "POST" | "PATCH" | "DELETE", body?: object) =>
    request<T>(path, { method, body: body ? JSON.stringify(body) : undefined });

  return {
    async load(treeId: string, viewerId: string, signal?: AbortSignal): Promise<RoomData> {
      if (!viewerId) throw new Error("먼저 로그인해 주세요.");
      const [room, tables, records] = await Promise.all([
        request<TreeResponse>(`/trees/${resourceId(treeId)}`, { method: "GET", cache: "no-store", signal }),
        reader.timetables(treeId, viewerId, signal),
        reader.records(treeId, signal),
      ]);
      const { id, date, name, inviteCode, ownerId, endsAt, createdAt, members, me } = room;
      const day = date.slice(-2);
      if (id !== treeId || (day !== "24" && day !== "25") || me?.userId !== viewerId ||
          !members.some(m => m.userId === viewerId) || typeof room.isOpen !== "boolean") {
        throw new Error("트리와 참여 정보를 다시 확인해 주세요.");
      }
      const people = [me, ...members.filter(m => m.userId !== viewerId)].map(member => {
        const { userId, nickname, joinedAt } = member;
        const ornament = fromServerOrnament(member.ornament);
        if (ornament === null) throw new Error("친구의 장식을 확인할 수 없어요.");
        const table = tables.find(t => t.userId === userId);
        const items = (table?.items ?? []).map(item => {
          if (item.status !== "done") return item;
          const summary = records.find(r => r.id === item.recordId && r.itemId === item.id && r.userId === userId);
          if (!summary) throw new Error("기록이 변경됐어요. 다시 불러와 주세요.");
          return { ...item, ornamentSlot: summary.ornamentSlot };
        });
        return { treeId, userId, nickname, joinedAt, ornament, confirmed: !!table?.confirmedAt, items };
      });
      return {
        tree: { id, name, day, inviteCode, ownerId, endsAt, createdAt },
        people, closed: !room.isOpen, starOn: room.starOn,
      };
    },

    detail: reader.detail,

    async save(room: RoomData, userId: string, item: RoomItem, status: ScheduleStatus, text: string,
      photoPath?: string | null) {
      const me = room.people[0];
      if (room.closed || !me?.confirmed || me.userId !== userId || !me.items.includes(item)) {
        throw new Error("내가 확정한 열린 트리의 일정만 변경할 수 있어요.");
      }
      if (item.status === "done" && !item.recordId) throw new Error("기록을 다시 불러와 주세요.");
      if (status === "done") {
        const body = text.trim();
        if (body.length > 300 || (!body && !photoPath)) throw new Error("사진 또는 300자 이내의 글을 남겨 주세요.");
        const saved = await write<RecordDetail>(
          item.recordId ? `/records/${resourceId(item.recordId)}` : `/schedule-items/${resourceId(item.id)}/record`,
          item.recordId ? "PATCH" : "POST", { body: body || null, photoPath });
        return saved;
      }
      if (item.recordId) {
        if (status !== "planned") throw new Error("먼저 기록을 삭제해 주세요.");
        await write<void>(`/records/${resourceId(item.recordId)}`, "DELETE");
      } else {
        await write(`/trees/${resourceId(room.tree.id)}/schedule-items/${resourceId(item.id)}`, "PATCH", { status });
      }
    },
  };
}

export type RoomApi = ReturnType<typeof createRoomApi>;
