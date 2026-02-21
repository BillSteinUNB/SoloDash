# BusinessDash — Sequential Build Prompts

Send these prompts **one at a time, in order**. Wait for each to complete before sending the next. Each prompt builds on what was created in the previous step.

---

## Prompt 1: Project Scaffold + Navigation

```
Create a React Native app using Expo (TypeScript) called "BusinessDash". This is a mobile-first business dashboard for a solo web development agency.

Set up the project with:
- Expo Router for file-based navigation
- Bottom tab navigation with 5 tabs: Home, Clients, Tasks, Finance, More
- Use a clean, modern dark theme (dark background, white/gray text, accent color: #3B82F6 blue)
- Install and configure: expo-router, @expo/vector-icons, react-native-safe-area-context, react-native-screens
- Each tab should have a placeholder screen with the tab name centered

The tab bar should use icons:
- Home: house icon
- Clients: people/users icon
- Tasks: checkmark/list icon
- Finance: dollar/chart icon
- More: three dots/menu icon

Keep it simple — just the navigation shell with placeholder screens for now.
```

---

## Prompt 2: Notion API Backend

```
Add a backend API layer to the project using Vercel Serverless Functions (TypeScript). Create an /api directory at the project root.

Install @notionhq/client.

Create these API routes:

1. /api/clients — GET: Fetches all pages from a Notion database (database ID will come from env var NOTION_CLIENTS_DB). Return each client's properties: Name, Status, Contact Name, Contact Email, Contact Phone, Services, Billing Model, Invoice Cycle, Invoice Amount, Monthly Revenue, Next Invoice date, Last Contacted date, Notes. Transform Notion's response format into clean JSON.

2. /api/tasks — GET: Fetches all pages from Notion Tasks database (NOTION_TASKS_DB env). Return: Task name, Client relation, Project relation, Status, Priority, Due Date, Time Estimate, Notes.

3. /api/projects — GET: Fetches all pages from Notion Projects database (NOTION_PROJECTS_DB env). Return: Project Name, Client relation, Status, Type, Priority, Budget, Hours Estimated, Hours Spent, Paid, Deadline, Description, Notes.

4. /api/docs — GET: Fetches all pages from Notion Client Docs database (NOTION_DOCS_DB env). Return: Document name, Client relation, Doc Type, Status, Tags, File Link, NotebookLM Link, Notes, Created date.

Add a shared /api/lib/notion.ts helper that initializes the Notion client using NOTION_API_KEY env var, and has a generic function to query a database and transform properties.

Create a .env.example with all required env vars:
NOTION_API_KEY, NOTION_CLIENTS_DB, NOTION_TASKS_DB, NOTION_PROJECTS_DB, NOTION_DOCS_DB

All monetary values are in CAD.
```

---

## Prompt 3: Data Hooks + Client List Screen

```
Create a data fetching layer and build out the Clients screen.

1. Create a /hooks directory with custom hooks using fetch (or install and use @tanstack/react-query for caching):
   - useClients() — fetches from /api/clients, returns { clients, loading, error, refetch }
   - useTasks() — fetches from /api/tasks
   - useProjects() — fetches from /api/projects
   - useDocs() — fetches from /api/docs

2. Build the Clients tab screen as a list:
   - Searchable by client name (search bar at top)
   - Filterable by Status: All, Active, Paused, Completed, Lead (horizontal pill filters)
   - Each client card shows:
     - Client name (bold)
     - Status badge (color-coded: green=Active, yellow=Paused, blue=Completed, gray=Lead)
     - Services as small tags
     - Monthly Revenue (formatted as CAD, e.g., "$100/mo")
     - Last Contacted date with a staleness indicator:
       - Green dot: contacted within 7 days
       - Yellow dot: 7-14 days ago
       - Red dot: 14+ days ago
   - Pull-to-refresh support
   - Sort options: Name (A-Z), Revenue (high to low), Last Contacted (oldest first)

Keep the dark theme. Cards should have subtle borders or elevated backgrounds.
```

---

## Prompt 4: Client Detail Screen

