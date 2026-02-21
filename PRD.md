# BusinessDash — Product Requirements Document

**Author:** Bill Stein / Stein Digital
**Date:** February 20, 2026
**Version:** 1.0

---

## 1. Overview

BusinessDash is a mobile-first business management dashboard for Stein Digital, a solo web development and digital services agency based in Fredericton, NB. The app provides a unified view of clients, finances, tasks, projects, and documents — powered by Notion as the primary database.

### Problem Statement

Stein Digital's operational data lives in Notion across multiple relational databases. While the structure is solid, Notion's mobile experience is clunky for quick reference, the data is growing messy, and there's no proactive alerting for invoices, overdue tasks, or client follow-ups. Bill needs a purpose-built mobile dashboard that surfaces the right information at the right time.

### Solution

A React Native (Expo) mobile app backed by Vercel serverless functions, connected to Notion via its API. Full read/write capability, push notifications, and a clean mobile-optimized UI designed for a single operator managing a growing client roster.

---

## 2. Target User

- **Primary:** Bill Stein (sole operator, Stein Digital)
- **Future:** Potential team members or subcontractors (not in v1 scope)

---

## 3. Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile App | React Native (Expo) |
| Backend/API | Vercel Serverless Functions (Node.js/TypeScript) |
| Database | Notion (primary), with optional local caching via SQLite/AsyncStorage |
| Auth | Notion OAuth 2.0 |
| Push Notifications | Expo Notifications + Vercel Cron Jobs |
| Future Web App | Next.js (shared API layer with mobile) |

### Architecture Notes

- **API Layer:** Vercel serverless functions act as a middleware between the app and Notion API. This handles auth token management, data transformation, caching, and notification scheduling.
- **Cron Jobs:** Vercel Cron triggers daily checks for upcoming invoices, overdue tasks, and stale client contacts. Sends push notifications via Expo's push service.
- **Shared API:** The Vercel API is designed to also serve the future Next.js web dashboard — same endpoints, different frontend.

---

## 4. Notion Data Model (Existing)

The app connects to 4 existing relational Notion databases plus inline Activity Logs per client.

### 4.1 Clients Database

| Property | Type | Values |
|----------|------|--------|
| Name | Title | — |
| Status | Select | Active, Paused, Completed, Lead |
| Contact Name | Text | — |
| Contact Email | Email | — |
| Contact Phone | Phone | — |
| Services | Multi-select | Website Build, E-commerce, SEO, Hosting, Maintenance, App Dev, AI Integration, Consulting |
| Billing Model | Select | Upfront, Upon Completion, Monthly Retainer, Hourly |
| Invoice Cycle | Select | Monthly, Quarterly, Annually, One-time |
| Invoice Amount | Number (CAD) | — |
| Monthly Revenue | Number (CAD) | — |
| Next Invoice | Date | — |
| Last Contacted | Date | — |
| Notes | Text | Free-form client notes |

### 4.2 Client Docs Database

| Property | Type | Values |
|----------|------|--------|
| Document | Title | — |
| Client | Relation → Clients | — |
| Doc Type | Select | SEO Scope, Proposal, Contract, Invoice, Report, Content Brief, Competitive Analysis, Technical Audit, Style Guide, Meeting Notes |
| Status | Select | Draft, Review, Final, Sent, Approved |
| Tags | Multi-select | SEO, Design, Dev, Content, Strategy, Billing, Onboarding |
| File Link | URL | — |
| NotebookLM Link | URL | — |
| Notes | Text | — |
| Created | Date | — |

### 4.3 Projects Database

| Property | Type | Values |
|----------|------|--------|
| Project Name | Title | — |
| Client | Relation → Clients | — |
| Status | Select | Not Started, In Progress, On Hold, In Review, Completed |
| Type | Select | New Build, Redesign, SEO Campaign, Maintenance, Bug Fix, Hosting Setup, Consultation, Content |
| Priority | Select | Urgent, High, Medium, Low |
| Budget | Number (CAD) | — |
| Hours Estimated | Number | — |
| Hours Spent | Number | — |
| Paid | Checkbox | — |
| Deadline | Date | — |
| Description | Text | — |
| Notes | Text | — |

