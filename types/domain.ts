export type ClientStatus = "Active" | "Paused" | "Completed" | "Lead";
export type TaskStatus = "To Do" | "In Progress" | "Blocked" | "Done";
export type Priority = "Urgent" | "High" | "Medium" | "Low";

export type Client = {
  id: string;
  name: string;
  status: ClientStatus;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  services: string[];
  billingModel: string;
  invoiceCycle: string;
  invoiceAmount: number;
  monthlyRevenue: number;
  nextInvoice: string | null;
  lastContacted: string | null;
  notes: string;
};

export type Task = {
  id: string;
  task: string;
  clientId: string;
  projectId: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string | null;
  timeEstimate: number;
  notes: string;
};

export type Project = {
  id: string;
  projectName: string;
  clientId: string;
  status: string;
  type: string;
  priority: Priority;
  budget: number;
  hoursEstimated: number;
  hoursSpent: number;
  paid: boolean;
  deadline: string | null;
  description: string;
  notes: string;
};

export type ClientDoc = {
  id: string;
  document: string;
  clientId: string;
  docType: string;
  status: string;
  tags: string[];
  fileLink: string;
  notebookLmLink: string;
  notes: string;
  created: string | null;
};

export type ActivityLogEntry = {
  id: string;
  entry: string;
  clientId: string;
  date: string | null;
  tags: string[];
  hours: number;
  notes: string;
};

export type Invoice = {
  id: string;
  invoice: string;
  clientId: string;
  amount: number;
  status: "Draft" | "Sent" | "Paid" | "Overdue" | "Cancelled";
  dueDate: string | null;
  sentDate: string | null;
  paidDate: string | null;
  invoiceCycle: "Monthly" | "Quarterly" | "Annually" | "One-time";
  notes: string;
};

export type Expense = {
  id: string;
  expense: string;
  totalCost: number;
  clients: string[];
  splitType: "Even Split" | "Custom" | "Full";
  category: "Hosting" | "Software" | "Domain" | "Tooling" | "Other";
  recurring: boolean;
  notes: string;
};

export type InAppNotification = {
  id: string;
  type: "invoice" | "task" | "client";
  message: string;
  targetPath?: string;
  createdAt: string;
  read: boolean;
};