```
Create a Client Detail screen that opens when tapping a client card from the list. Use a stack navigator nested inside the Clients tab.

The detail screen has scrollable sections:

**Header:**
- Client name (large), status badge
- Contact name underneath
- Row of quick-action icon buttons: Email (opens mailto), Call (opens tel:), SMS (opens sms:). Only show buttons where contact info exists.
- "Mark Contacted" button that will later call the API to update Last Contacted to today

**Financial Summary Card:**
- Billing Model, Invoice Cycle
- Monthly Revenue (large number)
- Next Invoice: date + amount
- (Placeholder for "Allocated Costs" and "Net Margin" — will be filled in later when Expenses DB is built)

**Tasks Section:**
- List of tasks related to this client (filter from useTasks where client matches)
- Show task name, status badge, priority badge, due date
- "Add Task" button (placeholder action for now)

**Activity Log Section:**
- Placeholder with "No activity log entries yet" message
- "Add Entry" button (placeholder for now)
- Note: Activity Log DB will be created in a later prompt

**Documents Section:**
- List of related documents from Client Docs
- Each shows: Document name, Doc Type badge, Status badge
- Tap opens the File Link URL in the device browser

**Projects Section:**
- Related projects with: Project Name, Status, Type, Budget, progress bar showing Hours Spent / Hours Estimated

**Notes Section:**
- Display client notes as text
- "Edit" button (placeholder for now)

Use collapsible/accordion sections so the screen isn't overwhelming. Default expanded: Financial Summary, Tasks. Default collapsed: Documents, Projects, Notes.
```

---

## Prompt 5: Home Dashboard Screen

```
Build the Home (Dashboard) tab screen. This is the first thing the user sees — an at-a-glance business health overview.

Use the existing data hooks (useClients, useTasks, useProjects).

**Top Row — Key Metrics (horizontal scroll or 2x2 grid of cards):**
- MRR: Sum of Monthly Revenue across all Active clients. Large number, formatted as "$X,XXX/mo" CAD
- Active Clients: Count of clients with Status = Active
- Overdue Tasks: Count of tasks where Due Date < today AND Status ≠ Done
- Upcoming Invoices: Count of invoices due within next 14 days

**Upcoming Invoices Section:**
- List of clients where Next Invoice date is within the next 14 days
- Each row: Client name, amount, date, days until due
- Sorted by soonest first
- Tapping a row navigates to that client's detail screen

**Overdue Tasks Section:**
- Tasks where Due Date is in the past and Status ≠ Done
- Each row: Task name, client name, how many days overdue, priority badge
- Tapping navigates to task detail (or client detail for now)

**Today's Tasks Section:**
- Tasks due today or with Status = In Progress
- Each row: Task name, client name, priority badge

**Stale Clients Section:**
- Clients where Last Contacted > 14 days ago
- Each row: Client name, "Last contacted X days ago"
- Tapping navigates to client detail

All sections should be compact cards/lists. Show a "See all" link if there are more than 3 items in a section. Pull-to-refresh to reload all data.
```

---

## Prompt 6: Tasks Screen + Task CRUD

```
Build the Tasks tab screen with full create/read/update functionality.

**Task List View:**
- Default: flat list of all tasks sorted by due date (soonest first)
- Group-by toggle: None (default), By Client, By Project
- Filters (horizontal pills): All, To Do, In Progress, Blocked, Done
- Priority filter: All, Urgent, High, Medium, Low
- Each task row shows: Task name, client name, due date, priority badge (color-coded), status badge
- Swipe right on a task to mark it "Done" (with haptic feedback)

**Add Task (modal/bottom sheet):**
- Task name (required)
- Client picker (dropdown from client list)
- Project picker (dropdown, filtered by selected client)
- Priority selector: Urgent, High, Medium, Low
- Due Date picker
- Time Estimate (number input, hours)
- Notes (text input)
- "Create" button

**Add the write API routes:**

1. POST /api/tasks — Creates a new page in the Notion Tasks database with all provided properties
2. PATCH /api/tasks/[id] — Updates a task's properties (accepts partial updates). The [id] is the Notion page ID.
3. PATCH /api/clients/[id] — Updates a client's properties (for "Mark Contacted" — sets Last Contacted to today)

Wire up:
- "Add Task" button on Tasks screen and Client Detail screen both open the add task modal
- Swipe-to-complete on task list calls PATCH to update status to "Done"
- "Mark Contacted" button on Client Detail calls PATCH to update Last Contacted
```

---

## Prompt 7: Activity Log + Invoices + Expenses API

