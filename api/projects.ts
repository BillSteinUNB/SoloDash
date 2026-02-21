import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "./lib/http";
import { mapProject } from "./lib/mappers";
import { createNotionClient, queryAllPages, requireEnv } from "./lib/notion";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    return methodNotAllowed(res, ["GET"]);
  }

  try {
    const notion = createNotionClient(req);
    const databaseId = requireEnv("NOTION_PROJECTS_DB");
    const pages = await queryAllPages(notion, databaseId);
    const projects = pages.map(mapProject);
    return res.status(200).json({ projects });
  } catch (error) {
    return sendError(res, error);
  }
}
