import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "../lib/http";
import { mapTask } from "../lib/mappers";
import { createNotionClient, queryAllPages, requireEnv } from "../lib/notion";

function textProperty(value: string) {
  return {
    title: [
      {
        text: { content: value }
      }
    ]
  };
}

function richTextProperty(value?: string) {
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
    const databaseId = requireEnv("NOTION_TASKS_DB");

    if (req.method === "GET") {
      const pages = await queryAllPages(notion, databaseId);
      const tasks = pages.map(mapTask);
      return res.status(200).json({ tasks });
    }

    const payload = req.body ?? {};
    if (!payload.task || !payload.clientId) {
      return res.status(400).json({ error: "task and clientId are required" });
    }

    const response = await notion.pages.create({
      parent: { database_id: databaseId },
      properties: {
        Task: textProperty(payload.task),
        Client: { relation: [{ id: payload.clientId }] },
        Project: payload.projectId ? { relation: [{ id: payload.projectId }] } : { relation: [] },
        Priority: { select: { name: payload.priority ?? "Medium" } },
        Status: { select: { name: payload.status ?? "To Do" } },
        "Due Date": payload.dueDate ? { date: { start: payload.dueDate } } : { date: null },
        "Time Estimate": { number: typeof payload.timeEstimate === "number" ? payload.timeEstimate : null },
        Notes: richTextProperty(payload.notes)
      }
    });

    return res.status(201).json({ taskId: response.id });
  } catch (error) {
    return sendError(res, error);
  }
}
