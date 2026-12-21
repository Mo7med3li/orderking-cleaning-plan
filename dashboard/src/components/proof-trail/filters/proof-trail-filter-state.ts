export type ProofTrailFilters = {
  roomId: string;
  staffId: string;
  from: string;
  to: string;
};

export const emptyProofTrailFilters: ProofTrailFilters = {
  roomId: "",
  staffId: "",
  from: "",
  to: "",
};

export function hasProofTrailFilters(filters: ProofTrailFilters): boolean {
  return Boolean(filters.roomId || filters.staffId || filters.from || filters.to);
}

export function dateRangeError(filters: ProofTrailFilters): string | undefined {
  if (filters.from && filters.to && filters.from > filters.to) {
    return "From date must be on or before to date";
  }
  return undefined;
}
