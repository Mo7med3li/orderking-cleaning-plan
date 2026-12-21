import { RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/button";
import { Skeleton } from "@/components/skeleton";
import { useAuditVerification } from "@/hooks/use-audit-verification";
import { cn } from "@/lib/utils";

export function AuditVerification() {
  const query = useAuditVerification();
  const checking = query.isFetching;

  if (query.isPending) {
    return <Skeleton className="h-16 rounded-xl" aria-label="Checking the audit chain" />;
  }

  let tone = "border-emerald-200 bg-emerald-50 text-emerald-950";
  let icon = <ShieldCheck className="size-5" aria-hidden />;
  let title = "Audit chain is valid";
  let detail = "";

  if (query.isError) {
    tone = "border-red-200 bg-red-50 text-red-950";
    icon = <ShieldAlert className="size-5" aria-hidden />;
    title = "Could not verify the audit log";
    detail = "The verification request failed. Retry to check the audit chain.";
  } else if (query.data && !query.data.valid) {
    tone = "border-red-200 bg-red-50 text-red-950";
    icon = <ShieldAlert className="size-5" aria-hidden />;
    title = "Audit chain is broken";
    detail =
      query.data.brokenAt === null
        ? `Checked ${query.data.checked} audit records.`
        : `The chain breaks at audit record ${query.data.brokenAt}. Checked ${query.data.checked} audit records.`;
  } else if (query.data) {
    detail = `Checked ${query.data.checked} audit ${query.data.checked === 1 ? "record" : "records"}. Each record still matches the hash linked to the previous one.`;
  }

  return (
    <div className={cn("flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between", tone)} role="status">
      <div className="flex items-start gap-3">
        <span className="mt-0.5">{icon}</span>
        <div>
          <p className="font-semibold">{title}</p>
          {detail ? <p className="text-sm">{detail}</p> : null}
        </div>
      </div>
      <Button variant="outline" size="sm" loading={checking} onClick={() => void query.refetch()}>
        {!checking ? <RefreshCw className="size-3.5" aria-hidden /> : null}
        {query.isError ? "Retry" : "Verify again"}
      </Button>
    </div>
  );
}
