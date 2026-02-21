import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "../lib/http";
import { mapInvoice } from "../lib/mappers";
import { createNotionClient, queryAllPages, requireEnv } from "../lib/notion";

function title(value: string) {
  return {
    title: [
      {
        text: { content: value }
      }
    ]
  };
}

function richText(value?: string) {
  return {
    rich_text: value
      ? [
          {
            text: { content: value }
          }
        ]
      : []
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET" && req.method !== "POST") {
    return methodNotAllowed(res, ["GET", "POST"]);
  }

  try {
    const notion = createNotionClient(req);
    const databaseId = requireEnv("NOTION_INVOICES_DB");

    if (req.method === "GET") {
      const pages = await queryAllPages(notion, databaseId);
      const allInvoices = pages.map(mapInvoice);
      const clientId = typeof req.query.clientId === "string" ? req.query.clientId : undefined;
      const invoices = clientId ? allInvoices.filter((invoice) => invoice.clientId === clientId) : allInvoices;
      return res.status(200).json({ invoices });
    }

    const payload = req.body ?? {};
    if (!payload.invoice || !payload.clientId || typeof payload.amount !== "number") {
      return res.status(400).json({ error: "invoice, clientId, and amount are required" });
    }

    const response = await notion.pages.create({
      parent: { database_id: databaseId },
      properties: {
        Invoice: title(payload.invoice),
        Client: { relation: [{ id: payload.clientId }] },
        Amount: { number: payload.amount },
        Status: { select: { name: payload.status ?? "Draft" } },
        "Due Date": payload.dueDate ? { date: { start: payload.dueDate } } : { date: null },
        "Sent Date": payload.sentDate ? { date: { start: payload.sentDate } } : { date: null },
        "Paid Date": payload.paidDate ? { date: { start: payload.paidDate } } : { date: null },
        "Invoice Cycle": { select: { name: payload.invoiceCycle ?? "Monthly" } },
        Notes: richText(payload.notes)
      }
    });

    return res.status(201).json({ invoiceId: response.id });
  } catch (error) {
    return sendError(res, error);
  }
}
