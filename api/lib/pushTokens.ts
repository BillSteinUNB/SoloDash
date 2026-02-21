import { promises as fs } from "node:fs";
import * as path from "node:path";

const storageDir = path.join(process.cwd(), ".runtime");
const storagePath = path.join(storageDir, "push-tokens.json");

async function ensureStorage() {
  await fs.mkdir(storageDir, { recursive: true });
}

export async function getPushTokens(): Promise<string[]> {
  try {
    const raw = await fs.readFile(storagePath, "utf8");
    const parsed = JSON.parse(raw) as string[];
    return parsed.filter(Boolean);
  } catch {
    return [];
  }
}

export async function addPushToken(token: string): Promise<void> {
  await ensureStorage();
  const tokens = await getPushTokens();
  if (!tokens.includes(token)) {
    tokens.push(token);
  }
  await fs.writeFile(storagePath, JSON.stringify(tokens, null, 2), "utf8");
}
