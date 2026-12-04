import {
  createStore,
  analytics,
  money,
  STATUSES,
  STORAGE_KEY,
  parseCSV,
  toCSV,
} from "./store.js";
import { demoState } from "./seed.js";
const $ = (selector, root = document) => root.querySelector(selector);
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icons = {
  cube: '<path d="m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5M12 13v9M7.5 5.5l9 5"/>',
  dashboard:
    '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  products: '<path d="m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5M12 13v9"/>',
  inventory: '<path d="M3 9h18v12H3zM2 4h20v5H2zM9 13h6M8 4V2m8 2V2"/>',
  orders:
    '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2M9 10h6m-6 4h6m-6 4h4"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  reports: '<path d="M4 3v18h17M9 16v-5m5 5V6m5 10V9"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4m0 3v.1"/>',
  moon: '<path d="M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  warning: '<path d="m12 3 10 18H2zM12 9v5m0 3v.1"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  edit: '<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14z"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  filter: '<path d="M4 7h16M7 12h10m-7 5h4"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h2m4 0h2"/>',
  wallet:
    '<path d="M20 8V5H5a2 2 0 0 1 0-4h13v4M3 3v16a2 2 0 0 0 2 2h15V8H5a2 2 0 0 1-2-2m17 7h-5v4h5"/>',
  trend: '<path d="m3 17 6-6 4 4 8-10m-6 0h6v6"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 5 9 8 9-8"/>',
  headphones:
    '<path d="M4 14v-3a8 8 0 0 1 16 0v3M4 12H2v8h5v-8zm16 0h2v8h-5v-8z"/>',
  backpack:
    '<rect x="5" y="6" width="14" height="16" rx="4"/><path d="M9 6V3h6v3M8 14h8v5H8zM9 10h6M3 12v6m18-6v6"/>',
  cup: '<path d="M4 7h13v11a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zm13 1h2a3 3 0 0 1 0 6h-2M7 2v2m4-2v2m4-2v2"/>',
  keyboard:
    '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h2M5 12h1m3 0h1m3 0h1m3 0h2M7 16h10"/>',
  shirt: '<path d="m8 3-6 5 4 5 2-2v10h8V11l2 2 4-5-6-5a4 4 0 0 1-8 0Z"/>',
  lamp: '<path d="m8 3-4 11h16L16 3zM12 14v7m-5 0h10"/>',
  mouse:
    '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 2v7M6 10h12"/>',
  bag: '<path d="M4 7h16l1 15H3zM8 7V5a4 4 0 0 1 8 0v2"/>',
  bottle: '<path d="M9 2h6v5l3 4v11H6V11l3-4zM9 5h6M6 13h12"/>',
  book: '<path d="M5 3h15v18H5a3 3 0 0 1 0-6h15M5 3a3 3 0 0 0-3 3v12M8 7h8m-8 4h5"/>',
  glasses:
    '<circle cx="6" cy="14" r="4"/><circle cx="18" cy="14" r="4"/><path d="M10 13h4M2 14V6h3m17 8V6h-3"/>',
  box: '<path d="M3 8h18v13H3zM2 3h20v5H2zM9 12h6"/>',
};
const icon = (name, cls = "") =>
  `<svg class="icon ${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.cube}</svg>`;
const dateFormat = (d, options = {}) =>
  new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...options,
  });
const timeFormat = (d) =>
  new Date(d).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
const statusBadge = (status) =>
  `<span class="badge ${status.toLowerCase()}"><i></i>${esc(status)}</span>`;
const stockBadge = (p) =>
  p.stock === 0
    ? '<span class="badge cancelled"><i></i>Out of stock</span>'
    : p.stock <= p.threshold
      ? '<span class="badge pending"><i></i>Low stock</span>'
      : '<span class="badge completed"><i></i>In stock</span>';
const productIcon = (p) => {
  const sku = p.sku || "";
  const type =
    {
      AUD: "headphones",
      "BAG-002": "backpack",
      "HOM-003": "cup",
      "TEC-004": "keyboard",
      APP: "shirt",
      "HOM-006": "lamp",
      "TEC-007": "mouse",
      BAG: "bag",
      LIF: "bottle",
      STA: "book",
      ACC: "glasses",
    }[sku] ||
    Object.entries({
      AUD: "headphones",
      APP: "shirt",
      BAG: "bag",
      LIF: "bottle",
      STA: "book",
      ACC: "glasses",
    }).find(([prefix]) => sku.startsWith(prefix))?.[1] ||
    "box";
  const tone =
    {
      Electronics: "lilac",
      Accessories: "sand",
      "Home & Living": "mint",
      Apparel: "rose",
      Lifestyle: "blue",
      Stationery: "sand",
    }[p.category] || "mint";
  return `<span class="product-art ${tone}">${icon(type)}</span>`;
};
let store;
try {
  store = createStore({
    storage: localStorage,
    initial: localStorage.getItem(STORAGE_KEY) ? undefined : demoState(),
  });
} catch (error) {
  $("#app").innerHTML =
    `<main class="recovery"><div class="brand-mark">${icon("cube")}</div><h1>Your data needs attention</h1><p>StockFlow could not safely load your browser storage. Your existing data has not been replaced.</p><p class="form-error">${esc(error.message)}</p><button class="btn" id="recover-download">Download saved data</button> <button class="btn primary" id="recover-reset">Reset demo workspace</button><p>Storage must be enabled in your browser.</p></main>`;
  $("#recover-download").onclick = () => {
    try {
      download(
        "stockflow-recovery.json",
        localStorage.getItem(STORAGE_KEY) || "{}",
        "application/json",
      );
    } catch (e) {
      alert(e.message);
    }
  };
  $("#recover-reset").onclick = () => {
    if (confirm("Permanently remove saved StockFlow data and load the demo?")) {
      try {
        localStorage.removeItem(STORAGE_KEY);
        location.reload();
      } catch (e) {
        alert(e.message);
      }
    }
  };
}
const routes = [
  "dashboard",
  "products",
  "inventory",
  "orders",
  "activity",
  "reports",
];
let view = routes.includes(location.hash.slice(1))
  ? location.hash.slice(1)
  : "dashboard";
let filters = {
  search: "",
  category: "all",
  status: "all",
  sort: "newest",
  page: 1,
  range: "7",
};
let modal = null,
  orderDraft = { name: "", email: "", items: [] },
  menuOpen = false;
