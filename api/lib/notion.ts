import { Client } from "@notionhq/client";
import type { VercelRequest } from "@vercel/node";

const notionVersion = "2022-06-28";

function getAuthToken(req: VercelRequest): string {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    return header.slice("Bearer ".length);
  }

  const fallback = process.env.NOTION_API_KEY;
  if (!fallback) {
    throw new Error("Missing Notion API key. Provide Authorization bearer token or NOTION_API_KEY.");
  }

  return fallback;
}

export function createNotionClient(req: VercelRequest): Client {
  return new Client({ auth: getAuthToken(req), notionVersion });
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

export function getTitle(property: any): string {
  return property?.title?.[0]?.plain_text ?? "";
}

export function getRichText(property: any): string {
  return property?.rich_text?.map((entry: any) => entry.plain_text).join("") ?? "";
}

export function getSelect(property: any): string {
  return property?.select?.name ?? "";
}

export function getMultiSelect(property: any): string[] {
  return (property?.multi_select ?? []).map((entry: any) => entry.name);
}

export function getEmail(property: any): string {
  return property?.email ?? "";
}

export function getPhone(property: any): string {
  return property?.phone_number ?? "";
}

export function getNumber(property: any): number {
  return typeof property?.number === "number" ? property.number : 0;
}

export function getDate(property: any): string | null {
  return property?.date?.start ?? null;
}

export function getCheckbox(property: any): boolean {
  return Boolean(property?.checkbox);
}

export function getRelation(property: any): string {
  return property?.relation?.[0]?.id ?? "";
}

export function getRelations(property: any): string[] {
  return (property?.relation ?? []).map((entry: any) => entry.id);
}

export async function queryAllPages(notion: Client, databaseId: string) {
  const pages: any[] = [];
  let cursor: string | undefined;

  do {
    const response: any = await notion.databases.query({
      database_id: databaseId,
      start_cursor: cursor
    });

    pages.push(...response.results);
    cursor = response.has_more ? response.next_cursor : undefined;
  } while (cursor);

  return pages;
}
