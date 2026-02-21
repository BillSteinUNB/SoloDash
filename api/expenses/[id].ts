import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "../lib/http";
import { createNotionClient } from "../lib/notion";

function normalizeId(rawId: string): string {
  return rawId.replace(/-/g, "");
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
  if (!["PATCH", "DELETE"].includes(req.method ?? "")) {
    return methodNotAllowed(res, ["PATCH", "DELETE"]);
  }

  try {
    const { id } = req.query;
    if (typeof id !== "string") {
      return res.status(400).json({ error: "Missing expense id" });
    }

    const notion = createNotionClient(req);

    if (req.method === "DELETE") {
      await notion.pages.update({ page_id: normalizeId(id), archived: true });
      return res.status(200).json({ success: true });
    }

    const payload = req.body ?? {};
    const properties: NonNullable<Parameters<typeof notion.pages.update>[0]["properties"]> = {};

    if (payload.expense) {
      properties["Expense"] = {
        title: [
          {
            text: { content: payload.expense }
          }
        ]
      };
    }
    if (typeof payload.totalCost === "number") {
      properties["Total Cost"] = { number: payload.totalCost };
    }
    if (Array.isArray(payload.clients)) {
      properties["Clients"] = {
        relation: payload.clients.map((entry: string) => ({ id: entry }))
      };
    }
    if (payload.splitType) {
      properties["Split Type"] = { select: { name: payload.splitType } };
    }
    if (payload.category) {
      properties["Category"] = { select: { name: payload.category } };
    }
    if (typeof payload.recurring === "boolean") {
      properties["Recurring"] = { checkbox: payload.recurring };
    }
    if (typeof payload.notes === "string") {
      properties["Notes"] = richText(payload.notes);
    }

    if (!Object.keys(properties).length) {
      return res.status(400).json({ error: "No supported expense properties were provided." });
    }

    await notion.pages.update({
      page_id: normalizeId(id),
      properties
    });

    return res.status(200).json({ success: true });
  } catch (error) {
    return sendError(res, error);
  }
}
