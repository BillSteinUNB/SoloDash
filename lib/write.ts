import { apiFetch } from "@/lib/api";
import { enqueueWrite } from "@/lib/offlineQueue";

type Method = "POST" | "PATCH" | "DELETE";

export async function safeWrite<T>(
  endpoint: string,
  method: Method,
  body: unknown,
  token?: string | null
): Promise<{ queued: boolean; data?: T }> {
  try {
    const data = await apiFetch<T>(endpoint, { method, body: body ? JSON.stringify(body) : undefined }, token);
    return { queued: false, data };
  } catch {
    await enqueueWrite({ endpoint, method, body });
    return { queued: true };
  }
}
