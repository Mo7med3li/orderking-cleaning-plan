import { fetchData } from "@/axios/api-client";

/** Today's cleaning totals returned by GET /reports/overview. */
export type Overview = {
  date: string;
  cleaningsToday: number;
  overdueRooms: number;
  staffOnDuty: number;
  dueRooms: number;
  doneRooms: number;
};

export function getOverviewApi() {
  return fetchData<Overview>("/reports/overview");
}
