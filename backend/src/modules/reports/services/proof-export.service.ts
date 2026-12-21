import PDFDocument from "pdfkit";
import { getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";
import proofTrailService, { type ProofTrailItem } from "../../scans/services/proof-trail.service";
import type { ProofExportQuery } from "../schema/reports.validation";

export type ProofExport = {
  contentType: string;
  fileName: string;
  body: string | Buffer;
};

function csvEscape(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  // Stop spreadsheet programs from treating the value as a formula.
  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

function checklistText(checklist: unknown[] | null): string {
  if (!checklist) return "";
  return checklist
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "item" in item) {
        const entry = item as { item: string; done?: boolean };
        return `${entry.item}${entry.done === undefined ? "" : entry.done ? " (done)" : " (not done)"}`;
      }
      return JSON.stringify(item);
    })
    .join("; ");
}

function toCsv(items: ProofTrailItem[]): string {
  const header = [
    "Scan ID",
    "Scanned at",
    "Received at",
    "Room",
    "Floor",
    "Staff",
    "Checklist",
    "Note",
    "Photo path",
  ];
  const rows = items.map((item) =>
    [
      item.id,
      item.scanned_at,
      item.received_at,
      item.room?.name ?? "",
      item.room?.floor ?? "",
      item.staff?.name ?? "",
      checklistText(item.checklist),
      item.note ?? "",
      item.photo_path ?? "",
    ]
      .map(csvEscape)
      .join(","),
  );
  return [header.join(","), ...rows].join("\r\n") + "\r\n";
}

function filterDescription(query: ProofExportQuery, roomName: string | null): string {
  const parts = [
    `Room: ${roomName ?? "All rooms"}`,
    `From: ${query.from ?? "Beginning"}`,
    `To: ${query.to ?? "Today"}`,
  ];
  return parts.join("   ");
}

function toPdf(items: ProofTrailItem[], query: ProofExportQuery, roomName: string | null): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 36 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(18).text("OrderKing Cleaning Proof");
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#444444").text(filterDescription(query, roomName));
    doc.text(`Scans: ${items.length}   Generated: ${new Date().toISOString()}`);
    doc.moveDown();

    const columns = [
      { title: "Scanned at", width: 120 },
      { title: "Room", width: 140 },
      { title: "Floor", width: 40 },
      { title: "Staff", width: 120 },
      { title: "Checklist", width: 170 },
      { title: "Note", width: 120 },
      { title: "Photo", width: 50 },
    ];
    const left = doc.page.margins.left;
    const bottom = doc.page.height - doc.page.margins.bottom;

    const drawRow = (values: string[], bold: boolean, movedToNewPage = false) => {
      const y = doc.y;
      doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(9).fillColor("#000000");
      const height = Math.max(
        ...values.map((value, i) => doc.heightOfString(value, { width: (columns[i]?.width ?? 80) - 6 })),
      );
      if (y + height > bottom && !movedToNewPage) {
        doc.addPage();
        return drawRow(values, bold, true);
      }
      let x = left;
      values.forEach((value, i) => {
        const width = columns[i]?.width ?? 80;
        doc.text(value, x, y, { width: width - 6 });
        x += width;
      });
      doc.y = y + height + 4;
      doc
        .moveTo(left, doc.y - 2)
        .lineTo(x, doc.y - 2)
        .strokeColor("#dddddd")
        .stroke();
    };

    drawRow(columns.map((column) => column.title), true);

    if (items.length === 0) {
      doc.font("Helvetica").fontSize(10).text("No scans match these filters.", left, doc.y + 6);
    }

    for (const item of items) {
      drawRow(
        [
          new Date(item.scanned_at).toISOString().replace("T", " ").slice(0, 19) + " UTC",
          item.room?.name ?? "",
          item.room ? String(item.room.floor) : "",
          item.staff?.name ?? "",
          checklistText(item.checklist),
          item.note ?? "",
          item.photo_path ? "Yes" : "No",
        ],
        false,
      );
    }

    doc.end();
  });
}

function fileName(query: ProofExportQuery): string {
  const range = [query.from ?? "start", query.to ?? "today"].join("_");
  return `cleaning-proof_${range}.${query.format}`;
}

class ProofExportService {
  export = async (query: ProofExportQuery): Promise<ProofExport> => {
    let roomName: string | null = null;
    if (query.roomId) {
      const { data, error } = await getSupabaseService()
        .from("rooms")
        .select("id, name")
        .eq("id", query.roomId)
        .maybeSingle();
      if (error) {
        console.error("Could not load room for export", { code: error.code, message: error.message });
        throw new AppError(500, "Internal Server Error", "Could not load proof export");
      }
      if (!data) {
        throw new AppError(404, "Not Found", "Room not found");
      }
      roomName = data.name as string;
    }

    const items = await proofTrailService.listAll({ roomId: query.roomId, from: query.from, to: query.to });

    if (query.format === "csv") {
      return {
        contentType: "text/csv; charset=utf-8",
        fileName: fileName(query),
        body: toCsv(items),
      };
    }

    try {
      return {
        contentType: "application/pdf",
        fileName: fileName(query),
        body: await toPdf(items, query, roomName),
      };
    } catch (error) {
      console.error("Could not generate proof PDF", {
        message: error instanceof Error ? error.message : String(error),
      });
      throw new AppError(500, "Internal Server Error", "Could not generate the PDF export");
    }
  };
}

export default new ProofExportService();