### 4.4 Tasks Database

| Property | Type | Values |
|----------|------|--------|
| Task | Title | — |
| Client | Relation → Clients | — |
| Project | Relation → Projects | — |
| Status | Select | To Do, In Progress, Blocked, Done |
| Priority | Select | Urgent, High, Medium, Low |
| Due Date | Date | — |
| Time Estimate | Number | — |
| Notes | Text | — |

### 4.5 New: Activity Log Database (To Be Created)

**Restructure:** Replace the current inline Activity Log databases (embedded per client page) with a single standalone **Activity Log** database with a Client relation. This makes API queries simpler and enables cross-client activity views.

| Property | Type | Values |
|----------|------|--------|
| Entry | Title | Description of work done |
| Client | Relation → Clients | — |
| Date | Date | When the work was performed (defaults to today) |
| Tags | Multi-select | Dev, SEO, Content, Design, Support, Admin, Meeting |
| Hours | Number | Optional time spent |
| Notes | Text | Additional details |

### 4.6 New: Invoices Database (To Be Created)

Individual invoice tracking with full payment history per client.

| Property | Type | Values |
|----------|------|--------|
| Invoice | Title | Auto-generated or manual label (e.g., "TeamOnSports — Q2 2026") |
| Client | Relation → Clients | — |
| Amount | Number (CAD) | — |
| Status | Select | Draft, Sent, Paid, Overdue, Cancelled |
| Due Date | Date | When payment is expected |
| Sent Date | Date | When the invoice was sent |
| Paid Date | Date | When payment was received |
| Invoice Cycle | Select | Monthly, Quarterly, Annually, One-time |
| Notes | Text | — |

The existing `Next Invoice` and `Invoice Amount` fields on the Clients DB are retained for quick reference but the Invoices DB becomes the source of truth for history.

**Important:** This is a tracking/reminder system — actual invoicing happens in **Wave**. The Invoices DB mirrors what's been sent and paid in Wave so the dashboard can show accurate financial status and send reminders. When an invoice is marked as Paid, the app auto-creates the next invoice record (Status = "Draft") based on the client's billing cycle, so the calendar stays populated and reminders fire on time.

### 4.7 New: Expenses Database (To Be Created)

Line-item expense tracking with **shared cost splitting** across multiple clients.

| Property | Type | Values |
|----------|------|--------|
| Expense | Title | Name of the expense (e.g., "Vercel Pro", "Ahrefs Lite", "Cloudways Hosting") |
| Total Cost | Number (CAD) | Full monthly cost of this expense |
| Clients | Relation → Clients (multi) | All clients this expense supports |
| Split Type | Select | Even Split, Custom, Full (assigned to one client) |
| Category | Select | Hosting, Software, Domain, Tooling, Other |
| Recurring | Checkbox | Is this a recurring monthly expense? |
| Notes | Text | — |

**Cost splitting logic (app-side):**
- **Even Split:** `Total Cost ÷ number of linked Clients` = per-client cost
- **Custom:** Future support for manual per-client allocation (v2)
- **Full:** Entire cost assigned to the single linked client

**Example:** Vercel Pro at $20/mo linked to 7 clients → each client's share = $2.86/mo. The dashboard computes `Monthly Revenue - sum(allocated expenses)` = net margin per client.

This avoids duplicating expense entries per client and automatically adjusts when clients are added/removed from a shared expense.

---

## 5. Features

### 5.1 Home / Dashboard Screen

**Purpose:** At-a-glance business health overview.

| Element | Description |
|---------|-------------|
| **MRR Card** | Total Monthly Recurring Revenue across all active clients (sum of Monthly Revenue) |
| **Active Clients Count** | Number of clients with Status = Active |
| **Upcoming Invoices** | List of invoices due within the next 14 days, sorted by date |
| **Overdue Tasks** | Tasks past their due date that aren't Done |
| **Stale Clients** | Clients where Last Contacted > 14 days ago |
| **Today's Tasks** | Tasks due today or marked In Progress |
| **Revenue vs. Costs** | Simple MRR minus total monthly costs = net margin |