const navItems = [
  ["dashboard", "Overview"],
  ["products", "Products"],
  ["inventory", "Inventory"],
  ["orders", "Orders"],
  ["activity", "Activity log"],
  ["reports", "Reports"],
];
function shell() {
  $("#app").innerHTML =
    `<div class="app-shell"><div class="sidebar-overlay" data-action="menu"></div><aside class="sidebar" aria-label="Main navigation">
    <a class="brand" href="#dashboard"><span class="brand-mark">${icon("cube")}</span>Stock<span>Flow</span><span class="brand-dot">®</span></a>
    <button class="workspace" data-action="workspace"><span class="workspace-icon">S</span><span><strong>StockFlow workspace</strong><small>Demo store <i class="online-dot"></i></small></span>${icon("down")}</button>
    <div class="nav-label">WORKSPACE</div><nav>${navItems.map(([id, label], index) => `${index === 4 ? '<div class="nav-label nav-spacer">INSIGHTS</div>' : ""}<a href="#${id}" class="nav-item" data-nav="${id}">${icon(id)}<span>${label}</span>${id === "orders" ? '<span class="nav-count" id="pending-count"></span>' : ""}${id === "inventory" ? '<span class="nav-alert" id="inventory-dot"></span>' : ""}</a>`).join("")}</nav>
    <div class="sidebar-bottom"><div class="workspace-tip"><span class="tip-icon">${icon("products")}</span><strong>A little more organized.<br>A lot more in control.</strong><p>Your inventory, working for you.</p><button data-action="navigate" data-view="reports">Explore your reports ${icon("arrow")}</button></div><button class="bottom-link" data-action="help">${icon("help")}Help & getting started${icon("arrow")}</button><button class="profile" data-action="workspace"><span class="avatar admin">AM<span></span></span><span><strong>Alex Morgan</strong><small>Workspace admin</small></span>${icon("down")}</button></div>
    </aside><div class="main-wrap"><header class="topbar"><div class="topbar-left"><button class="icon-btn mobile-menu" data-action="menu" aria-label="Open navigation">${icon("menu")}</button><span class="breadcrumb">Workspace ${icon("chevron")} <strong id="crumb">Overview</strong></span></div><div class="topbar-right"><button class="global-search" data-action="global-search">${icon("search")}<span>Search anything…</span><kbd>⌘ K</kbd></button><span class="top-divider"></span><button class="icon-btn theme-toggle" data-action="theme" aria-label="Toggle color theme">${icon(document.documentElement.dataset.theme === "dark" ? "sun" : "moon")}</button><button class="icon-btn notification-btn" data-action="alerts" aria-label="View inventory alerts">${icon("bell")}<span id="notification-dot"></span></button><span class="avatar small-avatar">AM</span></div></header><main id="main" tabindex="-1"></main><footer class="page-footer"><span><i class="online-dot"></i> All changes saved locally</span><span>Made for a better workflow. <strong>StockFlow</strong></span></footer></div></div>`;
}
function navigate(next) {
  if (!routes.includes(next)) next = "dashboard";
  view = next;
  filters = {
    search: "",
    category: "all",
    status: "all",
    sort: "newest",
    page: 1,
    range: "7",
  };
  document.body.classList.remove("menu-open");
  menuOpen = false;
  if (location.hash !== `#${view}`) history.pushState(null, "", `#${view}`);
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}
window.addEventListener("hashchange", () => {
  const route = location.hash.slice(1);
  // In-page accessibility anchors (such as #main) are not app routes.
  if (routes.includes(route)) navigate(route);
});
function render() {
  if (!store) return;
  const focus = document.activeElement?.dataset.filter;
  const pos = document.activeElement?.selectionStart;
  const s = store.state,
    a = analytics(s);
  document.title = `${navItems.find(([id]) => id === view)[1]} · StockFlow`;
  document.querySelectorAll("[data-nav]").forEach((n) => {
    n.classList.toggle("active", n.dataset.nav === view);
    if (n.dataset.nav === view) n.setAttribute("aria-current", "page");
    else n.removeAttribute("aria-current");
  });
  $("#crumb").textContent = navItems.find(([id]) => id === view)[1];
  $("#pending-count").textContent = s.orders.filter((o) =>
    ["Pending", "Processing"].includes(o.status),
  ).length;
  $("#inventory-dot").hidden = !a.lowStock.length;
  $("#notification-dot").hidden = !a.lowStock.length;
  $("#main").innerHTML = {
    dashboard: dashboardPage,
    products: productsPage,
    inventory: inventoryPage,
    orders: ordersPage,
    activity: activityPage,
    reports: reportsPage,
  }[view](s, a);
  if (focus) {
    const target = $(`[data-filter="${focus}"]`);
    target?.focus();
    if (typeof pos === "number" && target?.type === "search")
      target.setSelectionRange(pos, pos);
  }
}
function pageHeading(eyebrow, title, description, buttons = "") {
  return `<section class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${description}</p></div><div class="heading-actions">${buttons}</div></section>`;
}
const exportButton = (type, label = "Export") =>
  `<button class="btn" data-action="export" data-type="${type}">${icon("download")}${label}</button>`;
const createButton = (type, label) =>
  `<button class="btn primary" data-action="${type}">${icon("plus")}${label}</button>`;
