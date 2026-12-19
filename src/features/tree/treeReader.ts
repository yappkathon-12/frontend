import type { ScheduleItem, Timetable } from "@/shared/types";

// Read-only B contract. Pass the shared authenticated apiFetch once the session
// supplies a real access token. This module never reads or creates credentials.
type Request = typeof import("@/shared/api").apiFetch;
type ScheduleResponse = Omit<ScheduleItem, "time" | "place" | "memo"> & {
  userId: string;
  startTime: string;
  startAt: string;
  place: string | null;
  memo: string | null;
  recordId: string | null;
};
type TableResponse = Pick<Timetable, "userId" | "confirmedAt"> & { items: ScheduleResponse[] };
export type TreeTimetable = Omit<Timetable, "items"> & {
  items: (ScheduleItem & { recordId: string | null; startAt: string })[];
};

export type RecordSummary = {
  id: string;
  itemId: string;
  userId: string;
  nickname: string;
  itemTitle: string;
  startTime: string;
  /** One-based server slot. Preserve holes following deletions. */
  ornamentSlot: number;
  hasPhoto: boolean;
  createdAt: string;
};
export type RecordDetail = RecordSummary & {
  body: string | null;
  photoUrl: string | null;
  photoPath: string | null;
  updatedAt: string;
};

export function resourceId(id: string) {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
    throw new Error("서버에서 발급한 ID가 필요해요.");
  }
  return id;
}

function validTime(time: string) {
  return /^([01]\d|2[0-3]):[0-5]0$/.test(time);
}

function checkRecord(record: RecordSummary) {
  if (!record.id || !record.itemId || !record.userId || !validTime(record.startTime)
    || !Number.isSafeInteger(record.ornamentSlot) || record.ornamentSlot < 1 || record.ornamentSlot > 80) {
    throw new Error("기록 정보를 확인할 수 없어요.");
  }
}

export function createTreeReader(request: Request) {
  const read = <T>(path: string, signal?: AbortSignal) =>
    request<T>(path, { method: "GET", cache: "no-store", signal });

  return {
    async timetables(treeId: string, viewerId: string, signal?: AbortSignal): Promise<TreeTimetable[]> {
      if (!viewerId) throw new Error("현재 사용자를 확인해 주세요.");
      const tables = await read<TableResponse[]>(`/trees/${resourceId(treeId)}/timetables`, signal);
      // The server returns the viewer first, even for an empty draft. Do not
      // render a stale response from a previous account as the current user's.
      if (!Array.isArray(tables) || tables[0]?.userId !== viewerId) {
        throw new Error("내 시간표를 확인할 수 없어요.");
      }
      return tables.filter(t => t.userId === viewerId || !!t.confirmedAt).map(table => ({
        treeId,
        userId: table.userId,
        confirmedAt: table.confirmedAt,
        items: table.items.map(item => {
          if (!item.id || item.userId !== table.userId || !validTime(item.startTime)
            || !["planned", "done", "skipped"].includes(item.status)) {
            throw new Error("일정 정보를 확인할 수 없어요.");
          }
          return {
            id: item.id, time: item.startTime, startAt: item.startAt, title: item.title,
            place: item.place ?? "", memo: item.memo ?? "", status: item.status, recordId: item.recordId,
          };
        }),
      }));
    },

    async records(treeId: string, signal?: AbortSignal): Promise<RecordSummary[]> {
      const records = await read<RecordSummary[]>(`/trees/${resourceId(treeId)}/records`, signal);
      if (!Array.isArray(records)) throw new Error("기록 목록을 확인할 수 없어요.");
      records.forEach(checkRecord);
      return records;
    },

    // Fetch only when opening a record. The signed photo URL is short-lived.
    async detail(record: Pick<RecordSummary, "id" | "itemId" | "userId">, signal?: AbortSignal) {
      const detail = await read<RecordDetail>(`/records/${resourceId(record.id)}`, signal);
      checkRecord(detail);
      if (detail.id !== record.id || detail.itemId !== record.itemId || detail.userId !== record.userId) {
        throw new Error("선택한 기록과 일치하지 않아요.");
      }
      return detail;
    },
  };
}