### 5.2 Clients Screen

**Purpose:** Browse and manage all clients.

#### Client List View
- Filterable by Status (Active, Paused, Completed, Lead)
- Searchable by name
- Each card shows: Name, Status badge, Services tags, MRR, Last Contacted (with staleness indicator)
- Sort by: Name, MRR, Last Contacted

#### Client Detail View
- **Header:** Client name, status, contact info (tap to call/email/text)
- **Financial Summary:** Billing model, invoice cycle, MRR, allocated expenses (auto-calculated from Expenses DB), net margin
- **Invoices:** List of all invoices for this client (from Invoices DB) with status badges. Quick actions: create invoice, mark sent, mark paid.
- **Services:** Tag list of active services
- **Activity Log:** Scrollable timeline of logged work (from standalone Activity Log DB). Add new entry button.
- **Documents:** List of related Client Docs, filterable by type. Tap to open file link or Notion page.
- **Tasks:** Active tasks for this client. Quick-add task button.
- **Projects:** Related projects with status, budget, hours.
- **Notes:** Client notes (editable)
- **Contact Actions:** Quick buttons for Email, Call, SMS based on stored contact info. Tapping "Contacted" updates Last Contacted date.

### 5.3 Financials Screen

**Purpose:** Revenue and invoicing overview.

| Element | Description |
|---------|-------------|
| **MRR Breakdown** | Table of all active clients showing: Client Name, Monthly Revenue, Allocated Costs (from Expenses DB), Net Margin |
| **Invoice Calendar** | Calendar or timeline view showing upcoming invoices from the Invoices DB |
| **Next 30 Days** | List of invoices due in the next 30 days with amounts, client names, and status |
| **Overdue Invoices** | Invoices with Status ≠ Paid and Due Date in the past |
| **Invoice History** | Scrollable list of all past invoices with sent/paid dates and amounts |
| **Revenue by Service** | Breakdown of MRR by service type (SEO, Hosting, etc.) — derived from client services + MRR |
| **Expenses Overview** | List of all recurring expenses, their total costs, and which clients they're split across |
| **Total Monthly Costs** | Sum of all expense allocations |
| **Actions** | Create invoice, mark sent, mark paid, add/edit expense, snooze reminder |

### 5.4 Tasks Screen

**Purpose:** Cross-client task management.

- **Views:** List (default), grouped by client, grouped by project
- **Filters:** Status, Priority, Client, Due Date range
- **Quick Add:** Create new task with client/project relation, priority, due date
- **Task Detail:** Full task view with notes, time estimate, linked project/client. Editable.
- **Bulk Actions:** Mark multiple tasks as Done

### 5.5 Projects Screen

**Purpose:** Project tracking across all clients.

- **List View:** All projects with status, client, budget, hours progress bar (spent/estimated)
- **Filters:** Status, Type, Client, Priority
- **Project Detail:** Full project info, linked tasks, budget vs. hours tracking, deadline, notes
- **Actions:** Update status, log hours, mark as paid

### 5.6 Documents Screen

**Purpose:** Quick access to all client documents.

- **List View:** All documents, grouped by client or filterable by doc type
- **Filters:** Client, Doc Type, Status, Tags
- **Document Detail:** Notes, file link (opens in browser), NotebookLM link, status
- **Quick Add:** Create a new document entry linked to a client

### 5.7 Activity Log / Client History

**Purpose:** Per-client work journal.

- Accessible from Client Detail view
- Chronological list of all logged work
- **Add Entry:** Date, description, optional tags (auto-sets to today)
- Future: Auto-capture from emails or calendar (out of v1 scope)

---

## 6. Push Notifications

Notifications are sent via Expo Push Notification service, triggered by Vercel Cron Jobs that run daily.

| Trigger | Notification | Timing |
|---------|-------------|--------|
| Invoice due soon | "Invoice for [Client] ($[Amount]) is due in 3 days" | 3 days before Next Invoice date |
| Invoice overdue | "Invoice for [Client] is overdue" | 1 day after Next Invoice date |
| Task overdue | "[Task] for [Client] is past due" | Day after Due Date |
| Stale client | "You haven't contacted [Client] in [N] days" | When Last Contacted > 14 days |
| High-priority task due | "[Task] (High Priority) is due tomorrow" | 1 day before Due Date, if Priority is Urgent or High |