```
Add three new Notion database API routes for the new databases we need to create in Notion. These databases don't exist yet in Notion — the API routes are being prepared for when they do.

Add env vars to .env.example: NOTION_ACTIVITY_LOG_DB, NOTION_INVOICES_DB, NOTION_EXPENSES_DB

**1. Activity Log API (/api/activity-log):**
- GET: Fetch all entries. Properties: Entry (title), Client (relation), Date, Tags (multi-select: Dev, SEO, Content, Design, Support, Admin, Meeting), Hours (number), Notes (text)
- GET with ?clientId=xxx: Filter entries by client
- POST: Create new entry

**2. Invoices API (/api/invoices):**
- GET: Fetch all invoices. Properties: Invoice (title), Client (relation), Amount (number, CAD), Status (select: Draft, Sent, Paid, Overdue, Cancelled), Due Date, Sent Date, Paid Date, Invoice Cycle (select: Monthly, Quarterly, Annually, One-time), Notes
- GET with ?clientId=xxx: Filter by client
- POST: Create new invoice
- PATCH /api/invoices/[id]: Update invoice (for marking sent/paid)
  - When status is changed to "Paid": auto-create the next invoice as "Draft" based on the client's invoice cycle (monthly = +1 month, quarterly = +3 months, annually = +12 months, one-time = no auto-create). Set the new invoice's Due Date accordingly.

**3. Expenses API (/api/expenses):**
- GET: Fetch all expenses. Properties: Expense (title), Total Cost (number, CAD), Clients (relation, multi), Split Type (select: Even Split, Custom, Full), Category (select: Hosting, Software, Domain, Tooling, Other), Recurring (checkbox), Notes
- POST: Create new expense
- PATCH /api/expenses/[id]: Update expense
- DELETE /api/expenses/[id]: Delete expense

Add a helper function calculateClientExpenses(clientId, expenses) that:
- Finds all expenses where the client is linked
- For "Even Split": divides Total Cost by number of linked clients
- For "Full": assigns the entire Total Cost
- Returns the total allocated cost for that client
```

---

## Prompt 8: Activity Log UI + Client Detail Integration

```
Build the Activity Log UI and integrate it into the Client Detail screen.

**Activity Log on Client Detail screen (replace the placeholder):**
- Chronological list of activity entries for this client (most recent first)
- Each entry shows: Date, Entry title, Tags as small colored pills, Hours (if logged)
- Tapping an entry expands to show full Notes

**Add Activity Log Entry (bottom sheet modal):**
- Entry description (required, text input)
- Date picker (defaults to today)
- Tags multi-select: Dev, SEO, Content, Design, Support, Admin, Meeting
- Hours (optional number input)
- Notes (optional text area)
- "Log Entry" button — calls POST /api/activity-log with the client pre-selected

Also add a hook: useActivityLog(clientId?) that fetches from /api/activity-log, optionally filtered by client.

Wire it up:
- Client Detail "Add Entry" button opens the modal
- After creating, refresh the activity log list
- Show total hours logged for this client at the top of the section
```

---

## Prompt 9: Financials Screen

```
Build the Finance tab screen — the financial command center.

**Top Metrics Row (cards):**
- Total MRR: Sum of Monthly Revenue for all Active clients
- Total Monthly Costs: Sum of all allocated expenses across all clients (using calculateClientExpenses logic)
- Net Margin: MRR minus Total Costs
- Outstanding Invoices: Count of invoices with Status = Sent (not yet paid)

**MRR Breakdown Section:**
- Table/list of all Active clients showing:
  - Client Name
  - Monthly Revenue
  - Allocated Costs (calculated from Expenses DB)
  - Net Margin (Revenue - Costs)
  - Color indicator: green if positive margin, red if negative
- Sorted by revenue high to low

**Invoice Tracker Section:**
- Tabs/filters: Upcoming, Overdue, Paid History
- Upcoming: Invoices with Status = Draft or Sent, Due Date in the future. Show client, amount, due date, days until due.
- Overdue: Invoices where Due Date < today and Status ≠ Paid/Cancelled. Show client, amount, days overdue. Red styling.
- Paid History: Recently paid invoices. Show client, amount, paid date.
- Each invoice row has quick actions: "Mark Sent" (if Draft), "Mark Paid" (if Sent)
- Marking Paid triggers the auto-create next invoice logic from the API

**Expenses Section:**
- List of all expenses from the Expenses DB
- Each row: Expense name, Total Cost, Category badge, number of clients it's split across, Recurring indicator
- "Add Expense" button opens a bottom sheet:
  - Expense name
  - Total Cost (number input)
  - Category picker: Hosting, Software, Domain, Tooling, Other
  - Client multi-picker (select which clients this expense covers)
  - Split Type: Even Split or Full
  - Recurring checkbox
  - Notes
- Tap existing expense to edit or delete

Use the hooks: useInvoices(), useExpenses() — create these similar to the other hooks.
```

