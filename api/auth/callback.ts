import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "../lib/http";
import { requireEnv } from "../lib/notion";

type NotionTokenResponse = {
  access_token: string;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return methodNotAllowed(res, ["POST"]);
  }

  try {
    const clientId = requireEnv("NOTION_OAUTH_CLIENT_ID");
    const clientSecret = requireEnv("NOTION_OAUTH_CLIENT_SECRET");
    const code = req.body?.code;
    const redirectUri = req.body?.redirectUri || requireEnv("NOTION_REDIRECT_URI");

    if (!code) {
      return res.status(400).json({ error: "Missing OAuth code" });
    }

    const basicToken = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

    const response = await fetch("https://api.notion.com/v1/oauth/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri
      })
    });

    if (!response.ok) {
      const text = await response.text();
      return res.status(response.status).json({ error: text || "OAuth exchange failed" });
    }

    const result = (await response.json()) as NotionTokenResponse;
    return res.status(200).json({ accessToken: result.access_token });
  } catch (error) {
    return sendError(res, error);
  }
}
