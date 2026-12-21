import { fetchData } from "@/axios/api-client";

export type ChecklistEntry = string | { item: string; done: boolean };

export type ProofTrailItem = {
  id: string;
  room_id: string;
  staff_id: string;
  schedule_id: string | null;
  scanned_at: string;
  received_at: string;
  checklist: ChecklistEntry[] | null;
  photo_path: string | null;
  photo_url: string | null;
  note: string | null;
  room: { name: string; floor: number } | null;
  staff: { name: string } | null;
};

export type ProofTrailResponse = {
  items: ProofTrailItem[];
  page: number;
  pageSize: number;
  total: number;
};

export type ProofTrailQuery = {
  roomId?: string;
  staffId?: string;
  from?: string;
  to?: string;
  page?: number;
};

export function listScansApi(query: ProofTrailQuery = {}) {
  const params = new URLSearchParams();
  if (query.roomId) params.set("roomId", query.roomId);
  if (query.staffId) params.set("staffId", query.staffId);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return fetchData<ProofTrailResponse>(`/scans${search ? `?${search}` : ""}`);
}
