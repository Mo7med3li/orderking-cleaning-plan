import { fetchData } from "@/axios/api-client";

export type StaffMember = {
  id: string;
  name: string;
};

/** Cleaning staff for the assignment dropdown. */
export function listStaffApi() {
  return fetchData<StaffMember[]>("/staff");
}
