import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "./lib/http";
import { mapClient } from "./lib/mappers";
import { createNotionClient, queryAllPages, requireEnv } from "./lib/notion";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    return methodNotAllowed(res, ["GET"]);
  }

  try {
    const notion = createNotionClient(req);
    const databaseId = requireEnv("NOTION_CLIENTS_DB");
    const pages = await queryAllPages(notion, databaseId);
    const clients = pages.map(mapClient);
    return res.status(200).json({ clients });
  } catch (error) {
    return sendError(res, error);
  }
}
