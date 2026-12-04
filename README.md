# StockFlow — Inventory, in flow

A modern, responsive inventory and order management workspace built with **HTML5, CSS3, vanilla JavaScript (ES modules), and LocalStorage**. No frontend framework, backend, build step, CDN, external font, or production credential is needed.

> This is a fictional, single-admin assessment project. It intentionally uses browser persistence rather than a server. Customer identities and email addresses in the demo are fictional.

![StockFlow dashboard](screenshots/dashboard-desktop.png)

## Quick start

### Option A — Python (no npm installation required)

From the project folder:

```bash
python3 -m http.server 3000 --bind 0.0.0.0
```

Open **http://localhost:3000**. Windows users may use `python` instead of `python3`.

### Option B — npm convenience command

Requires Python 3 and Node.js 20+:

```bash
npm start
```

The app runs without `npm install`. Development dependencies are only needed for browser tests and formatting. Do **not** open `index.html` by double-clicking: ES modules require an HTTP(S) origin. In production, use HTTPS; `crypto.randomUUID()` requires a secure context (localhost also works).

## Features

| Module       | Working functionality                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Overview     | Dynamic product/order counts, completed revenue, inclusive low-stock alerts, seven/thirty-day revenue chart, inventory health, recent orders, top sellers                      |
| Products     | Create, edit, delete/archive, unique case-insensitive SKU validation, search, category filter, price/stock/name sorting, pagination                                            |
| Inventory    | Current stock, add/remove with mandatory reason, editable thresholds, low/out-of-stock status, per-product movement history with running balance                               |
| Orders       | Multi-item order creation, customer validation, captured prices/names, details, search, status tabs, sorting, progression, confirmed cancellation                              |
| Activity log | Product changes, stock adjustments, order creation, transitions and cancellations, with descriptions and timestamps; search, filters, pagination                               |
| Reports      | Completed-sales product ranking, order-status breakdown, inventory value, average completed order value, CSV exports                                                           |
| UX           | Desktop/tablet/mobile layouts, mobile navigation, native accessible dialogs, keyboard shortcut `Ctrl/Cmd+K`, loading/empty states, field errors, success toasts, confirmations |
| Bonuses      | Low-stock notification center, CSV product import, CSV reports, persistent dark mode                                                                                           |

The first visit seeds **12 products and 12 orders**. The seed is generated through the same business layer as the app, so all stock history reconciles. Refreshing does not reseed existing data.

### Try this workflow

1. **Products → Add product**: enter a unique SKU, price, opening stock and threshold.
2. **Inventory → Adjust stock**: remove more than available; the app rejects it without changing anything. Add a delivery and open the clock/history button.
3. **Create order**: enter fictional customer details and one or more items. Check the reduced inventory.
4. Open the order and **Cancel order**. Confirm, then check that stock is restored and cancellation controls disappear.
5. Create another order and move it to **Completed**. Dashboard revenue and bestsellers update immediately.
6. Open **Activity log** to inspect timestamped changes. Export CSVs from Products, Inventory, Orders, Activity or Reports.
7. Switch themes or resize the browser, then refresh to verify persistence.

## Business rules and explicit decisions

- **Quantities:** whole, non-negative stock; strictly positive whole order/adjustment quantities. Form/API inputs are bounded. A removal cannot push stock below zero.
- **Prices:** validated to at most two decimal places, converted into **integer cents**, and stored in cents. All monetary UI values use **USD**. No taxes, discounts, shipping, payments or currency conversion are modeled.
- **Order reservation:** quantities for duplicate product lines are merged **before** checking availability. Every line must pass before any stock is changed. A failing line leaves orders, stock, history and logs unchanged.
- **Order history:** line items snapshot product name, SKU and unit price. Editing a catalog price/name does not rewrite past orders.
- **Cancellation:** only active orders can cancel. Restoring stock and changing status occur in the same transaction. Repeating the same cancellation is a no-op with no extra movement or activity.
- **Statuses:**

  ```text
  Pending ───────→ Processing ───────→ Completed
     │                  │
     ├────→ Completed   └────→ Cancelled
     └────→ Cancelled
  ```

  Completed and Cancelled are terminal. Processing cannot return to Pending. This is deliberately stricter than the minimum requirement: completed orders cannot be cancelled, since returns/refunds are not modeled.