### In-App Notification Center
In addition to push notifications, a bell icon in the app header shows a scrollable feed of all alerts. Unread badge count on the icon. Notifications persist until dismissed or actioned (e.g., tapping "Invoice for TeamOnSports is due" navigates to that invoice and marks the notification read).

### Notification Settings (In-App)
- Toggle each notification type on/off
- Configure staleness threshold (default: 14 days)
- Configure invoice reminder lead time (default: 3 days)
- Quiet hours setting

---

## 7. Authentication

- **Notion OAuth 2.0** for login
- The app requests access to the relevant Notion databases during the OAuth flow
- Auth token stored securely on device (Expo SecureStore)
- Token refresh handled by the Vercel API layer
- Single-user for v1 — no role-based access control

---

## 8. Write Operations (Notion API)

The app writes back to Notion for the following actions:

| Action | Target Database | Properties Modified |
|--------|----------------|-------------------|
| Add task | Tasks | Task, Client, Project, Priority, Status, Due Date, Notes |
| Update task status | Tasks | Status |
| Add activity log entry | Activity Log | Entry, Client, Date, Tags, Hours, Notes |
| Update Last Contacted | Clients | Last Contacted date |
| Create invoice | Invoices | Invoice, Client, Amount, Status, Due Date, Invoice Cycle |
| Mark invoice sent | Invoices | Status → Sent, Sent Date |
| Mark invoice paid | Invoices | Status → Paid, Paid Date |
| Update client notes | Clients | Notes |
| Add document entry | Client Docs | Document, Client, Doc Type, Status, Tags, File Link |
| Update project hours | Projects | Hours Spent |
| Update project status | Projects | Status |
| Add/edit expense | Expenses | Expense, Total Cost, Clients, Split Type, Category, Recurring |

---

## 9. Non-Functional Requirements

