import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "../lib/http";
import { mapExpense } from "../lib/mappers";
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
    const databaseId = requireEnv("NOTION_EXPENSES_DB");

    if (req.method === "GET") {
      const pages = await queryAllPages(notion, databaseId);
      const expenses = pages.map(mapExpense);
      return res.status(200).json({ expenses });
    }

    const payload = req.body ?? {};
    if (!payload.expense || typeof payload.totalCost !== "number") {
      return res.status(400).json({ error: "expense and totalCost are required" });
    }

    const response = await notion.pages.create({
      parent: { database_id: databaseId },
      properties: {
        Expense: title(payload.expense),
        "Total Cost": { number: payload.totalCost },
        Clients: {
          relation: Array.isArray(payload.clients)
            ? payload.clients.map((id: string) => ({ id }))
            : []
        },
        "Split Type": { select: { name: payload.splitType ?? "Even Split" } },
        Category: { select: { name: payload.category ?? "Other" } },
        Recurring: { checkbox: Boolean(payload.recurring) },
        Notes: richText(payload.notes)
      }
    });

    return res.status(201).json({ expenseId: response.id });
  } catch (error) {
    return sendError(res, error);
  }
}