- **Product deletion:** a destructive confirmation is required. Products referenced by Pending/Processing orders cannot be deleted until those orders are resolved. Other deletions archive the product from the active catalog while retaining stock/order/audit history. Archived SKUs cannot be reused. There is no restore-product UI.
- **Low stock:** `stock <= threshold`, including zero. The dashboard alert total includes out-of-stock products; the inventory-health donut separates positive low stock from zero-stock products.
- **Revenue/top sellers:** completed orders only, across all time. Cancelled, Pending and Processing orders are excluded. The revenue chart groups completed revenue by **order creation date**, not completion date, using the viewer's local calendar days.
- **Inventory value:** current active stock × current retail price; **not** cost, gross profit or accounting valuation.
- **Exports:** each module exports its entire dataset, not just the current filtered page. Product/Inventory CSVs can be imported as a catalog into a fresh workspace if SKUs are unique.

## Data and persistence

The state is one versioned JSON document under `stockflow.v1`; theme preference uses `stockflow.theme`.

```text
{
  version: 1,
  products:   [{ id, name, sku, category, price, stock, threshold, archived, createdAt }],
  orders:     [{ id, number, customer, items, status, total, createdAt, updatedAt }],
  movements:  [{ id, productId, delta, balance, reason, reference, createdAt }],
  activities: [{ id, type, description, createdAt }]
}
```

The store clones state, validates and mutates the draft, validates the result, then persists it **before** publishing it to the UI. A validation/quota failure leaves the previous state intact. Store readers receive clones so UI code cannot mutate domain data accidentally.

Opening a second tab is supported with an **optimistic stale-tab check**, not a distributed database lock. A storage event asks the stale tab to reload, and a stale write is rejected. LocalStorage offers no cross-tab compare-and-swap: two genuinely simultaneous writes are still a known limitation. Use one active editing tab.

Malformed saved state opens a non-destructive recovery screen, with download and confirmed reset options. It is not silently replaced by demo data.

### Start again / clear demo data

Export anything you need first. In the browser developer console for this app's origin:

```js
localStorage.removeItem("stockflow.v1");
location.reload(); // recreates fictional demo data
```

For a genuinely empty catalog instead:

```js
localStorage.setItem(
  "stockflow.v1",
  JSON.stringify({
    version: 1,
    products: [],
    orders: [],
    movements: [],
    activities: [],
  }),
);
location.reload();
```

**Clearing site data or using another origin/device starts another workspace.** CSV exports are reports/catalog transfers, not complete order-history backups. There is no full backup restore workflow.

## CSV import

Products → Import → download the example, or create a UTF-8 `.csv` file:

```csv
name,sku,category,price,stock,threshold
Travel Pouch,NEW-001,Accessories,19.50,25,5
"Coffee Mug, Large",NEW-002,Home & Living,24.00,30,8
```

- Required columns can be reordered; extra uniquely named columns are ignored.
- Maximum 2 MB / 2,000 products per import.
- Quoted commas, escaped quotes, CRLF, UTF-8 BOMs and quoted newlines are supported.
- Adds products only; does not overwrite existing SKUs.
- Duplicate SKU or invalid row rejects the **whole** import without partial changes.
- Exported text cells beginning with spreadsheet formula characters are prefixed with an apostrophe. Such protected fields may retain that apostrophe on reimport.

## Test and verification

Requires Node.js 20+. Pure business tests have **no third-party dependency**:

```bash
npm test
```

Browser tests and reproducible screenshots:

```bash
npm ci
npx playwright install --with-deps chromium
npm run test:e2e -- --workers=2
```

