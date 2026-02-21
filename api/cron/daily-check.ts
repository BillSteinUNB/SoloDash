import type { VercelRequest, VercelResponse } from "@vercel/node";

import { sendError } from "../lib/http";
import { mapClient, mapInvoice, mapTask } from "../lib/mappers";
import { createNotionClient, queryAllPages, requireEnv } from "../lib/notion";
import { getPushTokens } from "../lib/pushTokens";

function daysUntil(value: string | null): number | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((target.getTime() - startOfToday.getTime()) / 86400000);
}

async function sendPush(messages: string[]) {
  const tokens = await getPushTokens();
  if (!tokens.length || !messages.length) {
    return;
  }

  const chunks = messages.flatMap((body) =>
    tokens.map((to) => ({
      to,
      title: "BusinessDash",
      body,
      sound: "default"
    }))
  );

  await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(chunks)
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const expected = requireEnv("CRON_SECRET");
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (token !== expected) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const notion = createNotionClient(req);
    const [clientPages, taskPages, invoicePages] = await Promise.all([
      queryAllPages(notion, requireEnv("NOTION_CLIENTS_DB")),
      queryAllPages(notion, requireEnv("NOTION_TASKS_DB")),
      queryAllPages(notion, requireEnv("NOTION_INVOICES_DB"))
    ]);

    const clients = clientPages.map(mapClient);
    const tasks = taskPages.map(mapTask);
    const invoices = invoicePages.map(mapInvoice);
    const clientName = new Map(clients.map((client) => [client.id, client.name]));

    const messages: string[] = [];

    invoices.forEach((invoice) => {
      const days = daysUntil(invoice.dueDate);
      const name = clientName.get(invoice.clientId) ?? "Client";
      if (days === 3) {
        messages.push(`Invoice for ${name} (${invoice.amount}) is due in 3 days`);
      }
      if (days !== null && days < 0 && invoice.status === "Sent") {
        messages.push(`${name} invoice (${invoice.amount}) is overdue`);
      }
    });

    tasks.forEach((task) => {
      const days = daysUntil(task.dueDate);
      const name = clientName.get(task.clientId) ?? "Client";
      if (days !== null && days < 0 && task.status !== "Done") {
        messages.push(`${task.task} for ${name} is past due`);
      }
      if (days === 1 && ["Urgent", "High"].includes(task.priority)) {
        messages.push(`${task.task} (High Priority) is due tomorrow`);
      }
    });

    clients.forEach((client) => {
      const days = daysUntil(client.lastContacted);
      if (client.status === "Active" && days !== null && days < -14) {
        messages.push(`You haven't contacted ${client.name} in ${Math.abs(days)} days`);
      }
    });

    await sendPush(messages);

    return res.status(200).json({
      success: true,
      sent: messages.length
    });
  } catch (error) {
    return sendError(res, error);
  }
}
