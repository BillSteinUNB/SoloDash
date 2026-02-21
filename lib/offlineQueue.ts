import AsyncStorage from "@react-native-async-storage/async-storage";

import { getApiBaseUrl } from "@/lib/api";

export type PendingWrite = {
  endpoint: string;
  method: "POST" | "PATCH" | "DELETE";
  body?: unknown;
  timestamp: string;
};

const QUEUE_KEY = "businessdash_pending_writes";

export async function getPendingWrites(): Promise<PendingWrite[]> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  if (!raw) {
    return [];
  }
  return JSON.parse(raw) as PendingWrite[];
}

export async function enqueueWrite(write: Omit<PendingWrite, "timestamp">): Promise<void> {
  const existing = await getPendingWrites();
  const next: PendingWrite[] = [...existing, { ...write, timestamp: new Date().toISOString() }];
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(next));
}

export async function processWriteQueue(token?: string | null): Promise<{ processed: number; remaining: number }> {
  const queue = await getPendingWrites();
  if (!queue.length) {
    return { processed: 0, remaining: 0 };
  }

  const remaining: PendingWrite[] = [];
  let processed = 0;

  for (const write of queue) {
    try {
      const headers = new Headers({ "Content-Type": "application/json" });
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      const response = await fetch(`${getApiBaseUrl()}${write.endpoint}`, {
        method: write.method,
        headers,
        body: write.body ? JSON.stringify(write.body) : undefined
      });

      if (!response.ok) {
        remaining.push(write);
        continue;
      }

      processed += 1;
    } catch {
      remaining.push(write);
    }
  }

  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));

  return {
    processed,
    remaining: remaining.length
  };
}
