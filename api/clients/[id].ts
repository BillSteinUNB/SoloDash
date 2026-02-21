import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "../lib/http";
import { createNotionClient } from "../lib/notion";

function normalizeId(rawId: string): string {
  return rawId.replace(/-/g, "");
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "PATCH") {
    return methodNotAllowed(res, ["PATCH"]);
  }

  try {
    const { id } = req.query;
    if (typeof id !== "string") {
      return res.status(400).json({ error: "Missing client id" });
    }

    const notion = createNotionClient(req);
    const payload = req.body ?? {};

    const properties: NonNullable<Parameters<typeof notion.pages.update>[0]["properties"]> = {};
    if (payload.lastContacted) {
      properties["Last Contacted"] = { date: { start: payload.lastContacted } };
    }
    if (typeof payload.notes === "string") {
      properties["Notes"] = {
        rich_text: payload.notes
          ? [
              {
                text: { content: payload.notes }
              }
            ]
          : []
      };
    }

    if (!Object.keys(properties).length) {
      return res.status(400).json({ error: "No supported properties to update." });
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
