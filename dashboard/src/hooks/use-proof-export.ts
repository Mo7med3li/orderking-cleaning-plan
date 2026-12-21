import { useMutation } from "@tanstack/react-query";
import {
  exportProofApi,
  ProofExportError,
  type ProofExportQuery,
} from "@/apis/reports.api";
import { toast } from "sonner";
import { downloadFile } from "@/components/download-file";

/** Downloads the PDF or CSV produced by the server and saves it in the browser. */
export function useProofExport() {
  return useMutation({
    mutationFn: async (query: ProofExportQuery) => {
      try {
        const file = await exportProofApi(query);
        downloadFile(file.blob, file.fileName);
        toast.success(`${query.format.toUpperCase()} downloaded`, { description: file.fileName });
        return file;
      } catch (error) {
        const status = error instanceof ProofExportError ? error.status : undefined;
        console.warn(`Could not download the ${query.format.toUpperCase()} export.`, {
          status: status ?? "network",
        });
        toast.error(`Could not download the ${query.format.toUpperCase()} export`);
        throw error;
      }
    },
  });
}