---

## Prompt 10: More Tab (Projects, Documents, Settings)

```
Build the "More" tab as a menu that links to sub-screens: Projects, Documents, and Settings.

**More Tab Menu:**
- Simple list with icons: Projects, Documents, Settings
- Each navigates to a nested stack screen

**Projects Screen:**
- List of all projects from useProjects()
- Filters: Status (Not Started, In Progress, On Hold, In Review, Completed), Type, Client
- Each project card shows:
  - Project Name, Client name
  - Status badge, Type badge, Priority badge
  - Budget (formatted CAD)
  - Hours progress bar: "X of Y hours" with a visual bar (Hours Spent / Hours Estimated)
  - Deadline date (red if past due)
- Tap to open Project Detail:
  - All project info displayed
  - Related tasks for this project (filtered from Tasks DB)
  - "Update Hours" button: number input to update Hours Spent via PATCH /api/projects/[id]
  - "Update Status" button: picker to change project status

Add PATCH /api/projects/[id] API route for updating project properties.

**Documents Screen:**
- List of all documents from useDocs()
- Filters: Client, Doc Type, Status, Tags
- Search bar for document name
- Each row: Document name, Client name, Doc Type badge, Status badge, date
- Tapping opens the File Link URL in the device browser
- "Add Document" button (bottom sheet):
  - Document name, Client picker, Doc Type picker, Status picker, Tags multi-select, File Link URL input, Notes
  - Calls POST /api/docs to create in Notion

Add POST /api/docs API route.

**Settings Screen (placeholder for now):**
- App version display
- "Notification Preferences" (placeholder)
- "Sign Out" (placeholder)
- "About" section
```

---

## Prompt 11: Notion OAuth Authentication

```
Add Notion OAuth 2.0 authentication to the app.

**Auth Flow:**
1. App shows a login screen with "Sign in with Notion" button on first launch
2. Button opens Notion OAuth URL in an in-app browser (expo-auth-session or expo-web-browser)
3. Notion redirects back to the app with an authorization code
4. App sends the code to a backend endpoint that exchanges it for an access token
5. Token is stored securely using expo-secure-store
6. All subsequent API calls include the token

**Backend routes:**
- GET /api/auth/url — Returns the Notion OAuth authorization URL (uses NOTION_OAUTH_CLIENT_ID, NOTION_REDIRECT_URI env vars)
- POST /api/auth/callback — Receives the authorization code, exchanges it for an access token using Notion's token endpoint (uses NOTION_OAUTH_CLIENT_SECRET), returns the token
- All other /api routes should now read the Authorization header and use that token instead of the env var NOTION_API_KEY

**Frontend:**
- Create an AuthContext provider that wraps the app
- Checks expo-secure-store for an existing token on launch
- If no token: show login screen
- If token exists: show the main app
- Add token to all fetch calls via the context
- "Sign Out" in Settings clears the token and returns to login screen

Add to .env.example: NOTION_OAUTH_CLIENT_ID, NOTION_OAUTH_CLIENT_SECRET, NOTION_REDIRECT_URI

The login screen should have the app name "BusinessDash" in large text, a brief tagline "Your business at a glance", and the Notion sign-in button.
```

---

## Prompt 12: Push Notifications + In-App Notification Center

