import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "../lib/http";
import { createNotionClient, getDate, getNumber, getRelation, getSelect, getTitle, requireEnv } from "../lib/notion";

function normalizeId(rawId: string): string {
  return rawId.replace(/-/g, "");
}

function addCycle(date: string, cycle: string): string | null {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  if (cycle === "One-time") {
    return null;
  }

  const next = new Date(parsed);
  if (cycle === "Monthly") {
    next.setMonth(next.getMonth() + 1);
  } else if (cycle === "Quarterly") {
    next.setMonth(next.getMonth() + 3);
  } else if (cycle === "Annually") {
    next.setFullYear(next.getFullYear() + 1);
  }

  return next.toISOString().slice(0, 10);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "PATCH") {
    return methodNotAllowed(res, ["PATCH"]);
  }

  try {
    const { id } = req.query;
    if (typeof id !== "string") {
      return res.status(400).json({ error: "Missing invoice id" });
    }

    const notion = createNotionClient(req);
    const payload = req.body ?? {};

    const properties: NonNullable<Parameters<typeof notion.pages.update>[0]["properties"]> = {};
    if (payload.status) {
      properties["Status"] = { select: { name: payload.status } };
      if (payload.status === "Sent") {
        properties["Sent Date"] = { date: { start: new Date().toISOString().slice(0, 10) } };
      }
      if (payload.status === "Paid") {
        properties["Paid Date"] = { date: { start: new Date().toISOString().slice(0, 10) } };
      }
    }
    if (payload.dueDate) {
      properties["Due Date"] = { date: { start: payload.dueDate } };
    }
    if (typeof payload.amount === "number") {
      properties["Amount"] = { number: payload.amount };
    }

    if (!Object.keys(properties).length) {
      return res.status(400).json({ error: "No supported invoice properties were provided." });
    }

    await notion.pages.update({
      page_id: normalizeId(id),
      properties
    });

    let autoCreatedInvoiceId: string | null = null;

    if (payload.status === "Paid") {
      const page: any = await notion.pages.retrieve({ page_id: normalizeId(id) });
      const sourceProps = page.properties;

      const invoiceTitle = getTitle(sourceProps["Invoice"]);
      const clientId = getRelation(sourceProps["Client"]);
      const amount = getNumber(sourceProps["Amount"]);
      const dueDate = getDate(sourceProps["Due Date"]);
      const cycle = getSelect(sourceProps["Invoice Cycle"]);
      const nextDueDate = dueDate ? addCycle(dueDate, cycle) : null;

      if (nextDueDate && clientId) {
        const databaseId = requireEnv("NOTION_INVOICES_DB");
        const nextPage = await notion.pages.create({
          parent: { database_id: databaseId },
          properties: {
            Invoice: {
              title: [
                {
                  text: {
                    content: `${invoiceTitle} (Next)`
                  }
                }
              ]
            },
            Client: { relation: [{ id: clientId }] },
            Amount: { number: amount },
            Status: { select: { name: "Draft" } },
            "Due Date": { date: { start: nextDueDate } },
            "Invoice Cycle": { select: { name: cycle } }
          }
        });

        autoCreatedInvoiceId = nextPage.id;
      }
    }

    return res.status(200).json({ success: true, autoCreatedInvoiceId });
  } catch (error) {
    return sendError(res, error);
  }
}
