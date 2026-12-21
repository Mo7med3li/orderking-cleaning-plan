import { getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";
import {
  getTimeZone,
  getZonedDay,
  localDayRangeUtc,
} from "../../rooms/services/room-status";
import { withPhotoUrls, type ScanWithPhotoUrl } from "./scan-photos.service";
import type { ScanRow } from "./scans.service";
import type { ProofTrailQuery } from "../schema/scans.validation";

export const PROOF_TRAIL_PAGE_SIZE = 20;

export type ProofTrailFilters = {
  roomId?: string;
  staffId?: string;
  from?: string;
  to?: string;
};

export type ProofTrailItem = ScanRow & {
  room: { name: string; floor: number } | null;
  staff: { name: string } | null;
};

const PROOF_COLUMNS =
  "id, room_id, staff_id, schedule_id, scanned_at, received_at, checklist, photo_path, note, " +
  "room:rooms (name, floor), staff:profiles (name)";

/** UTC bounds for local dates. `from` starts at the beginning of its day; `to` ends at the end of its day. */
export function dateFilterBounds(from?: string, to?: string): { gte?: string; lt?: string } {
  const timeZone = getTimeZone();
  const bounds: { gte?: string; lt?: string } = {};
  if (from) {
    bounds.gte = localDayRangeUtc(getZonedDay(from, timeZone)).from;
  }
  if (to) {
    bounds.lt = localDayRangeUtc(getZonedDay(to, timeZone)).to;
  }
  return bounds;
}

function firstOrNull<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
}

function buildQuery(filters: ProofTrailFilters, ascending: boolean) {
  let query = getSupabaseService().from("scans").select(PROOF_COLUMNS);
  if (filters.roomId) query = query.eq("room_id", filters.roomId);
  if (filters.staffId) query = query.eq("staff_id", filters.staffId);

  const bounds = dateFilterBounds(filters.from, filters.to);
  if (bounds.gte) query = query.gte("scanned_at", bounds.gte);
  if (bounds.lt) query = query.lt("scanned_at", bounds.lt);

  return query.order("scanned_at", { ascending }).order("id", { ascending });
}

function toItem(row: unknown): ProofTrailItem {
  const { room, staff, ...scan } = row as ScanRow & {
    room: ProofTrailItem["room"] | ProofTrailItem["room"][];
    staff: ProofTrailItem["staff"] | ProofTrailItem["staff"][];
  };
  return { ...scan, room: firstOrNull(room), staff: firstOrNull(staff) };
}

async function countScans(filters: ProofTrailFilters): Promise<number> {
  let query = getSupabaseService().from("scans").select("id", { count: "exact", head: true });
  if (filters.roomId) query = query.eq("room_id", filters.roomId);
  if (filters.staffId) query = query.eq("staff_id", filters.staffId);

  const bounds = dateFilterBounds(filters.from, filters.to);
  if (bounds.gte) query = query.gte("scanned_at", bounds.gte);
  if (bounds.lt) query = query.lt("scanned_at", bounds.lt);

  const { count, error } = await query;

  if (error) {
    console.error("Could not count scans", { code: error.code, message: error.message });
    throw new AppError(500, "Internal Server Error", "Could not load proof trail");
  }
  return count ?? 0;
}

class ProofTrailService {
  list = async (
    query: ProofTrailQuery,
  ): Promise<{ items: ScanWithPhotoUrl<ProofTrailItem>[]; page: number; pageSize: number; total: number }> => {
    const start = (query.page - 1) * PROOF_TRAIL_PAGE_SIZE;
    const total = await countScans(query);

    if (start >= total) {
      return { items: [], page: query.page, pageSize: PROOF_TRAIL_PAGE_SIZE, total };
    }

    const { data, error } = await buildQuery(query, false).range(
      start,
      start + PROOF_TRAIL_PAGE_SIZE - 1,
    );

    if (error) {
      console.error("Could not load proof trail", { code: error.code, message: error.message });
      throw new AppError(500, "Internal Server Error", "Could not load proof trail");
    }

    const items = await withPhotoUrls((data ?? []).map(toItem));
    return { items, page: query.page, pageSize: PROOF_TRAIL_PAGE_SIZE, total };
  };

  /** All scans matching the filters, oldest first, for exports. Reads in pages so large exports are complete. */
  listAll = async (filters: ProofTrailFilters): Promise<ProofTrailItem[]> => {
    const batchSize = 1000;
    const items: ProofTrailItem[] = [];

    for (let start = 0; ; start += batchSize) {
      const { data, error } = await buildQuery(filters, true).range(start, start + batchSize - 1);

      if (error) {
        console.error("Could not load scans for export", { code: error.code, message: error.message });
        throw new AppError(500, "Internal Server Error", "Could not load proof export");
      }

      const rows = (data ?? []).map(toItem);
      items.push(...rows);
      if (rows.length < batchSize) break;
    }

    return items;
  };
}

export default new ProofTrailService();
