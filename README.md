# Finora | Bank CRM

A MERN demonstration for a single retail branch. React and Vite build the UI, Express serves it and the REST API on one port, and Mongoose persists data to MongoDB. Local fonts, responsive layouts, light and dark themes. Use fictional data only.

## First run on Windows, macOS or Linux

1. Install Node.js 24 LTS with npm. Extract the ZIP to a writable folder outside cloud sync. Open the Finora folder containing package.json in a terminal.
2. Run the following two commands. No separate frontend command or MongoDB installation is needed on supported machines.

```sh
npm ci
npm run dev
```

3. Wait for “Finora ready” and open http://127.0.0.1:4000 in a browser. Keep the terminal open. The first run needs internet for npm and the MongoDB 7.0.24 binary. A first download can take a few minutes. The local MongoDB process binds to loopback and uses .data in this folder. Stop with Ctrl+C and use npm start for subsequent runs. After editing the frontend, stop and run npm run dev again. It rebuilds the client before starting Express.
4. Use a demo button or the logins below. Local demo mode requires NODE_ENV other than production and no MONGO_URI. No .env file is required.

| Role | Email | Local password |
|---|---|---|
| Admin | admin@finora.test | Finora@123 |
| Employee | employee@finora.test | Finora@123 |
| Customer | customer@finora.test | Finora@123 |

The database is seeded once with 24 customers. The employee Priya manages Aditi, the demo customer. The first day's appointments use the date the database was created. Go to Tasks → All tasks to find older ones. If you need a clean demo, stop the process and move .data to a backup location outside the repository. The next launch initializes a new database. Local passwords changed via Settings replace the seeded password. A local password recovery request prints a 15-minute code to the running server terminal.

## Walkthrough

- Admin → Customers → select Aditi → Customer 360°. Open linked accounts, KYC, loans, tickets, tasks and interactions. Internal notes are staff-only. Edit a customer to assign an active employee. Loan, KYC and complaint queues follow the customer assignment. Separate ticket owners are not modeled.
- Employees are created by the admin. To create a login for an existing customer, use Create portal login in customer details and set an initial password. Ask the user to change it in Settings. Registration creates a new customer only. Unassigned registrations need an admin to assign an employee.
- Leads → New lead → set email and a follow-up date. Open the card and update its status. Converted links the customer by email or creates a new one, and transfers tasks. The board uses status menus. Switch to List for search, sorting and pagination.
- Tasks → My workday → choose an appointment → review history or log an interaction. Use Manage task to complete it or edit its due date. All tasks includes an overdue filter. Tasks should match their customer or lead owner.
- Customer → Loans → EMI calculator or New loan application. Staff move applications to Under review. Only an admin can approve or reject after review. Staff can request documents. Customers can resubmit them. All outcomes are simulated.
- Customer → KYC → submit a dummy PDF, JPEG or PNG under 2 MB. Staff can verify or request changes. Demo seed records show example statuses without real attachments. Uploaded files are stored in MongoDB and require authorized access.
- Complaints → new ticket → replies → In progress → Resolved with remarks → customer can reopen or close with a rating. Unresolved tickets older than 72 hours are flagged. Notifications refresh on navigation after a save or every 30 seconds while the page is visible.
- Reports include filters, monthly growth, distributions, conversion and resolution percentages, ratings and employee CSVs. Date filters use creation dates. Conversion and approval rates use all leads and all applications respectively. The activity log shows the latest 150 record changes.

## Verification

```sh
npm test
npm run build
```

Tests start an isolated temporary MongoDB, even if MONGO_URI is set. They cover access restrictions, lead conversion, approval roles, KYC and complaint feedback. Test with development environment settings.

## GitHub

Create an empty repository under your account. Run the following inside Finora, replacing the remote URL first. Inspect the staged list. Never commit .env, .data, node_modules, uploaded data or credentials.

```sh
git init
git add .
git status --short
git commit -m "Build Finora bank CRM"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/finora-crm.git
git push -u origin main
```

## Deploy a demo

Use a single Node web service such as Render, connected to the repository root. A Dockerfile is also included. Use Node 24, build command `npm ci && npm run build`, start command `npm start`, health path `/api/mode`. Use HTTPS. The host can supply PORT. A separate static frontend is unnecessary.

Create a dedicated MongoDB Atlas database and a database user scoped to it. Permit the hosting service's outbound addresses in the database network settings. Set these variables in the host's secret settings before the first launch.

| Variable | Value |
|---|---|
| NODE_ENV | production |
| MONGO_URI | Your MongoDB connection URI including the /finora database name |
| JWT_SECRET | Generate once with the command below and keep private |
| ADMIN_EMAIL | Email for the initial administrator |
| ADMIN_PASSWORD | A unique long password, 10–72 bytes |
| SMTP_URL, MAIL_FROM | Optional mail transport and sender for password resets |

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

A fresh external database starts with only the admin. Demo logins are disabled. Initial credentials are used only when there is no admin. Use Settings to change passwords. Password reset outside local demo requires SMTP. Production cookies require HTTPS. Do not use the Dockerfile to expose the local demo credentials.

## Troubleshooting and limits

- If automatic MongoDB download fails, use an installed compatible mongod via MONGOMS_SYSTEM_BINARY in .env, or set MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD and JWT_SECRET for an existing dedicated database. External databases never receive sample users. For an occupied port set PORT=4100 in .env.
- The login expires after eight hours. Local restarts invalidate sessions unless JWT_SECRET is set. Rate limiting uses the incoming IP. Configure trusted proxy handling for your specific hosting environment before wider access.
- This is an educational project. No real banking, money transfers, identity verification, credit decisions or external messaging campaigns. Do not enter actual customer data, credentials or identification documents. Account transactions are read-only examples. The UI loads accessible records in memory and paginates locally. Registration is open, uploads are not malware-scanned, and multi-record changes are not transactional. Use a private demo environment. A public banking product needs additional controls, independent security review and compliance work.
