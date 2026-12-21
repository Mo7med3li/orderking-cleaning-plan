import { getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";
import { ROLES } from "../../../common/enums/roles.enum";

class StaffService {
  /** Cleaning staff for the assignment dropdown. Returns id and name only. */
  list = async (): Promise<{ id: string; name: string }[]> => {
    const { data, error } = await getSupabaseService()
      .from("profiles")
      .select("id, name")
      .eq("role", ROLES.STAFF)
      .order("name", { ascending: true });

    if (error) {
      throw new AppError(500, "Internal Server Error", "Could not load staff");
    }

    return (data ?? []) as { id: string; name: string }[];
  };
}

export default new StaffService();
