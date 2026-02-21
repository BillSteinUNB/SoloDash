import type { VercelResponse } from "@vercel/node";

export function methodNotAllowed(res: VercelResponse, allow: string[]) {
  res.setHeader("Allow", allow);
  return res.status(405).json({ error: "Method not allowed" });
}

export function sendError(res: VercelResponse, error: unknown) {
  const message = error instanceof Error ? error.message : "Unexpected error";
  return res.status(500).json({ error: message });
}