function sparkline(values, color = "#3d8067") {
  const max = Math.max(1, ...values),
    min = Math.min(0, ...values),
    points = values
      .map(
        (v, i) =>
          `${(i / (values.length - 1)) * 100},${35 - ((v - min) / (max - min)) * 28}`,
      )
      .join(" ");
  return `<svg class="sparkline" viewBox="0 0 100 40" aria-hidden="true"><polyline points="${points}" stroke="${color}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function lastDays(s, n = 7) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (n - 1 - i));
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    const orders = s.orders.filter(
      (o) => new Date(o.createdAt) >= d && new Date(o.createdAt) < next,
    );
    return {
      date: d,
      orders: orders.length,
      revenue: orders
        .filter((o) => o.status === "Completed")
        .reduce((sum, o) => sum + o.total, 0),
    };
  });
}
function dashboardPage(s, a) {
  const days = lastDays(s),
    active = s.orders.filter((o) =>
      ["Pending", "Processing"].includes(o.status),
    ).length;
  return `${pageHeading("YOUR BUSINESS, AT A GLANCE", 'A clear view. A better flow<span class="heading-dot">.</span>', "Welcome back, Alex. Here’s what’s happening with your store today.", `${exportButton("summary", "Export report")}${createButton("create-order", "Create order")}`)}
    <div class="overview-meta"><span class="live-pill"><i></i>Live overview</span><span class="muted">Your store, in real time</span><span class="today-date">${icon("calendar")}${dateFormat(new Date(), { year: "numeric", weekday: "short" })}</span></div>
    <section class="stats-grid" aria-label="Business statistics">
    ${statCard(
      "Total revenue",
      money(a.revenue),
      "wallet",
      "Completed orders only",
      `${s.orders.filter((o) => o.status === "Completed").length} completed`,
      days.map((d) => d.revenue),
      "revenue",
    )}
    ${statCard(
      "Total orders",
      a.orders.toLocaleString(),
      "orders",
      "Across all order statuses",
      `${active} in progress`,
      days.map((d) => d.orders),
    )}
    ${statCard(
      "Total products",
      a.products.length.toLocaleString(),
      "products",
      "Active products in catalog",
      `${new Set(a.products.map((p) => p.category)).size} categories`,
      days.map(
        (_, i) =>
          s.products.filter(
            (p) => !p.archived && new Date(p.createdAt) <= days[i].date,
          ).length,
      ),
    )}
    ${statCard("Low-stock alerts", String(a.lowStock.length).padStart(2, "0"), "warning", `${a.outOfStock.length} out of stock · restock soon`, "Needs attention", null, "alert")}
    </section>
    <div class="dashboard-main-grid"><section class="panel revenue-panel"><div class="panel-heading"><div><h2>Revenue overview <span class="info-dot" title="Revenue from completed orders, grouped by order creation date">i</span></h2><p>A little perspective on your store’s performance.</p></div><label class="select-compact"><select data-filter="range" aria-label="Revenue period"><option value="7" ${filters.range === "7" ? "selected" : ""}>Last 7 days</option><option value="30" ${filters.range === "30" ? "selected" : ""}>Last 30 days</option></select>${icon("down")}</label></div>${revenueChart(s)}</section>
    <section class="panel stock-overview"><div class="panel-heading"><div><h2>Inventory health</h2><p>Keep your shelves in a happy place.</p></div><span class="soft-icon">${icon("inventory")}</span></div>${inventoryHealth(a)}</section></div>
    <div class="dashboard-lower-grid"><section class="panel recent-orders"><div class="panel-heading"><div><h2>Recent orders <span class="count-pill">${s.orders.length}</span></h2><p>The latest activity from your customers.</p></div><button class="text-btn" data-action="navigate" data-view="orders">View all orders ${icon("arrow")}</button></div>${ordersTable(s.orders.slice(0, 5), true)}</section>
    <section class="panel top-products"><div class="panel-heading"><div><h2>Top-selling products</h2><p>Your customers’ current favorites.</p></div><span class="soft-icon">${icon("trend")}</span></div><div class="top-sellers-list">${
      a.topSellers
        .slice(0, 4)
        .map((p, i) => {
          const full = s.products.find((x) => x.id === p.id) || p;
          return `<div class="seller"><span class="seller-rank">${String(i + 1).padStart(2, "0")}</span>${productIcon(full)}<div class="seller-info"><strong>${esc(p.name)}</strong><small>${p.quantity} units sold</small></div><strong class="seller-amount">${money(p.revenue)}</strong></div>`;
        })
        .join("") ||
      emptyState(
        "No bestsellers yet",
        "Complete an order to see your top-selling products.",
        "products",
      )
    }</div><button class="panel-bottom-link" data-action="navigate" data-view="reports">See product performance ${icon("arrow")}</button></section></div>
    <div class="insight-banner"><span class="insight-icon">${icon("products")}</span><div><strong>${a.lowStock.length ? "A small heads-up. Stay one step ahead." : "Everything is in flow. Nice work."}</strong><p>${a.lowStock.length ? `${a.lowStock.length} products are running low. A quick restock keeps the orders flowing.` : "Your stock levels look healthy. Keep the momentum going."}</p></div><button class="btn" data-action="low-stock">Review inventory ${icon("arrow")}</button></div>`;
}
function statCard(label, value, ico, note, chip, values, type = "") {
  return `<article class="stat-card ${type}"><div class="stat-label">${label}<span class="stat-icon">${icon(ico)}</span></div><div class="stat-value-row"><strong class="stat-value">${value}</strong>${values ? sparkline(values, type === "revenue" ? "#9dca87" : "#6e9b88") : `<span class="alert-orbit">${icon("warning")}</span>`}</div><div class="stat-bottom"><span class="stat-chip">${type === "alert" ? icon("clock") : "<i></i>"}${chip}</span></div><p>${note}</p>${type === "alert" ? '<button class="card-link" data-action="low-stock" aria-label="Review low-stock products"></button>' : ""}</article>`;
}
function revenueChart(s) {
  const days = lastDays(s, Number(filters.range)),
    total = days.reduce((sum, d) => sum + d.revenue, 0),
    values = days.map((d) => d.revenue / 100),
    max = Math.max(100, ...values) * 1.2;
  const W = 660,
    H = 160,
    X = 52,
    Y = 15,
    plotW = W - X - 15;
  const points = values.map((v, i) => [
    X + (i / (values.length - 1)) * plotW,
    Y + H - (v / max) * H,
  ]);
  const path = points
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  return `<div class="chart-summary"><strong>${money(total)}</strong><span><i class="legend-dot"></i>Revenue <span class="muted">· completed orders</span></span></div><div class="chart-wrap"><svg viewBox="0 0 660 215" role="img" aria-label="Revenue for last ${days.length} days: ${esc(money(total))}"><defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6b9c7b" stop-opacity=".2"/><stop offset="100%" stop-color="#6b9c7b" stop-opacity="0"/></linearGradient></defs>${[
    0, 1, 2, 3, 4,
  ]
    .map((i) => {
      const y = Y + (i * H) / 4;
      return `<line x1="${X}" y1="${y}" x2="645" y2="${y}" class="chart-grid"/><text x="0" y="${y + 4}" class="chart-label">$${Math.round(max * (1 - i / 4)).toLocaleString()}</text>`;
    })
    .join(
      "",
    )}<path d="${path} L645,175 L52,175 Z" fill="url(#chart-fill)"/><path d="${path}" fill="none" stroke="#4a8166" stroke-width="2.7" stroke-linejoin="round"/>${points.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4" fill="var(--panel)" stroke="#4a8166" stroke-width="2"><title>${dateFormat(days[i].date)}: ${money(days[i].revenue)}</title></circle>`).join("")}${days
    .filter((_, i) => days.length <= 7 || i % 5 === 0 || i === days.length - 1)
    .map((d) => {
      const i = days.indexOf(d);
      return `<text x="${X + (i / (values.length - 1)) * plotW}" y="204" text-anchor="${i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"}" class="chart-label">${dateFormat(d.date)}</text>`;
    })
    .join("")}</svg></div>`;
}
function inventoryHealth(a) {
  const out = a.outOfStock.length,
    low = a.lowStock.length - out,
    healthy = a.products.length - low - out,
    total = a.products.length;
  let offset = 0;
  return `<div class="health-body"><div class="donut"><svg viewBox="0 0 120 120" role="img" aria-label="${healthy} healthy, ${low} low-stock, ${out} out of stock"><circle cx="60" cy="60" r="47" fill="none" stroke="var(--line)" stroke-width="12"/>${[
    [healthy, "#2b6651"],
    [low, "#d9ad67"],
    [out, "#d3d8d0"],
  ]
    .map(([n, c]) => {
      const length = total ? (n / total) * 295.31 : 0;
      const result = `<circle cx="60" cy="60" r="47" fill="none" stroke="${c}" stroke-width="12" stroke-dasharray="${Math.max(0, length - 3)} ${295.31 - Math.max(0, length - 3)}" stroke-dashoffset="${-offset}" transform="rotate(-90 60 60)"/>`;
      offset += length;
      return result;
    })
    .join(
      "",
    )}</svg><div class="donut-label"><strong>${total ? Math.round((healthy / total) * 100) : 0}%</strong><span>healthy stock</span></div></div><div class="health-legend">${[
    ["In stock", healthy, "green"],
    ["Low stock", low, "amber"],
    ["Out of stock", out, "gray"],
  ]
    .map(
      ([label, count, color]) =>
        `<div><span><i class="legend-dot ${color}"></i>${label}</span><strong>${String(count).padStart(2, "0")}</strong></div>`,
    )
    .join(
      "",
    )}</div></div><div class="health-foot"><span>${icon("products")}<strong>${a.units.toLocaleString()}</strong> units in inventory</span><button class="text-btn" data-action="navigate" data-view="inventory">Manage ${icon("arrow")}</button></div>`;
}
function emptyState(title, description, ico = "products", button = "") {
  return `<div class="empty-state"><span class="empty-icon">${icon(ico)}</span><h3>${title}</h3><p>${description}</p>${button}</div>`;
}
function searchInput(placeholder) {
  return `<label class="table-search">${icon("search")}<input type="search" data-filter="search" value="${esc(filters.search)}" placeholder="${placeholder}" aria-label="${placeholder}"></label>`;
}
function selectFilter(name, options, label) {
  return `<label class="select-compact">${icon(name === "sort" ? "filter" : "down", name === "sort" ? "" : "select-leading")}<select data-filter="${name}" aria-label="${label}">${options.map(([value, text]) => `<option value="${value}" ${filters[name] === value ? "selected" : ""}>${text}</option>`).join("")}</select>${name === "sort" ? "" : icon("down")}</label>`;
}
function categoryFilter(s) {
  return selectFilter(
    "category",
    [
      ["all", "All categories"],
      ...[
        ...new Set(
          s.products.filter((p) => !p.archived).map((p) => p.category),
        ),
      ]
        .sort()
        .map((c) => [esc(c), esc(c)]),
    ],
    "Filter category",
  );
}
function getProducts(s) {
  const query = filters.search.toLowerCase();
  const p = s.products.filter(
    (p) =>
      !p.archived &&
      (!query ||
        `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(query)) &&
      (filters.category === "all" || p.category === filters.category) &&
      (filters.status === "all" ||
        (filters.status === "low" && p.stock <= p.threshold && p.stock > 0) ||
        (filters.status === "out" && p.stock === 0) ||
        (filters.status === "healthy" && p.stock > p.threshold) ||
        (filters.status === "attention" && p.stock <= p.threshold)),
  );
  return p.sort(
    (a, b) =>
      ({
        "price-asc": a.price - b.price,
        "price-desc": b.price - a.price,
        "stock-asc": a.stock - b.stock,
        "stock-desc": b.stock - a.stock,
        name: a.name.localeCompare(b.name),
        newest: new Date(b.createdAt) - new Date(a.createdAt),
      })[filters.sort] || 0,
  );
}
function paginate(list) {
  const pages = Math.max(1, Math.ceil(list.length / 8));
  filters.page = Math.max(1, Math.min(filters.page, pages));
  return list.slice((filters.page - 1) * 8, filters.page * 8);
}
function pagination(total) {
  const pages = Math.max(1, Math.ceil(total / 8));
  return `<div class="pagination"><span>Showing <strong>${total ? (filters.page - 1) * 8 + 1 : 0}–${Math.min(filters.page * 8, total)}</strong> of <strong>${total}</strong> ${view === "activity" ? "activities" : view === "orders" ? "orders" : "products"}</span><div><button class="btn pagination-btn" data-action="page" data-page="${filters.page - 1}" ${filters.page === 1 ? "disabled" : ""}>${icon("chevron", "rotate")} Previous</button><span class="page-number">${filters.page} <span>/ ${pages}</span></span><button class="btn pagination-btn" data-action="page" data-page="${filters.page + 1}" ${filters.page === pages ? "disabled" : ""}>Next ${icon("chevron")}</button></div></div>`;
}
function productsPage(s, a) {
  const products = getProducts(s),
    rows = paginate(products);
  return `${pageHeading("YOUR PRODUCT CATALOG", 'Good products. Great possibilities<span class="heading-dot">.</span>', "A home for everything you sell. Keep it organized, keep it growing.", `${exportButton("products")}<button class="btn" data-action="import">${icon("upload")}Import</button>${createButton("add-product", "Add product")}`)}
    <div class="mini-metrics"><span>All products <strong>${a.products.length}</strong></span><span>Categories <strong>${new Set(a.products.map((p) => p.category)).size}</strong></span><span>Inventory value <strong>${money(a.stockValue)}</strong></span></div>
    <section class="panel"><div class="table-toolbar">${searchInput("Search products or SKU…")}<div class="filter-group">${categoryFilter(s)}${selectFilter(
      "sort",
      [
        ["newest", "Newest first"],
        ["name", "Name A–Z"],
        ["price-asc", "Price: low to high"],
        ["price-desc", "Price: high to low"],
        ["stock-asc", "Stock: low to high"],
        ["stock-desc", "Stock: high to low"],
      ],
      "Sort products",
    )}</div></div>
    ${rows.length ? `<div class="table-scroll"><table><thead><tr><th>Product name</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th class="align-right">Actions</th></tr></thead><tbody>${rows.map((p) => `<tr><td><div class="product-cell">${productIcon(p)}<div><strong>${esc(p.name)}</strong><small>Added ${dateFormat(p.createdAt)}</small></div></div></td><td><span class="sku">${esc(p.sku)}</span></td><td><span class="category-tag">${esc(p.category)}</span></td><td class="semibold">${money(p.price)}</td><td><strong>${p.stock}</strong><span class="muted"> units</span></td><td>${stockBadge(p)}</td><td><div class="row-actions"><button class="icon-btn" data-action="edit-product" data-id="${p.id}" aria-label="Edit ${esc(p.name)}">${icon("edit")}</button><button class="icon-btn danger-text" data-action="delete-product" data-id="${p.id}" aria-label="Delete ${esc(p.name)}">${icon("trash")}</button></div></td></tr>`).join("")}</tbody></table></div>` : emptyState("No products found", "Try another search or add your first product.", "products", createButton("add-product", "Add product"))}${pagination(products.length)}</section><p class="table-note">${icon("products")} Prices are in USD. Stock is automatically updated when orders are placed or cancelled.</p>`;
}
function inventoryPage(s, a) {
  const products = getProducts(s),
    rows = paginate(products);
  return `${pageHeading("EVERY UNIT, ACCOUNTED FOR", 'Keep your inventory in flow<span class="heading-dot">.</span>', "The right stock, at the right time. Make every adjustment count.", `${exportButton("inventory")}`)}<div class="inventory-stats"><div><span class="soft-icon">${icon("inventory")}</span><span>Total units<strong>${a.units.toLocaleString()}</strong></span></div><div><span class="soft-icon">${icon("wallet")}</span><span>Inventory value<strong>${money(a.stockValue)}</strong></span></div><div><span class="soft-icon amber">${icon("warning")}</span><span>Low-stock products<strong>${a.lowStock.length - a.outOfStock.length}</strong></span></div><div><span class="soft-icon rose">${icon("box")}</span><span>Out of stock<strong>${a.outOfStock.length}</strong></span></div></div>
    <section class="panel"><div class="table-toolbar">${searchInput("Search inventory…")}<div class="filter-group">${selectFilter(
      "status",
      [
        ["all", "All stock levels"],
        ["healthy", "In stock"],
        ["low", "Low stock"],
        ["out", "Out of stock"],
        ["attention", "Needs attention"],
      ],
      "Stock status",
    )}${categoryFilter(s)}${selectFilter(
      "sort",
      [
        ["newest", "Newest first"],
        ["stock-asc", "Stock: low to high"],
        ["stock-desc", "Stock: high to low"],
        ["name", "Name A–Z"],
      ],
      "Sort inventory",
    )}</div></div>${rows.length ? `<div class="table-scroll"><table><thead><tr><th>Product</th><th>Available stock</th><th>Low-stock threshold</th><th>Stock status</th><th class="align-right">Manage stock</th></tr></thead><tbody>${rows.map((p) => `<tr><td><div class="product-cell">${productIcon(p)}<div><strong>${esc(p.name)}</strong><small>${esc(p.sku)}</small></div></div></td><td><strong>${p.stock}</strong><span class="muted"> units</span><div class="stock-track"><span style="width:${Math.min(100, (p.stock / Math.max(p.threshold * 3, 1)) * 100)}%;background:${p.stock <= p.threshold ? "#cfaa6a" : "#4c8369"}"></span></div></td><td><button class="threshold-btn" data-action="threshold" data-id="${p.id}">${p.threshold} units ${icon("edit")}</button></td><td>${stockBadge(p)}</td><td><div class="row-actions"><button class="btn btn-sm" data-action="stock-history" data-id="${p.id}" aria-label="Stock history for ${esc(p.name)}">${icon("clock")}</button><button class="btn btn-sm" data-action="adjust-stock" data-id="${p.id}">${icon("plus")}Adjust stock</button></div></td></tr>`).join("")}</tbody></table></div>` : emptyState("No inventory to show", "Try a different filter or add a product to get started.", "inventory")}${pagination(products.length)}</section><p class="table-note">${icon("help")} Stock at or below its threshold is flagged. Order reservations are deducted immediately.</p>`;
}
function ordersTable(orders, compact = false) {
  return orders.length
    ? `<div class="table-scroll"><table class="order-table"><thead><tr><th>Order ID</th><th>Customer</th>${compact ? "" : "<th>Date</th>"}<th>Status</th><th class="align-right">Amount</th><th class="narrow"></th></tr></thead><tbody>${orders
        .map(
          (o) =>
            `<tr><td><button class="order-id" data-action="order-details" data-id="${o.id}">#SF-${o.number}</button>${compact ? `<small class="cell-sub">${dateFormat(o.createdAt)}</small>` : ""}</td><td><div class="customer-cell"><span class="avatar avatar-${o.number % 5}">${esc(
              o.customer.name
                .split(/\s+/)
                .slice(0, 2)
                .map((x) => x[0])
                .join(""),
            )}</span><div><strong>${esc(o.customer.name)}</strong>${compact ? "" : `<small>${esc(o.customer.email)}</small>`}</div></div></td>${compact ? "" : `<td>${dateFormat(o.createdAt, { year: "numeric" })}<small class="cell-sub">${timeFormat(o.createdAt)}</small></td>`}<td>${statusBadge(o.status)}</td><td class="align-right semibold">${money(o.total)}</td><td><button class="icon-btn" data-action="order-details" data-id="${o.id}" aria-label="View order SF-${o.number}">${icon("chevron")}</button></td></tr>`,
        )
        .join("")}</tbody></table></div>`
    : emptyState(
        "Your next order starts here",
        "Create a customer order and we’ll handle the stock.",
        "orders",
        createButton("create-order", "Create order"),
      );
}
function ordersPage(s, a) {
  const query = filters.search.toLowerCase();
  const orders = s.orders
    .filter(
      (o) =>
        (filters.status === "all" || o.status === filters.status) &&
        (!query ||
          `SF-${o.number} ${o.customer.name} ${o.customer.email}`
            .toLowerCase()
            .includes(query)),
    )
    .sort((a, b) =>
      filters.sort === "oldest"
        ? new Date(a.createdAt) - new Date(b.createdAt)
        : filters.sort === "total-desc"
          ? b.total - a.total
          : new Date(b.createdAt) - new Date(a.createdAt),
    );
  return `${pageHeading("FROM CART TO CUSTOMER", 'Every order. All together<span class="heading-dot">.</span>', "Less busywork, more happy customers. Let’s keep things moving.", `${exportButton("orders")}${createButton("create-order", "Create order")}`)}<div class="status-tabs" role="group" aria-label="Filter orders by status">${[["all", "All orders"], ...STATUSES.map((x) => [x, x])].map(([value, label]) => `<button class="${filters.status === value ? "active" : ""}" data-action="order-tab" data-status="${value}">${label}<span>${value === "all" ? a.orders : s.orders.filter((o) => o.status === value).length}</span></button>`).join("")}</div><section class="panel"><div class="table-toolbar">${searchInput("Search orders or customers…")}${selectFilter(
    "sort",
    [
      ["newest", "Newest first"],
      ["oldest", "Oldest first"],
      ["total-desc", "Highest amount"],
    ],
    "Sort orders",
  )}</div>${ordersTable(paginate(orders))}${pagination(orders.length)}</section><p class="table-note">${icon("help")} Stock is reserved when an order is created. Cancelling restores it automatically, exactly once.</p>`;
}
function activityPage(s) {
  const query = filters.search.toLowerCase(),
    list = s.activities.filter(
      (a) =>
        (filters.category === "all" || a.type === filters.category) &&
        (!query || a.description.toLowerCase().includes(query)),
    ),
    rows = paginate(list);
  return `${pageHeading("THE STORY OF YOUR STORE", 'Nothing slips through the cracks<span class="heading-dot">.</span>', "A clear, timestamped record of what changed, and when.", exportButton("activity"))}<section class="panel"><div class="table-toolbar">${searchInput("Search your activity…")}${selectFilter(
    "category",
    [
      ["all", "All activity"],
      ["product", "Products"],
      ["inventory", "Inventory"],
      ["order", "Orders created"],
      ["status", "Status changes"],
      ["cancellation", "Cancellations"],
    ],
    "Activity type",
  )}</div><div class="activity-list">${rows.length ? rows.map((a) => `<article class="activity-row"><span class="activity-icon ${a.type === "cancellation" ? "rose" : ""}">${icon({ product: "products", inventory: "inventory", order: "orders", status: "check", cancellation: "close" }[a.type])}</span><div><span class="activity-type">${esc({ product: "PRODUCT UPDATE", inventory: "INVENTORY ADJUSTMENT", order: "NEW ORDER", status: "ORDER STATUS", cancellation: "ORDER CANCELLED" }[a.type] || "ACTIVITY")}</span><p>${esc(a.description)}</p><small>Workspace admin · ${dateFormat(a.createdAt, { year: "numeric" })} at ${timeFormat(a.createdAt)}</small></div><time datetime="${esc(a.createdAt)}">${dateFormat(a.createdAt)}</time></article>`).join("") : emptyState("A quiet moment", "No activity matches these filters.", "activity")}</div>${pagination(list.length)}</section>`;
}
function reportsPage(s, a) {
  return `${pageHeading("TURN NUMBERS INTO NEXT STEPS", 'Your store, a little smarter<span class="heading-dot">.</span>', "Understand what’s selling, what’s waiting, and where to go next.", exportButton("summary", "Export report"))}<div class="inventory-stats"><div><span class="soft-icon">${icon("wallet")}</span><span>Completed revenue<strong>${money(a.revenue)}</strong></span></div><div><span class="soft-icon">${icon("orders")}</span><span>Average completed order<strong>${money(a.revenue / Math.max(1, s.orders.filter((o) => o.status === "Completed").length))}</strong></span></div><div><span class="soft-icon">${icon("inventory")}</span><span>Inventory retail value<strong>${money(a.stockValue)}</strong></span></div><div><span class="soft-icon amber">${icon("warning")}</span><span>Needs attention<strong>${a.lowStock.length} products</strong></span></div></div><div class="reports-grid"><section class="panel"><div class="panel-heading"><div><h2>Product performance</h2><p>Ranked by units sold in completed orders.</p></div>${exportButton("sellers")}</div>${a.topSellers.length ? `<div class="table-scroll"><table><thead><tr><th>Product</th><th>Units sold</th><th class="align-right">Revenue</th></tr></thead><tbody>${a.topSellers.map((p) => `<tr><td><strong>${esc(p.name)}</strong></td><td>${p.quantity}</td><td class="align-right semibold">${money(p.revenue)}</td></tr>`).join("")}</tbody></table></div>` : emptyState("No sales data yet", "Complete an order to see product performance.", "reports")}</section><section class="panel"><div class="panel-heading"><div><h2>Orders by status</h2><p>Every order has a place.</p></div></div><div class="order-breakdown">${STATUSES.map(
    (status) => {
      const count = s.orders.filter((o) => o.status === status).length;
      return `<div><div>${statusBadge(status)}<strong>${count}</strong></div><div class="breakdown-track"><span class="${status.toLowerCase()}" style="width:${(count / Math.max(1, s.orders.length)) * 100}%"></span></div></div>`;
    },
  ).join(
    "",
  )}</div><div class="report-note">${icon("help")}Revenue includes completed orders only. Pending, processing, and cancelled orders are excluded. Stock value uses current retail prices, not cost.</div></section></div>`;
}
// Dialogs use native modal semantics, focus trapping, Escape handling and focus return.
let lastFocus;
function openModal(title, description, content, wide = false) {
  if (!$("#modal-root dialog")) lastFocus = document.activeElement;
  $("#modal-root").innerHTML =
    `<dialog class="modal ${wide ? "modal-wide" : ""}" aria-labelledby="modal-title"><div class="modal-heading"><div><div class="eyebrow">STOCKFLOW WORKSPACE</div><h2 id="modal-title">${title}</h2>${description ? `<p>${description}</p>` : ""}</div><button class="icon-btn" data-action="close-modal" aria-label="Close dialog">${icon("close")}</button></div>${content}</dialog>`;
  const dialog = $("#modal-root dialog");
  dialog.showModal();
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        closeModal();
    }
  });
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeModal();
  });
  const input = $('input:not([type="file"]), select, textarea', dialog);
  input?.focus();
}
function closeModal() {
  $("#modal-root dialog")?.close();
  $("#modal-root").innerHTML = "";
  modal = null;
  lastFocus?.focus();
}
const field = (label, name, value = "", options = {}) =>
  `<label class="field ${options.full ? "full-width" : ""}"><span>${label}${options.optional ? "<small>Optional</small>" : " <b>*</b>"}</span><input name="${name}" value="${esc(value)}" type="${options.type || "text"}" ${options.optional ? "" : "required"} ${options.type === "number" ? `min="${options.min ?? 0}" max="${options.max ?? 100000000}" step="${options.step || 1}"` : ""} ${options.maxlength ? `maxlength="${options.maxlength}"` : ""} ${options.placeholder ? `placeholder="${options.placeholder}"` : ""} ${options.extra || ""}>${options.hint ? `<small>${options.hint}</small>` : ""}</label>`;
