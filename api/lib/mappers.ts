import {
  getCheckbox,
  getDate,
  getEmail,
  getMultiSelect,
  getNumber,
  getPhone,
  getRelation,
  getRelations,
  getRichText,
  getSelect,
  getTitle
} from "./notion";

export function mapClient(page: any) {
  const properties = page.properties;

  return {
    id: page.id,
    name: getTitle(properties["Name"]),
    status: getSelect(properties["Status"]),
    contactName: getRichText(properties["Contact Name"]),
    contactEmail: getEmail(properties["Contact Email"]),
    contactPhone: getPhone(properties["Contact Phone"]),
    services: getMultiSelect(properties["Services"]),
    billingModel: getSelect(properties["Billing Model"]),
    invoiceCycle: getSelect(properties["Invoice Cycle"]),
    invoiceAmount: getNumber(properties["Invoice Amount"]),
    monthlyRevenue: getNumber(properties["Monthly Revenue"]),
    nextInvoice: getDate(properties["Next Invoice"]),
    lastContacted: getDate(properties["Last Contacted"]),
    notes: getRichText(properties["Notes"])
  };
}

export function mapTask(page: any) {
  const properties = page.properties;

  return {
    id: page.id,
    task: getTitle(properties["Task"]),
    clientId: getRelation(properties["Client"]),
    projectId: getRelation(properties["Project"]),
    status: getSelect(properties["Status"]),
    priority: getSelect(properties["Priority"]),
    dueDate: getDate(properties["Due Date"]),
    timeEstimate: getNumber(properties["Time Estimate"]),
    notes: getRichText(properties["Notes"])
  };
}

export function mapProject(page: any) {
  const properties = page.properties;

  return {
    id: page.id,
    projectName: getTitle(properties["Project Name"]),
    clientId: getRelation(properties["Client"]),
    status: getSelect(properties["Status"]),
    type: getSelect(properties["Type"]),
    priority: getSelect(properties["Priority"]),
    budget: getNumber(properties["Budget"]),
    hoursEstimated: getNumber(properties["Hours Estimated"]),
    hoursSpent: getNumber(properties["Hours Spent"]),
    paid: getCheckbox(properties["Paid"]),
    deadline: getDate(properties["Deadline"]),
    description: getRichText(properties["Description"]),
    notes: getRichText(properties["Notes"])
  };
}

export function mapDoc(page: any) {
  const properties = page.properties;

  return {
    id: page.id,
    document: getTitle(properties["Document"]),
    clientId: getRelation(properties["Client"]),
    docType: getSelect(properties["Doc Type"]),
    status: getSelect(properties["Status"]),
    tags: getMultiSelect(properties["Tags"]),
    fileLink: properties["File Link"]?.url ?? "",
    notebookLmLink: properties["NotebookLM Link"]?.url ?? "",
    notes: getRichText(properties["Notes"]),
    created: getDate(properties["Created"])
  };
}

export function mapActivityLog(page: any) {
  const properties = page.properties;

  return {
    id: page.id,
    entry: getTitle(properties["Entry"]),
    clientId: getRelation(properties["Client"]),
    date: getDate(properties["Date"]),
    tags: getMultiSelect(properties["Tags"]),
    hours: getNumber(properties["Hours"]),
    notes: getRichText(properties["Notes"])
  };
}

export function mapInvoice(page: any) {
  const properties = page.properties;

  return {
    id: page.id,
    invoice: getTitle(properties["Invoice"]),
    clientId: getRelation(properties["Client"]),
    amount: getNumber(properties["Amount"]),
    status: getSelect(properties["Status"]),
    dueDate: getDate(properties["Due Date"]),
    sentDate: getDate(properties["Sent Date"]),
    paidDate: getDate(properties["Paid Date"]),
    invoiceCycle: getSelect(properties["Invoice Cycle"]),
    notes: getRichText(properties["Notes"])
  };
}

export function mapExpense(page: any) {
  const properties = page.properties;

  return {
    id: page.id,
    expense: getTitle(properties["Expense"]),
    totalCost: getNumber(properties["Total Cost"]),
    clients: getRelations(properties["Clients"]),
    splitType: getSelect(properties["Split Type"]),
    category: getSelect(properties["Category"]),
    recurring: getCheckbox(properties["Recurring"]),
    notes: getRichText(properties["Notes"])
  };
}
