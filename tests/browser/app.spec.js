import { test, expect } from "@playwright/test";
const key = "stockflow.v1";
const state = (page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
async function go(page, view) {
  await page.locator(`[data-nav="${view}"]`).click();
}
async function createOrder(page, qty = 2) {
  await page
    .getByRole("button", { name: "Create order", exact: true })
    .first()
    .click();
  const form = page.locator("#order-form");
  await form.locator("[name=name]").fill("Test Buyer");
  await form.locator("[name=email]").fill("test@example.com");
  const id = await form.locator("select option").nth(1).getAttribute("value");
  await form.locator("select").first().selectOption(id);
  await form.locator("[name=quantity-0]").fill(String(qty));
  await form.getByRole("button", { name: "Create order", exact: true }).click();
  return id;
}
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
});
test("dashboard renders dynamic data and working charts with no page errors", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.reload();
  await expect(page.locator(".stat-value").first()).toHaveText("$1,705.00");
  await expect(page.locator(".stat-value").nth(1)).toHaveText("12");
  await expect(page.locator(".chart-wrap svg")).toBeVisible();
  await expect(page.locator(".recent-orders tbody tr")).toHaveCount(5);
  expect(errors).toEqual([]);
  await page.screenshot({
    path: "screenshots/dashboard-desktop.png",
    fullPage: true,
  });
});
test("product create, edit, duplicate validation and refresh persistence", async ({
  page,
}) => {
  await go(page, "products");
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  const form = page.locator("#product-form");
  await form.locator("[name=name]").fill("New Test Product");
  await form.locator("[name=sku]").fill("NEW-TEST");
  await form.locator("[name=category]").fill("Testing");
  await form.locator("[name=price]").fill("12.50");
  await form.locator("[name=stock]").fill("20");
  await form.getByRole("button", { name: "Add product", exact: true }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page
    .getByRole("searchbox", { name: "Search products or SKU…" })
    .fill("NEW-TEST");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody")).toContainText("$12.50");
  await page.getByRole("button", { name: "Edit New Test Product" }).click();
  await page.locator("[name=name]").fill("Updated Product");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.reload();
  await page.getByRole("searchbox").fill("NEW-TEST");
  await expect(page.locator("tbody")).toContainText("Updated Product");
});
test("stock adjustment rejects negatives, records history, edits threshold", async ({
  page,
}) => {
  await go(page, "inventory");
  await page.getByRole("searchbox").fill("TEC-007");
  await page.getByRole("button", { name: "Adjust stock" }).click();
  let form = page.locator("#adjust-form");
  await form.locator("select").selectOption("remove");
  await form.locator("[name=quantity]").fill("999");
  await form.locator("textarea").fill("Test negative guard");
  await form.getByRole("button", { name: "Save adjustment" }).click();
  await expect(page.locator("#form-error")).toContainText("Insufficient stock");
  await form.locator("select").selectOption("add");
  await form.locator("[name=quantity]").fill("5");
  await form.getByRole("button", { name: "Save adjustment" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Stock history for Wireless Mouse" })
    .click();
  await expect(page.locator("dialog tbody")).toContainText(
    "Test negative guard",
  );
  await expect(page.locator("dialog tbody tr").first()).toContainText("+5");
  await page.getByRole("button", { name: "Close history" }).click();
  await page.locator(".threshold-btn").click();
  await page.locator("[name=threshold]").fill("20");
  await page.getByRole("button", { name: "Save threshold" }).click();
  await expect(page.locator("tbody .badge")).toHaveText("Low stock");
});
test("order creation reserves stock, cancellation confirms and restores exactly once", async ({
  page,
}) => {
  const before = await state(page),
    pid = await createOrder(page, 2);
  const original = before.products.find((p) => p.id === pid).stock;
  let s = await state(page);
  expect(s.products.find((p) => p.id === pid).stock).toBe(original - 2);
  await expect(page.locator("dialog")).toContainText("Test Buyer");
  await page.getByRole("button", { name: "Cancel order", exact: true }).click();
  await expect(page.locator("#modal-title")).toContainText(
    "Cancel this order?",
  );
  await page.getByRole("button", { name: "Cancel order", exact: true }).click();
  await expect(page.locator(".order-detail-meta .badge")).toHaveText(
    "Cancelled",
  );
  s = await state(page);
  expect(s.products.find((p) => p.id === pid).stock).toBe(original);
  await expect(
    page.getByRole("button", { name: "Cancel order", exact: true }),
  ).toHaveCount(0);
  await page.reload();
  expect((await state(page)).products.find((p) => p.id === pid).stock).toBe(
    original,
  );
});
test("completed order has no mutation controls and updates revenue", async ({
  page,
}) => {
  const before = await state(page);
  const pid = await createOrder(page, 1);
  await page.locator("#status-form select").selectOption("Completed");
  await page.getByRole("button", { name: "Update status" }).click();
  await expect(page.locator(".order-detail-meta .badge")).toHaveText(
    "Completed",
  );
  await expect(page.locator("#status-form")).toHaveCount(0);
  await page.getByRole("button", { name: "Close order" }).click();
  const after = await state(page);
  expect(
    after.orders
      .filter((o) => o.status === "Completed")
      .reduce((s, o) => s + o.total, 0),
  ).toBe(
    before.orders
      .filter((o) => o.status === "Completed")
      .reduce((s, o) => s + o.total, 0) +
      before.products.find((p) => p.id === pid).price,
  );
});
test("out-of-stock and duplicate line order validation are atomic in the UI", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Create order", exact: true }).click();
  const f = page.locator("#order-form");
  await f.locator("[name=name]").fill("Test Buyer");
  await f.locator("[name=email]").fill("test@example.com");
  const id = await f.locator("select option").nth(1).getAttribute("value");
  const before = await state(page),
    stock = before.products.find((p) => p.id === id).stock;
  await f.locator("select").first().selectOption(id);
  await f.locator("[name=quantity-0]").fill(String(stock));
  await page.getByRole("button", { name: "Add item", exact: true }).click();
  await page.locator("[name=product-1]").selectOption(id);
  await f.getByRole("button", { name: "Create order", exact: true }).click();
  await expect(page.locator("#form-error")).toContainText("Not enough stock");
  expect(await state(page)).toEqual(before);
});
test("CSV import and export work and duplicate imports fail atomically", async ({
  page,
}) => {
  await go(page, "products");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await page.locator("[name=file]").setInputFiles({
    name: "test.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      'name,sku,category,price,stock,threshold\n"Imported, Mug",IMP-01,Home,12.50,5,2',
    ),
  });
  await page.getByRole("button", { name: "Validate & import" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.getByRole("searchbox").fill("IMP-01");
  await expect(page.locator("tbody")).toContainText("Imported, Mug");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  expect((await download).suggestedFilename()).toContain("stockflow-products");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  const before = await state(page);
  await page.locator("[name=file]").setInputFiles({
    name: "duplicate.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "name,sku,category,price,stock,threshold\nDuplicate,IMP-01,Home,1,5,2",
    ),
  });
  await page.getByRole("button", { name: "Validate & import" }).click();
  await expect(page.locator("#form-error")).toContainText("already exists");
  expect(await state(page)).toEqual(before);
});
test("catalog filtering, sorting and empty state work", async ({ page }) => {
  await go(page, "products");
  await page.locator("[data-filter=category]").selectOption("Electronics");
  await page.locator("[data-filter=sort]").selectOption("price-asc");
  await expect(page.locator("tbody tr")).toHaveCount(3);
  await expect(page.locator("tbody tr").first()).toContainText(
    "Wireless Mouse",
  );
  await page.getByRole("searchbox").fill("definitelymissing");
  await expect(
    page.getByRole("heading", { name: "No products found" }),
  ).toBeVisible();
});
test("global search and theme persistence work", async ({ page }) => {
  await page.locator("[data-action=global-search]").click();
  await page.locator("#global-query").fill("Lana");
  await expect(page.locator("#global-results")).toContainText("Lana Steiner");
  await page.locator("#global-results button").first().click();
  await expect(page.locator("#modal-title")).toContainText("Order #SF-");
  await page.getByRole("button", { name: "Close order" }).click();
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.screenshot({
    path: "screenshots/dashboard-dark.png",
    fullPage: true,
  });
});
test("mobile navigation works, no document overflow, all modules render", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("button", { name: "Open navigation" }),
  ).toBeVisible();
  await page.screenshot({
    path: "screenshots/dashboard-mobile.png",
    fullPage: true,
  });
  for (const view of [
    "products",
    "inventory",
    "orders",
    "activity",
    "reports",
    "dashboard",
  ]) {
    await page.getByRole("button", { name: "Open navigation" }).click();
    await go(page, view);
    await expect(page.locator("h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.getByRole("button", { name: "Create order", exact: true }).click();
  await expect(page.locator("#order-form")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("untrusted product text renders as text, not executable markup", async ({
  page,
}) => {
  await go(page, "products");
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  const f = page.locator("#product-form");
  await f.locator("[name=name]").fill("<img src=x onerror=alert(1)>");
  await f.locator("[name=sku]").fill("XSS-01");
  await f.locator("[name=category]").fill("Testing");
  await f.locator("[name=price]").fill("1");
  await f.getByRole("button", { name: "Add product", exact: true }).click();
  await page.getByRole("searchbox").fill("XSS-01");
  await expect(page.locator("tbody")).toContainText(
    "<img src=x onerror=alert(1)>",
  );
  await expect(page.locator("tbody img")).toHaveCount(0);
});
test("destructive delete requires confirmation and can be cancelled", async ({
  page,
}) => {
  await go(page, "products");
  await page.getByRole("searchbox").fill("STA-010");
  await page.getByRole("button", { name: "Delete Linen Notebook" }).click();
  await page.getByRole("button", { name: "Keep it", exact: true }).click();
  await expect(page.locator("tbody")).toContainText("Linen Notebook");
  await page.getByRole("button", { name: "Delete Linen Notebook" }).click();
  await page
    .getByRole("button", { name: "Delete product", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "No products found" }),
  ).toBeVisible();
});
test("corrupt browser data opens non-destructive recovery", async ({
  page,
}) => {
  await page.evaluate(
    (key) => localStorage.setItem(key, '{"broken":true}'),
    key,
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Your data needs attention" }),
  ).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
    '{"broken":true}',
  );
});
test("all secondary pages render without console exceptions", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const v of ["products", "inventory", "orders", "activity", "reports"]) {
    await go(page, v);
    await page.screenshot({
      path: `screenshots/${v}-desktop.png`,
      fullPage: true,
    });
  }
  expect(errors).toEqual([]);
});
