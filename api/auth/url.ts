import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "../lib/http";
import { requireEnv } from "../lib/notion";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    return methodNotAllowed(res, ["GET"]);
  }

  try {
    const clientId = requireEnv("NOTION_OAUTH_CLIENT_ID");
    const redirectUri =
      (typeof req.query.redirectUri === "string" && req.query.redirectUri) || requireEnv("NOTION_REDIRECT_URI");

    const params = new URLSearchParams({
      owner: "user",
      client_id: clientId,
      response_type: "code",
      redirect_uri: redirectUri
    });

    return res.status(200).json({
      url: `https://api.notion.com/v1/oauth/authorize?${params.toString()}`
    });
  } catch (error) {
    return sendError(res, error);
  }
}