```
Add push notifications and an in-app notification center.

**Push Notification Setup:**
- Install expo-notifications and expo-device
- On app launch (after auth), register for push notifications and get the Expo push token
- Send the push token to a new endpoint: POST /api/notifications/register (stores the token — for now just save it as an env var or in a simple JSON file on Vercel, since this is single-user)

**Vercel Cron Jobs (vercel.json + API routes):**
Create a cron job that runs daily at 8:00 AM (America/Moncton timezone):

Route: GET /api/cron/daily-check (secured with CRON_SECRET env var)

This route checks:
1. Invoices due within 3 days → send push: "Invoice for [Client] ($[Amount]) is due in [N] days"
2. Invoices overdue (Due Date < today, Status = Sent) → send push: "[Client] invoice ($[Amount]) is overdue"
3. Tasks overdue (Due Date < today, Status ≠ Done) → send push: "[Task] for [Client] is past due"
4. Tasks due tomorrow with Priority Urgent or High → send push: "[Task] (High Priority) is due tomorrow"
5. Stale clients (Last Contacted > 14 days, Status = Active) → send push: "You haven't contacted [Client] in [N] days"

Use Expo's push notification API (expo-server-sdk or direct HTTP to https://exp.host/--/api/v2/push/send) to send notifications.

**In-App Notification Center:**
- Bell icon in the top-right of the Home screen header
- Badge count showing unread notifications
- Tapping opens a full-screen notification feed
- Each notification shows: icon (by type), message, timestamp, read/unread state
- Tapping a notification navigates to the relevant screen (client detail, task, finance) and marks it as read
- Store notifications locally using AsyncStorage (array of notification objects)
- Notifications from push are also saved to the local feed via a notification listener

**Settings > Notification Preferences:**
- Toggles for each notification type: Invoice reminders, Overdue tasks, Stale clients, High-priority task alerts
- Staleness threshold slider (default: 14 days, range: 7-30)
- Invoice reminder lead time (default: 3 days, range: 1-7)
- Quiet hours: start time and end time pickers
- Save preferences to AsyncStorage, and send them to the cron job via a config endpoint or read from a config DB
```

---

## Prompt 13: Offline Support + Polish

```
Add offline support and final UI polish to the app.

**Offline Support:**
- Cache all fetched data to AsyncStorage (or expo-sqlite for better performance)
- When the app loads, show cached data immediately while fetching fresh data in the background
- When offline (use @react-native-community/netinfo to detect):
  - Show a subtle "Offline" banner at the top
  - All screens display cached data
  - Write operations (add task, log activity, update status) are queued in a local write queue (AsyncStorage)
  - When connectivity returns, process the write queue in order and sync

**Write Queue:**
- Store pending writes as an array of { endpoint, method, body, timestamp }
- On reconnect, process each write sequentially
- Show a small indicator: "Syncing X changes..." while processing
- If a write fails, keep it in the queue and show an error badge

**Pull-to-Refresh:**
- Ensure all list screens have pull-to-refresh that refetches from the API and updates the cache

**Background Refresh:**
- When the app is foregrounded, auto-refresh data if the last fetch was more than 15 minutes ago

**UI Polish:**
- Add a splash screen with the BusinessDash logo/name
- App icon (simple "BD" monogram on blue background)
- Loading skeletons on all screens while data loads (instead of spinners)
- Haptic feedback on key actions (mark done, mark contacted, mark paid)
- Smooth transitions between screens
- Empty states with helpful messages ("No overdue tasks — you're all caught up!")
- Error states with retry buttons
- Format all dates as relative when recent ("2 days ago", "Today", "Tomorrow") and absolute when further out ("Mar 15, 2026")

**Global Search (More tab > Search, or Home screen header):**
- Search bar that queries across clients, tasks, projects, and documents
- Results grouped by type
- Searches client names, task names, project names, document names, and notes fields
- Searches cached local data for instant results
```

---

## Done!

After all 13 prompts, you should have a fully functional BusinessDash app with:
- Notion-powered backend with full CRUD
- 5-tab mobile dashboard
- Client management with activity logs
- Financial tracking with invoice lifecycle and shared expense splitting
- Task management with CRUD and swipe-to-complete
- Push notifications + in-app notification center
- Notion OAuth authentication
- Offline support with write queue
- Polished UI with dark theme

**Next steps after building:**
1. Create the 3 new Notion databases (Activity Log, Invoices, Expenses) matching the schemas in the PRD
2. Run the Activity Log migration script
3. Set up Notion OAuth integration (create integration at https://www.notion.so/my-integrations)
4. Deploy API to Vercel and configure env vars
5. Test on iOS device via Expo Go or EAS Build