const formFooter = (label, ico = "check") =>
  `<p class="form-error" role="alert" id="form-error"></p><div class="modal-footer"><button type="button" class="btn" data-action="close-modal">Cancel</button><button class="btn primary" type="submit">${icon(ico)}${label}</button></div>`;
function productModal(id) {
  const p = store.state.products.find((p) => p.id === id),
    categories = [
      ...new Set(
        store.state.products.filter((p) => !p.archived).map((p) => p.category),
      ),
    ];
  modal = { type: "product", id };
  openModal(
    p ? "Edit product" : "A new addition to your store",
    p
      ? "Keep the details fresh. Adjust stock from Inventory."
      : "Add the essentials. You can always update them later.",
    `<form id="product-form" class="modal-form"><div class="form-grid">${field("Product name", "name", p?.name, { full: true, maxlength: 120, placeholder: "e.g. Studio Headphones" })}${field("SKU", "sku", p?.sku, { maxlength: 40, placeholder: "e.g. AUD-001", hint: "Unique letters, numbers, dots, hyphens or underscores." })}${field("Category", "category", p?.category, { maxlength: 50, placeholder: "e.g. Electronics", extra: 'list="categories"' })}<datalist id="categories">${categories.map((c) => `<option value="${esc(c)}">`).join("")}</datalist>${field("Unit price ($)", "price", p ? (p.price / 100).toFixed(2) : "", { type: "number", step: ".01", max: 1000000, placeholder: "0.00" })}${p ? "" : field("Opening stock", "stock", 0, { type: "number" })}${field("Low-stock threshold", "threshold", p?.threshold ?? 10, { type: "number", hint: "An alert appears at or below this quantity." })}</div><div class="form-callout">${icon("help")} ${p ? "Editing a price won’t change historical orders." : "Opening stock will be recorded in your inventory history."}</div>${formFooter(p ? "Save changes" : "Add product")}</form>`,
  );
}
function adjustModal(id) {
  const p = store.state.products.find((p) => p.id === id);
  if (!p) return;
  modal = { type: "adjust", id };
  openModal(
    "A little stock adjustment",
    `${esc(p.name)} · ${esc(p.sku)}`,
    `<form id="adjust-form" class="modal-form"><div class="current-stock"><span>Currently available</span><strong>${p.stock} <small>units</small></strong>${stockBadge(p)}</div><div class="form-grid"><label class="field"><span>Adjustment type <b>*</b></span><select name="direction"><option value="add">Add stock (+)</option><option value="remove">Remove stock (−)</option></select></label>${field("Quantity", "quantity", "", { type: "number", min: 1, placeholder: "Enter units" })}<label class="field full-width"><span>Reason <b>*</b></span><textarea name="reason" rows="3" maxlength="250" required placeholder="e.g. Supplier delivery, damaged items, stock correction…"></textarea></label></div>${formFooter("Save adjustment")}</form>`,
  );
}
function thresholdModal(id) {
  const p = store.state.products.find((p) => p.id === id);
  if (!p) return;
  modal = { type: "threshold", id };
  openModal(
    "Your restock reminder",
    esc(p.name),
    `<form id="threshold-form" class="modal-form">${field("Low-stock threshold", "threshold", p.threshold, { type: "number", hint: "Flag this product when available stock is at or below this quantity." })}${formFooter("Save threshold")}</form>`,
  );
}
function historyModal(id) {
  const s = store.state,
    p = s.products.find((p) => p.id === id);
  if (!p) return;
  modal = { type: "history", id };
  const movements = s.movements.filter((m) => m.productId === id);
  openModal(
    "Every movement, in one place",
    `${esc(p.name)} · ${p.stock} units available`,
    `${movements.length ? `<div class="table-scroll history-scroll"><table><thead><tr><th>When / Reason</th><th>Change</th><th>Balance</th></tr></thead><tbody>${movements.map((m) => `<tr><td><strong>${esc(m.reason)}</strong><small class="cell-sub">${dateFormat(m.createdAt, { year: "numeric" })} ${timeFormat(m.createdAt)} ${esc(m.reference)}</small></td><td class="${m.delta >= 0 ? "success-text" : "danger-text"} semibold">${m.delta > 0 ? "+" : ""}${m.delta}</td><td>${m.balance}</td></tr>`).join("")}</tbody></table></div>` : emptyState("No movements yet", "Stock adjustments will appear here.", "inventory")}<div class="modal-footer"><button class="btn" data-action="close-modal">Close history</button></div>`,
    true,
  );
}
function saveOrderDraft() {
  const f = $("#order-form");
  if (!f) return;
  orderDraft.name = f.elements.name.value;
  orderDraft.email = f.elements.email.value;
  orderDraft.items = [...f.querySelectorAll(".order-line")].map((el) => ({
    productId: $("select", el).value,
    quantity: $("input", el).value,
  }));
}
function orderModal(fresh = false) {
  if (fresh)
    orderDraft = {
      name: "",
      email: "",
      items: [{ productId: "", quantity: 1 }],
    };
  const products = store.state.products.filter((p) => !p.archived),
    available = products.filter((p) => p.stock > 0);
  modal = { type: "create-order" };
  openModal(
    "Let’s get an order flowing",
    "Stock is reserved immediately. Prices are captured at checkout.",
    `<form id="order-form" class="modal-form"><div class="form-section-label">CUSTOMER DETAILS <span>Use fictional customer data only</span></div><div class="form-grid">${field("Customer name", "name", orderDraft.name, { maxlength: 100, placeholder: "e.g. Jamie Chen" })}${field("Email address", "email", orderDraft.email, { type: "email", maxlength: 150, placeholder: "jamie@example.com" })}</div><div class="form-section-label spaced">ORDER ITEMS <button class="text-btn" type="button" data-action="add-line">${icon("plus")}Add item</button></div><div class="order-lines">${orderDraft.items.map((line, i) => `<div class="order-line" data-index="${i}"><label class="field"><span>Product</span><select name="product-${i}" required><option value="">Choose a product…</option>${available.map((p) => `<option value="${p.id}" ${line.productId === p.id ? "selected" : ""}>${esc(p.name)} · ${money(p.price)} · ${p.stock} left</option>`).join("")}</select></label><label class="field line-qty"><span>Quantity</span><input type="number" name="quantity-${i}" value="${esc(line.quantity)}" min="1" max="100000000" step="1" required aria-label="Quantity for item ${i + 1}"></label><button class="icon-btn danger-text remove-line" type="button" data-action="remove-line" data-index="${i}" aria-label="Remove item ${i + 1}" ${orderDraft.items.length === 1 ? "disabled" : ""}>${icon("trash")}</button></div>`).join("")}</div>${available.length ? "" : `<div class="form-callout">${icon("warning")}No in-stock products. Add inventory before creating an order.</div>`}<div class="order-total"><span>Order total <small>USD · no tax or shipping</small></span><strong id="draft-total">$0.00</strong></div><div class="form-callout">${icon("inventory")}We’ll check availability for all items before reserving any stock.</div>${formFooter("Create order", "plus")}</form>`,
    true,
  );
  updateDraftTotal();
}
function updateDraftTotal() {
  const form = $("#order-form");
  if (!form) return;
  const products = store.state.products;
  const total = [...form.querySelectorAll(".order-line")].reduce((sum, el) => {
    const p = products.find((p) => p.id === $("select", el).value);
    const qty = Number($("input", el).value);
    return sum + (p && Number.isFinite(qty) && qty > 0 ? p.price * qty : 0);
  }, 0);
  $("#draft-total").textContent = money(total);
}
function orderDetails(id) {
  const o = store.state.orders.find((o) => o.id === id);
  if (!o) return;
  modal = { type: "order-details", id };
  const terminal = ["Completed", "Cancelled"].includes(o.status);
  openModal(
    `Order #SF-${o.number}`,
    `Placed ${dateFormat(o.createdAt, { year: "numeric" })} at ${timeFormat(o.createdAt)}`,
    `<div class="order-detail-meta"><div class="customer-cell"><span class="avatar avatar-2">${esc(
      o.customer.name
        .split(/\s+/)
        .slice(0, 2)
        .map((x) => x[0])
        .join(""),
    )}</span><div><strong>${esc(o.customer.name)}</strong><small>${esc(o.customer.email)}</small></div></div>${statusBadge(o.status)}</div><div class="table-scroll"><table><thead><tr><th>Product</th><th>Qty</th><th>Unit price</th><th class="align-right">Total</th></tr></thead><tbody>${o.items.map((i) => `<tr><td><strong>${esc(i.name)}</strong><small class="cell-sub">${esc(i.sku)}</small></td><td>${i.quantity}</td><td>${money(i.price)}</td><td class="align-right semibold">${money(i.price * i.quantity)}</td></tr>`).join("")}</tbody></table></div><div class="order-total"><span>Order total</span><strong>${money(o.total)}</strong></div><div class="form-callout">${icon(o.status === "Cancelled" ? "check" : "inventory")}${o.status === "Cancelled" ? "This order was cancelled. Its reserved stock has been restored." : o.status === "Completed" ? "Completed orders are final and cannot be reopened or cancelled." : "Stock is reserved. Cancellation will restore each item exactly once."}</div>${terminal ? `<div class="modal-footer"><button class="btn" data-action="close-modal">Close order</button></div>` : `<form id="status-form" class="modal-form status-form"><input type="hidden" name="id" value="${o.id}"><label class="field"><span>Update status</span><select name="status">${[o.status, ...(o.status === "Pending" ? ["Processing", "Completed"] : ["Completed"])].map((status) => `<option value="${status}">${status}</option>`).join("")}</select></label><p class="form-error" id="form-error" role="alert"></p><div class="modal-footer"><button class="btn danger" type="button" data-action="cancel-order" data-id="${o.id}">${icon("close")}Cancel order</button><button class="btn primary" type="submit">${icon("check")}Update status</button></div></form>`}`,
    true,
  );
}
function confirmModal(title, description, label, callback) {
  modal = { type: "confirm", callback };
  openModal(
    title,
    description,
    `<div class="confirm-symbol">${icon("warning")}</div><p class="form-error" id="form-error" role="alert"></p><div class="modal-footer"><button class="btn" data-action="close-modal">Keep it</button><button class="btn danger-solid" data-action="confirm">${icon("trash")}${label}</button></div>`,
  );
}
function alertsModal() {
  modal = { type: "alerts" };
  const a = analytics(store.state);
  openModal(
    "A heads-up for your shelves",
    `${a.lowStock.length} products need a little attention.`,
    `${a.lowStock.length ? `<div class="alert-list">${a.lowStock.map((p) => `<div>${productIcon(p)}<div><strong>${esc(p.name)}</strong><small>${p.stock} available · threshold ${p.threshold}</small></div>${stockBadge(p)}</div>`).join("")}</div>` : emptyState("All stocked up", "Every active product is above its low-stock threshold.", "check")}<div class="modal-footer"><button class="btn primary" data-action="low-stock">Review inventory ${icon("arrow")}</button></div>`,
  );
}
function importModal() {
  modal = { type: "import" };
  openModal(
    "Bring your catalog along",
    "Import a CSV file. All rows are validated before anything is saved.",
    `<form id="import-form" class="modal-form"><div class="import-zone">${icon("upload")}<strong>A fresh start, without the retyping.</strong><p>Up to 2,000 products · 2 MB maximum</p><label class="field"><span class="sr-only">Choose CSV file</span><input type="file" name="file" accept=".csv,text/csv" required></label></div><p class="import-help">Required columns: <code>name,sku,category,price,stock,threshold</code><br>Prices in dollars. SKUs must be unique, including existing products. This adds new products; it does not overwrite existing ones.</p><button class="text-btn" type="button" data-action="csv-template">${icon("download")}Download example CSV</button>${formFooter("Validate & import", "upload")}</form>`,
  );
}
function globalSearchModal() {
  modal = { type: "search" };
  openModal(
    "Find your flow",
    "Search products, SKUs, order numbers, or customers.",
    `<div class="modal-form"><label class="table-search global-modal-search">${icon("search")}<input id="global-query" type="search" placeholder="Start typing…" aria-label="Search all products and orders"></label><div id="global-results" class="global-results"><p class="muted">Your products and orders, just a few keystrokes away.</p></div></div>`,
    true,
  );
}
function globalSearch(query) {
  const q = query.trim().toLowerCase(),
    s = store.state;
  if (!q) {
    $("#global-results").innerHTML =
      '<p class="muted">Type a name, SKU or order number to search.</p>';
    return;
  }
  const products = s.products
      .filter(
        (p) => !p.archived && `${p.name} ${p.sku}`.toLowerCase().includes(q),
      )
      .slice(0, 5),
    orders = s.orders
      .filter((o) =>
        `SF-${o.number} ${o.customer.name} ${o.customer.email}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 5);
  $("#global-results").innerHTML =
    products
      .map(
        (p) =>
          `<button data-action="search-product" data-id="${p.id}">${productIcon(p)}<span><strong>${esc(p.name)}</strong><small>${esc(p.sku)} · ${p.stock} in stock</small></span>${icon("arrow")}</button>`,
      )
      .join("") +
      orders
        .map(
          (o) =>
            `<button data-action="order-details" data-id="${o.id}"><span class="soft-icon">${icon("orders")}</span><span><strong>#SF-${o.number} · ${esc(o.customer.name)}</strong><small>${esc(o.status)} · ${money(o.total)}</small></span>${icon("arrow")}</button>`,
        )
        .join("") ||
    '<p class="muted">Nothing found. Try another name or SKU.</p>';
}
function toast(message, type = "success") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `${icon(type === "success" ? "check" : "warning")}<span>${esc(message)}</span><button class="icon-btn" aria-label="Dismiss message">${icon("close")}</button>`;
  $("#toast-root").append(el);
  $("button", el).onclick = () => el.remove();
  setTimeout(() => el.remove(), 5500);
}
function download(name, text, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type })),
    link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportData(type) {
  const s = store.state,
    a = analytics(s);
  let rows;
  switch (type) {
    case "products":
    case "inventory":
      rows = [
        ["name", "sku", "category", "price", "stock", "threshold"],
        ...a.products.map((p) => [
          p.name,
          p.sku,
          p.category,
          (p.price / 100).toFixed(2),
          p.stock,
          p.threshold,
        ]),
      ];
      break;
    case "orders":
      rows = [
        ["order", "customer", "email", "status", "total_usd", "created_at"],
        ...s.orders.map((o) => [
          `SF-${o.number}`,
          o.customer.name,
          o.customer.email,
          o.status,
          (o.total / 100).toFixed(2),
          o.createdAt,
        ]),
      ];
      break;
    case "activity":
      rows = [
        ["timestamp", "type", "description"],
        ...s.activities.map((a) => [a.createdAt, a.type, a.description]),
      ];
      break;
    case "sellers":
      rows = [
        ["product", "units_sold", "revenue_usd"],
        ...a.topSellers.map((p) => [
          p.name,
          p.quantity,
          (p.revenue / 100).toFixed(2),
        ]),
      ];
      break;
    default:
      rows = [
        ["metric", "value"],
        ["generated_at", new Date().toISOString()],
        ["active_products", a.products.length],
        ["total_orders", a.orders],
        ["completed_revenue_usd", (a.revenue / 100).toFixed(2)],
        ["low_stock_including_out_of_stock", a.lowStock.length],
        ["out_of_stock", a.outOfStock.length],
        ["inventory_units", a.units],
        ["inventory_retail_value_usd", (a.stockValue / 100).toFixed(2)],
        [],
        ["top_product", "completed_units", "completed_revenue_usd"],
        ...a.topSellers.map((p) => [
          p.name,
          p.quantity,
          (p.revenue / 100).toFixed(2),
        ]),
      ];
  }
  download(
    `stockflow-${type}-${new Date().toISOString().slice(0, 10)}.csv`,
    "\uFEFF" + toCSV(rows),
  );
  toast("Your CSV report is ready.");
}

