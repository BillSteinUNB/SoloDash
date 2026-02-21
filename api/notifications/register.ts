import type { VercelRequest, VercelResponse } from "@vercel/node";

import { methodNotAllowed, sendError } from "../lib/http";
import { addPushToken } from "../lib/pushTokens";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return methodNotAllowed(res, ["POST"]);
  }

  try {
    const token = req.body?.token;
    if (!token || typeof token !== "string") {
      return res.status(400).json({ error: "Missing Expo push token" });
    }

    await addPushToken(token);
    return res.status(200).json({ success: true });
  } catch (error) {
    return sendError(res, error);
  }
}