The Playwright configuration starts a Python HTTP server if one is not already running on port 3000. Linux browser dependency installation can require elevated permissions. Browser tests use fresh LocalStorage contexts and do not alter your own browser's data.

See [TESTING.md](TESTING.md) for actual run results, coverage and limitations.

Formatting:

```bash
npm run format:check
npm run format
```

## Project structure

```text
stockflow/
├── index.html                 # App entry, initial loading state, local theme bootstrap
├── styles.css                 # Responsive design system and dark theme
├── js/
│   ├── app.js                 # DOM rendering, routing, dialogs, forms, CSV UI
│   ├── store.js               # Validations, transactions, order/inventory rules, analytics, CSV
│   └── seed.js                # Fictional demo generation via domain methods
├── tests/
│   ├── store.test.js          # Node domain tests
│   └── browser/app.spec.js    # Playwright end-to-end tests and screenshots
├── screenshots/               # Desktop, mobile, dark and module screenshots
├── playwright.config.js
├── package.json
├── package-lock.json
├── AI_USAGE.md                # Honest AI assistance and correction log
├── TESTING.md
└── README.md
```

## Git and publishing

A local Git repository was initialized and commits were made during implementation. **No remote GitHub repository or permanent public deployment was created in this session.** The live Arena preview is temporary and is not a submission deployment.

If you downloaded the ZIP, its source archive excludes `.git` and installed dependencies. Create a new empty GitHub repository using your account, then run these commands from the extracted project folder (replace the example remote with your own repository URL):

```bash
git init -b main
git add .
git commit -m "Build StockFlow inventory and order management system"
git remote add origin https://github.com/YOUR-USERNAME/stockflow.git
git push -u origin main
```

If working from the existing workspace Git repository, skip `git init` and the initial commit; add your own remote and push. Never commit credentials or `node_modules`.

### Deploy with GitHub Pages (no build required)

1. Push the project to your repository.
2. Open **Settings → Pages**.
3. Source: **Deploy from a branch**; branch: **main**; folder: **/ (root)**.
4. Save, wait for deployment, and open the URL **shown by GitHub**.
5. Test product creation, a refresh, order reservation and cancellation on that deployed origin.
6. Put the actual repository and deployment links in your submission. Do not submit an unverified example URL.

All assets use relative paths, so a repository subpath works. Hash routes require no server-side rewrites. `.nojekyll` is included. Any HTTPS static host can serve these same files; publish the folder containing `index.html`, `styles.css` and `js/` with no framework preset or build command.

## Screenshots

- [Overview / desktop](screenshots/dashboard-desktop.png)
- [Overview / mobile](screenshots/dashboard-mobile.png)
- [Overview / tablet](screenshots/dashboard-tablet.png)
- [Overview / dark theme](screenshots/dashboard-dark.png)
- [Products](screenshots/products-desktop.png)
- [Inventory](screenshots/inventory-desktop.png)
- [Orders](screenshots/orders-desktop.png)
- [Activity log](screenshots/activity-desktop.png)
- [Reports](screenshots/reports-desktop.png)

## Security, scope and interview preparation

- Escapes user-provided text before HTML rendering. Includes an XSS regression browser test.
- No network calls or external assets are required by the app. No real customer data or production credentials.
- No authentication, encryption, backend API, payments or role enforcement; the admin profile is a fictional UI identity.
- LocalStorage is readable/editable by the browser user. This is not a tamper-proof audit trail or a production multi-user inventory system.
- Array filtering and full-state persistence are intentionally simple for assessment-sized datasets; huge histories would require a database/indexing strategy.
- Modern browsers with ES modules, `structuredClone`, `crypto.randomUUID`, native `<dialog>` and CSS `:has()` are required. Automated browser validation was Chromium only, not every browser.
- Before submitting, read the business layer, rerun tests, make your own meaningful improvements, and accurately update [AI_USAGE.md](AI_USAGE.md). Be prepared to explain draft transactions, integer cents, snapshots, cancellation idempotency, soft deletion and LocalStorage limitations. No claim is made that the candidate has already reviewed or understood the generated code.
