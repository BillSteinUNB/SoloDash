import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "./lib/http";
import { mapDoc } from "./lib/mappers";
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
    const databaseId = requireEnv("NOTION_DOCS_DB");

    if (req.method === "GET") {
      const pages = await queryAllPages(notion, databaseId);
      const docs = pages.map(mapDoc);
      return res.status(200).json({ docs });
    }

    const payload = req.body ?? {};
    if (!payload.document || !payload.clientId) {
      return res.status(400).json({ error: "document and clientId are required" });
    }

    const response = await notion.pages.create({
      parent: { database_id: databaseId },
      properties: {
        Document: title(payload.document),
        Client: { relation: [{ id: payload.clientId }] },
        "Doc Type": { select: { name: payload.docType ?? "Proposal" } },
        Status: { select: { name: payload.status ?? "Draft" } },
        Tags: {
          multi_select: Array.isArray(payload.tags)
            ? payload.tags.map((entry: string) => ({ name: entry }))
            : []
        },
        "File Link": { url: payload.fileLink || null },
        Notes: richText(payload.notes)
      }
    });

    return res.status(201).json({ docId: response.id });
  } catch (error) {
    return sendError(res, error);
  }
}