function showHelp() {
  modal = { type: "help" };
  openModal(
    "A better workflow starts here",
    "A quick guide to your StockFlow workspace.",
    `<div class="help-content"><div>${icon("products")}<section><h3>1. Build your catalog</h3><p>Add products with unique SKUs, or import a CSV. Set a low-stock threshold for each product.</p></section></div><div>${icon("inventory")}<section><h3>2. Keep stock in check</h3><p>Add or remove stock with a reason. Every movement keeps a timestamp and running balance.</p></section></div><div>${icon("orders")}<section><h3>3. Let the orders flow</h3><p>Creating an order reserves stock atomically. Move it to Processing or Completed. Cancel an active order to restore stock once.</p></section></div><div>${icon("reports")}<section><h3>4. Know your numbers</h3><p>Revenue and bestsellers use completed orders only. Export reports for a closer look.</p></section></div><div class="form-callout">${icon("help")}This is a local, single-admin demo. Data is saved in this browser only, not synced online. Use fictional data. All prices are in USD.</div></div><div class="modal-footer"><button class="btn primary" data-action="close-modal">Got it ${icon("check")}</button></div>`,
    true,
  );
}
// All user content is escaped before rendering. Business mutations live only in store.js.
document.addEventListener("click", (e) => {
  const nav = e.target.closest("[data-nav]");
  if (nav) {
    e.preventDefault();
    navigate(nav.dataset.nav);
    return;
  }
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const { action, id } = el.dataset;
  try {
    switch (action) {
      case "navigate":
        closeModal();
        navigate(el.dataset.view);
        break;
      case "add-product":
        productModal();
        break;
      case "edit-product":
        productModal(id);
        break;
      case "delete-product": {
        const p = store.state.products.find((p) => p.id === id);
        confirmModal(
          "Delete this product?",
          `“${esc(p.name)}” will leave your active catalog. Historical records are retained. This cannot be undone from the app.`,
          "Delete product",
          () => {
            store.deleteProduct(id);
            closeModal();
            toast("Product deleted. History retained.");
          },
        );
        break;
      }
      case "adjust-stock":
        adjustModal(id);
        break;
      case "threshold":
        thresholdModal(id);
        break;
      case "stock-history":
        historyModal(id);
        break;
      case "create-order":
        orderModal(true);
        break;
      case "order-details":
        orderDetails(id);
        break;
      case "add-line":
        saveOrderDraft();
        orderDraft.items.push({ productId: "", quantity: 1 });
        orderModal();
        break;
      case "remove-line":
        saveOrderDraft();
        orderDraft.items.splice(Number(el.dataset.index), 1);
        orderModal();
        break;
      case "cancel-order":
        confirmModal(
          "Cancel this order?",
          "All reserved items will be returned to inventory. A cancelled order cannot be reopened.",
          "Cancel order",
          () => {
            store.setOrderStatus(id, "Cancelled");
            orderDetails(id);
            toast("Order cancelled. Stock restored.");
          },
        );
        break;
      case "confirm":
        modal.callback();
        break;
      case "close-modal":
        closeModal();
        break;
      case "export":
        exportData(el.dataset.type);
        break;
      case "import":
        importModal();
        break;
      case "csv-template":
        download(
          "stockflow-import-example.csv",
          toCSV([
            ["name", "sku", "category", "price", "stock", "threshold"],
            ["Travel Pouch", "NEW-001", "Accessories", "19.50", 25, 5],
            ["Cotton Cap", "NEW-002", "Apparel", "24.00", 30, 8],
          ]),
        );
        break;
      case "page":
        filters.page = Number(el.dataset.page);
        render();
        break;
      case "order-tab":
        filters.status = el.dataset.status;
        filters.page = 1;
        render();
        break;
      case "low-stock":
        closeModal();
        navigate("inventory");
        filters.status = "attention";
        render();
        break;
      case "alerts":
        alertsModal();
        break;
      case "global-search":
        globalSearchModal();
        break;
      case "search-product":
        closeModal();
        navigate("products");
        filters.search =
          store.state.products.find((p) => p.id === id)?.sku || "";
        render();
        break;
      case "theme": {
        const dark = document.documentElement.dataset.theme !== "dark";
        document.documentElement.dataset.theme = dark ? "dark" : "light";
        try {
          localStorage.setItem("stockflow.theme", dark ? "dark" : "light");
        } catch {}
        $(".theme-toggle").innerHTML = icon(dark ? "sun" : "moon");
        break;
      }
      case "menu":
        menuOpen = !menuOpen;
        document.body.classList.toggle("menu-open", menuOpen);
        break;
      case "help":
        showHelp();
        break;
      case "workspace":
        modal = { type: "workspace" };
        openModal(
          "Your local workspace",
          "A focused space for your fictional store.",
          `<div class="workspace-details"><span class="avatar admin">AM</span><h3>Alex Morgan</h3><p>Workspace admin · Demo store</p><div class="form-callout">${icon("check")}Browser storage is active. Changes persist after refresh in this browser. No login or server is required.</div><p class="muted">This demo is for one admin. There is no authentication, payment processing, or cross-device sync.</p></div><div class="modal-footer"><button class="btn primary" data-action="close-modal">Back to workspace</button></div>`,
        );
        break;
    }
  } catch (error) {
    if ($("#form-error")) $("#form-error").textContent = error.message;
    else toast(error.message, "error");
  }
});
document.addEventListener("input", (e) => {
  if (e.target.matches("[data-filter]") && e.target.tagName === "INPUT") {
    filters[e.target.dataset.filter] = e.target.value;
    filters.page = 1;
    render();
  }
  if (e.target.closest("#order-form")) updateDraftTotal();
  if (e.target.id === "global-query") globalSearch(e.target.value);
});
document.addEventListener("change", (e) => {
  if (e.target.matches("select[data-filter]")) {
    filters[e.target.dataset.filter] = e.target.value;
    filters.page = 1;
    render();
  }
  if (e.target.closest("#order-form")) updateDraftTotal();
});
document.addEventListener("submit", async (e) => {
  if (!e.target.closest("#modal-root")) return;
  e.preventDefault();
  const form = e.target,
    data = Object.fromEntries(new FormData(form)),
    context = modal;
  const submit = $('[type="submit"]', form);
  if (submit) {
    submit.disabled = true;
    submit.classList.add("is-loading");
  }
  try {
    switch (form.getAttribute("id")) {
      case "product-form":
        context.id
          ? store.editProduct(context.id, data)
          : store.addProduct(data);
        closeModal();
        toast(
          context.id
            ? "Product details updated."
            : "New product added to your catalog.",
        );
        break;
      case "adjust-form":
        store.adjustStock(
          context.id,
          data.direction,
          data.quantity,
          data.reason,
        );
        closeModal();
        toast("Stock adjusted. History updated.");
        break;
      case "threshold-form":
        store.setThreshold(context.id, data.threshold);
        closeModal();
        toast("Low-stock threshold updated.");
        break;
      case "order-form":
        saveOrderDraft();
        {
          const id = store.createOrder(orderDraft);
          orderDetails(id);
          toast("Order created. Stock reserved.");
        }
        break;
      case "status-form":
        store.setOrderStatus(data.id, data.status);
        orderDetails(data.id);
        toast("Order status updated.");
        break;
      case "import-form": {
        const file = form.elements.file.files[0];
        if (!file) throw new Error("Choose a CSV file.");
        if (file.size > 2 * 1024 * 1024)
          throw new Error("File must be smaller than 2 MB.");
        const text = await file.text();
        const rows = parseCSV(text);
        store.importProducts(rows);
        closeModal();
        toast(`Imported ${rows.length} products. Your catalog is up to date.`);
        break;
      }
    }
  } catch (error) {
    const target = $("#form-error");
    if (target)
      target.textContent =
        error.name === "QuotaExceededError"
          ? "Browser storage is full. Export your data and free up space. No changes were saved."
          : error.message;
    else toast(error.message, "error");
  } finally {
    if (submit?.isConnected) {
      submit.disabled = false;
      submit.classList.remove("is-loading");
    }
  }
});
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && store) {
    e.preventDefault();
    globalSearchModal();
  }
  if (e.key === "Escape" && menuOpen) {
    menuOpen = false;
    document.body.classList.remove("menu-open");
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY) {
    toast(
      "Workspace changed in another tab. Reload to use the latest data.",
      "error",
    );
    $(".page-footer").innerHTML =
      '<span class="danger-text">Data changed in another tab. Reload before editing.</span><button class="text-btn" onclick="location.reload()">Reload workspace</button>';
  }
});
if (store) {
  shell();
  render();
  store.subscribe(render);
}
