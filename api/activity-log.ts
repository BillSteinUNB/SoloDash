import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "./lib/http";
import { mapActivityLog } from "./lib/mappers";
import { createNotionClient, queryAllPages, requireEnv } from "./lib/notion";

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
    const databaseId = requireEnv("NOTION_ACTIVITY_LOG_DB");

    if (req.method === "GET") {
      const pages = await queryAllPages(notion, databaseId);
      const allEntries = pages.map(mapActivityLog);
      const clientId = typeof req.query.clientId === "string" ? req.query.clientId : undefined;
      const entries = clientId ? allEntries.filter((entry) => entry.clientId === clientId) : allEntries;
      entries.sort((a, b) => {
        const aTime = a.date ? new Date(a.date).getTime() : 0;
        const bTime = b.date ? new Date(b.date).getTime() : 0;
        return bTime - aTime;
      });
      return res.status(200).json({ entries });
    }

    const payload = req.body ?? {};
    if (!payload.entry || !payload.clientId) {
      return res.status(400).json({ error: "entry and clientId are required" });
    }

    const response = await notion.pages.create({
      parent: { database_id: databaseId },
      properties: {
        Entry: title(payload.entry),
        Client: { relation: [{ id: payload.clientId }] },
        Date: { date: { start: payload.date ?? new Date().toISOString().slice(0, 10) } },
        Tags: {
          multi_select: Array.isArray(payload.tags)
            ? payload.tags.map((entry: string) => ({ name: entry }))
            : []
        },
        Hours: { number: typeof payload.hours === "number" ? payload.hours : null },
        Notes: richText(payload.notes)
      }
    });

    return res.status(201).json({ entryId: response.id });
  } catch (error) {
    return sendError(res, error);
  }
}