| Requirement | Target |
|------------|--------|
| **Performance** | Dashboard loads in < 2s on mobile network. Use local caching (AsyncStorage/SQLite) for offline-first reads. |
| **Offline Support** | Read cached data when offline. Queue writes and sync when back online. |
| **Data Freshness** | Pull-to-refresh on all screens. Background sync every 15 minutes when app is foregrounded. |
| **Platform Support** | iOS primary (Bill's phone). Android support via Expo cross-platform. |
| **Security** | OAuth tokens in SecureStore. All API calls over HTTPS. No client data stored in plaintext on device beyond cache. |
| **Scalability** | Designed for 1-50 clients. Notion API rate limits (3 req/sec) handled with batching and caching. |

---

## 10. Screens & Navigation

### Bottom Tab Navigation

```
┌─────────┬──────────┬──────────┬──────────┬──────────┐
│  Home   │ Clients  │  Tasks   │ Finance  │  More    │
│   🏠    │   👥     │   ✓      │   💰     │   ···    │
└─────────┴──────────┴──────────┴──────────┴──────────┘
```

- **Home** → Dashboard overview
- **Clients** → Client list → Client detail (nested)
- **Tasks** → Task list → Task detail
- **Finance** → Financial overview + invoice calendar
- **More** → Projects, Documents, Settings, Notification Preferences

### Key Navigation Flows

1. **Home → Upcoming Invoice → Client Detail** (tap invoice card)
2. **Client Detail → Add Task** (quick add modal)
3. **Client Detail → Activity Log → Add Entry**
4. **Tasks → Filter by Client → Task Detail → Edit**
5. **Finance → Invoice Calendar → Mark Sent**

---

## 11. Design Principles

- **Mobile-first:** Designed for one-thumb phone use. Large tap targets, swipe gestures.
- **Information density:** Show the most critical info upfront, expand for details. No unnecessary scrolling.
- **Speed:** Cached reads, optimistic UI updates for writes.
- **Actionable:** Every piece of data should have a logical next action (contact client, mark task done, send invoice).
- **Visual hierarchy:** Use color-coded status badges, progress bars for hours/budget, staleness indicators (green/yellow/red) for client contact recency.

---

## 12. Milestones

### Phase 1: Foundation (MVP)
- Expo project setup + Vercel API scaffolding
- Notion OAuth integration
- Create new Notion databases: Activity Log, Invoices, Expenses
- Migrate existing inline Activity Logs to standalone DB
- Home dashboard (MRR, active clients, upcoming invoices, overdue tasks)
- Client list + client detail (read-only)
- Basic task list (read-only)

### Phase 2: Full Read + Write
- Task CRUD (create, update status, edit)
- Activity Log (read + add entries via standalone DB)
- Update Last Contacted
- Invoice CRUD (create, mark sent, mark paid) via Invoices DB
- Client notes editing
- Document browsing + quick add

### Phase 3: Financial Dashboard + Notifications
- Financials screen (MRR breakdown, invoice calendar/history, expenses overview)
- Expenses CRUD with shared cost splitting logic
- Per-client profit margin calculation
- Push notification infrastructure (Expo + Vercel Cron)
- In-app notification center (bell icon + feed)
- Notification settings screen
- Invoice reminders, overdue task alerts, stale client alerts

### Phase 4: Polish + Extended Features
- Offline support + write queue
- Projects screen with hours tracking
- Search across all entities (clients, tasks, docs, projects)
- Pull-to-refresh + background sync
- Custom expense split allocations (manual per-client amounts)
- App icon, splash screen, final UI polish

### Phase 5: Web Dashboard (Future)
- Next.js web app sharing the same Vercel API
- Desktop-optimized layouts for the same data
- Potential expanded features (time tracking, reporting, email integration)

---

## 13. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Notion API rate limits** (3 req/sec) | Slow load times, failed writes | Aggressive caching, batch reads, queue writes, exponential backoff |
| **Notion API doesn't support inline databases well** | Activity logs may be hard to read/write | Use the Notion blocks API to interact with inline DBs, or restructure Activity Logs as a standalone related DB |
| **Push notification reliability** | Missed invoice/task reminders | Fallback: in-app notification center with badge counts. Consider email fallback in v2. |
| **Single point of failure (Notion)** | If Notion is down, app is unusable | Offline-first cache ensures read access. Write queue syncs when Notion returns. |
| **OAuth token expiry** | User gets logged out unexpectedly | Implement silent token refresh in API layer. Clear UX for re-auth if needed. |

---

## 14. Out of Scope (v1)

- Multi-user / team access
- Email or calendar integration (auto-detecting last contact)
- Time tracking (start/stop timers)
- Actual file upload/storage (using Notion links only)
- Invoicing generation (this is a dashboard, not an invoicing tool)
- Stripe/payment processing integration
- White-labeling or client-facing portal

---

## 15. Success Metrics

| Metric | Target |
|--------|--------|
| Daily active usage | Bill opens the app at least once per day |
| Invoice reminder effectiveness | Zero missed invoices after launch |
| Client contact freshness | No active client goes > 14 days without contact |
| Task completion rate | Overdue tasks reduced by 50% vs. current Notion workflow |
| Time to find info | Client details accessible in < 3 taps from home screen |

---

## 16. Resolved Decisions

| Question | Decision |
|----------|----------|
| Activity Log structure | Restructure into a standalone DB with Client relation |
| Invoice tracking | Individual invoice records in a new Invoices DB |
| Notification delivery | Both push notifications AND in-app notification center |
| Cost tracking | Line-item Expenses DB with shared cost splitting across clients |

## 17. Additional Resolved Decisions

| Question | Decision |
|----------|----------|
| Activity Log migration | One-time migration script to move inline entries to standalone DB |
| Invoice auto-generation | Auto-create next invoice as "Draft" when current one is marked Paid (tracking only — real invoicing happens in Wave) |
| Primary phone OS | iOS (prioritize iPhone testing + Apple Push Notifications) |
| Invoicing tool | Wave is the actual invoicing tool. BusinessDash tracks/mirrors invoice status for reminders and financial dashboards. |
