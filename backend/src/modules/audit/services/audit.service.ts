import { getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";

export type AuditVerification = {
  valid: boolean;
  checked: number;
  brokenAt: number | null;
};

type VerifyRow = {
  valid: boolean;
  checked: number | string;
  broken_at: number | string | null;
};

class AuditService {
  verify = async (): Promise<AuditVerification> => {
    const { data, error } = await getSupabaseService().rpc("verify_audit_chain");

    if (error) {
      console.error("Audit chain verification failed", { code: error.code, message: error.message });
      if (error.code === "PGRST202" || error.code === "42883") {
        throw new AppError(500, "Internal Server Error", "The audit verification function is unavailable");
      }
      throw new AppError(500, "Internal Server Error", "Could not verify the audit log");
    }

    const row = (Array.isArray(data) ? data[0] : data) as VerifyRow | undefined;
    if (!row) {
      console.error("Audit chain verification returned no result");
      throw new AppError(500, "Internal Server Error", "Could not verify the audit log");
    }

    return {
      valid: row.valid,
      checked: Number(row.checked),
      brokenAt: row.broken_at === null ? null : Number(row.broken_at),
    };
  };
}

export default new AuditService();
