import { apiRequest } from "./client";

/** Scan history request. Response types are filled in during the mobile history step. */
export function listMyScansApi(token: string) {
  return apiRequest<unknown>("/scans/mine", { token });
}
