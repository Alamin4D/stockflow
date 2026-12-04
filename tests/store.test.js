import test from "node:test";
import assert from "node:assert/strict";
import {
  createStore,
  blankState,
  analytics,
  priceToCents,
  parseCSV,
  toCSV,
  STORAGE_KEY,
  validateState,
} from "../js/store.js";
import { demoState } from "../js/seed.js";
function setup(storage) {
  const store = createStore({
    storage,
    initial: blankState(),
    now: () => "2026-12-04T10:00:00.000Z",
  });
  const id = store.addProduct({
    name: "Test Product",
    sku: "TEST-01",
    category: "Testing",
    price: "19.99",
    stock: 10,
    threshold: 3,
  });
  const order = (items = [{ productId: id, quantity: 2 }]) =>
    store.createOrder({
      name: "Fictional Buyer",
      email: "buyer@example.com",
      items,
    });
  return { store, id, order };
}
function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  };
}
test("demo seed is valid and every stock movement reconciles to current stock", () => {
  const s = demoState();
  validateState(s);
  assert.equal(s.products.length, 12);
  assert.equal(s.orders.length, 12);
  for (const p of s.products)
    assert.equal(
      s.movements
        .filter((m) => m.productId === p.id)
        .reduce((sum, m) => sum + m.delta, 0),
      p.stock,
    );
});
test("products receive unique IDs and opening stock history", () => {
  const { store, id } = setup();
  const other = store.addProduct({
    name: "Other",
    sku: "OTHER",
    category: "Testing",
    price: "1",
    stock: 1,
    threshold: 0,
  });
  assert.notEqual(id, other);
  assert.equal(store.state.movements.length, 2);
  assert.match(store.state.activities[0].description, /Other/);
});
test("SKU uniqueness is case insensitive and whitespace normalized", () => {
  const { store } = setup();
  assert.throws(
    () =>
      store.addProduct({
        name: "Duplicate",
        sku: " test-01 ",
        category: "Testing",
        price: 1,
        stock: 1,
        threshold: 0,
      }),
    /already exists/,
  );
});
test("invalid product fields cannot partially mutate state", () => {
  const { store } = setup();
  const before = store.state;
  for (const invalid of [
    { name: "" },
    { sku: "bad space" },
    { category: "" },
    { price: "1.234" },
    { stock: -1 },
    { stock: 1.5 },
    { threshold: -1 },
    { name: "x".repeat(121) },
  ]) {
    assert.throws(() =>
      store.addProduct({
        name: "Test",
        sku: "VALID",
        category: "Testing",
        price: 1,
        stock: 1,
        threshold: 0,
        ...invalid,
      }),
    );
    assert.deepEqual(store.state, before);
  }
});
test("price conversion uses integer cents and rejects invalid numeric strings", () => {
  assert.equal(priceToCents("0.29"), 29);
  assert.equal(priceToCents("19.99"), 1999);
  assert.equal(priceToCents("0"), 0);
  for (const value of [
    "NaN",
    "Infinity",
    "-1",
    "1e3",
    "1.001",
    "",
    "1000000.01",
  ])
    assert.throws(() => priceToCents(value));
});
test("product updates do not overwrite stock", () => {
  const { store, id } = setup();
  store.editProduct(id, {
    name: "Renamed",
    sku: "RENAMED",
    category: "New",
    price: "25",
    threshold: 4,
    stock: 999,
  });
  const p = store.state.products[0];
  assert.equal(p.stock, 10);
  assert.equal(p.price, 2500);
  assert.equal(p.name, "Renamed");
});
test("stock adjustments maintain history with a running balance", () => {
  const { store, id } = setup();
  store.adjustStock(id, "add", 5, "Delivery");
  store.adjustStock(id, "remove", 3, "Damaged");
  assert.equal(store.state.products[0].stock, 12);
  assert.equal(store.state.movements[0].delta, -3);
  assert.equal(store.state.movements[0].balance, 12);
});
test("stock can reach zero but never become negative", () => {
  const { store, id } = setup();
  store.adjustStock(id, "remove", 10, "Stock take");
  assert.equal(store.state.products[0].stock, 0);
  const before = store.state;
  assert.throws(
    () => store.adjustStock(id, "remove", 1, "Damage"),
    /Insufficient/,
  );
  assert.deepEqual(store.state, before);
});
test("adjustments require a reason, positive integer, and valid direction", () => {
  const { store, id } = setup();
  for (const args of [
    ["add", 1, ""],
    ["add", 0, "X"],
    ["add", 1.5, "X"],
    ["add", -1, "X"],
    ["other", 1, "X"],
  ])
    assert.throws(() => store.adjustStock(id, ...args));
});
test("threshold edits change low-stock classification including zero", () => {
  const { store, id } = setup();
  assert.equal(analytics(store.state).lowStock.length, 0);
  store.setThreshold(id, 10);
  assert.equal(analytics(store.state).lowStock.length, 1);
  store.setThreshold(id, 0);
  assert.equal(analytics(store.state).lowStock.length, 0);
});
test("creating an order reduces stock and snapshots name and price", () => {
  const { store, id, order } = setup();
  const oid = order();
  assert.equal(store.state.products[0].stock, 8);
  const o = store.state.orders.find((o) => o.id === oid);
  assert.equal(o.total, 3998);
  assert.equal(o.status, "Pending");
  assert.equal(o.items[0].name, "Test Product");
  store.editProduct(id, {
    name: "Updated",
    sku: "TEST-01",
    category: "Testing",
    price: "99",
    threshold: 3,
  });
  assert.equal(store.state.orders[0].items[0].price, 1999);
  assert.equal(store.state.orders[0].items[0].name, "Test Product");
});
test("order fails atomically if ANY product has insufficient stock", () => {
  const { store, id, order } = setup();
  const other = store.addProduct({
    name: "Limited",
    sku: "LIMIT",
    category: "Testing",
    price: 1,
    stock: 0,
    threshold: 0,
  });
  const before = store.state;
  assert.throws(
    () =>
      order([
        { productId: id, quantity: 1 },
        { productId: other, quantity: 1 },
      ]),
    /Not enough/,
  );
  assert.deepEqual(store.state, before);
});
test("duplicate product rows merge before availability is checked", () => {
  const { store, id, order } = setup();
  assert.throws(
    () =>
      order([
        { productId: id, quantity: 6 },
        { productId: id, quantity: 5 },
      ]),
    /Not enough/,
  );
  assert.equal(store.state.products[0].stock, 10);
  order([
    { productId: id, quantity: 2 },
    { productId: id, quantity: 3 },
  ]);
  assert.equal(store.state.orders[0].items.length, 1);
  assert.equal(store.state.orders[0].items[0].quantity, 5);
  assert.equal(store.state.products[0].stock, 5);
});
test("orders reject missing items, invalid customer and bad quantities", () => {
  const { store, id, order } = setup();
  for (const quantity of [0, -1, 1.2, "", NaN])
    assert.throws(() => order([{ productId: id, quantity }]));
  assert.throws(() => order([]), /at least/);
  assert.throws(() =>
    store.createOrder({
      name: "",
      email: "bad",
      items: [{ productId: id, quantity: 1 }],
    }),
  );
  assert.throws(
    () =>
      store.createOrder({
        name: "X",
        email: "bad",
        items: [{ productId: id, quantity: 1 }],
      }),
    /email/,
  );
});
test("unknown product fails without a partial order", () => {
  const { store, order } = setup();
  assert.throws(
    () => order([{ productId: "missing", quantity: 1 }]),
    /not found/,
  );
  assert.equal(store.state.orders.length, 0);
});
test("cancellation restores stock once, repeated cancellation is idempotent", () => {
  const { store, order } = setup();
  const id = order();
  store.setOrderStatus(id, "Cancelled");
  assert.equal(store.state.products[0].stock, 10);
  const before = store.state;
  store.setOrderStatus(id, "Cancelled");
  assert.deepEqual(store.state, before);
  assert.equal(
    store.state.movements.filter((m) => m.reason.startsWith("Order cancelled"))
      .length,
    1,
  );
});
test("cancelled orders cannot reopen or complete", () => {
  const { store, order } = setup();
  const id = order();
  store.setOrderStatus(id, "Cancelled");
  assert.throws(() => store.setOrderStatus(id, "Pending"), /cannot/);
  assert.throws(() => store.setOrderStatus(id, "Completed"), /cannot/);
});
test("completed orders cannot return to Pending, Processing or Cancelled", () => {
  const { store, order } = setup();
  const id = order();
  store.setOrderStatus(id, "Completed");
  for (const status of ["Pending", "Processing", "Cancelled"])
    assert.throws(() => store.setOrderStatus(id, status), /cannot/);
  assert.equal(store.state.products[0].stock, 8);
});
test("Processing may complete or cancel but cannot return to Pending", () => {
  const { store, order } = setup();
  const id = order();
  store.setOrderStatus(id, "Processing");
  assert.throws(() => store.setOrderStatus(id, "Pending"), /cannot/);
  store.setOrderStatus(id, "Completed");
  assert.equal(store.state.orders[0].status, "Completed");
});
test("invalid status is rejected", () => {
  const { store, order } = setup();
  const id = order();
  assert.throws(() => store.setOrderStatus(id, "Shipped"), /Invalid/);
});
test("product deletion is blocked while active orders reference it", () => {
  const { store, id, order } = setup();
  const oid = order();
  assert.throws(() => store.deleteProduct(id), /active orders/);
  store.setOrderStatus(oid, "Completed");
  store.deleteProduct(id);
  assert.equal(analytics(store.state).products.length, 0);
  assert.equal(store.state.orders[0].items[0].name, "Test Product");
  assert.equal(store.state.products.length, 1);
});
test("archived SKUs cannot be reused, and archived products cannot be ordered", () => {
  const { store, id, order } = setup();
  store.deleteProduct(id);
  assert.throws(
    () =>
      store.addProduct({
        name: "Reused",
        sku: "TEST-01",
        category: "Testing",
        price: 1,
        stock: 1,
        threshold: 0,
      }),
    /already exists/,
  );
  assert.throws(() => order(), /not found/);
});
test("dashboard revenue and top-sellers include only completed orders", () => {
  const { store, order } = setup();
  order();
  const completed = order();
  store.setOrderStatus(completed, "Completed");
  const cancelled = order();
  store.setOrderStatus(cancelled, "Cancelled");
  const a = analytics(store.state);
  assert.equal(a.orders, 3);
  assert.equal(a.revenue, 3998);
  assert.equal(a.topSellers[0].quantity, 2);
  assert.equal(a.topSellers[0].revenue, 3998);
  assert.equal(a.units, 6);
});
test("LocalStorage persistence survives creating a new store instance", () => {
  const storage = memoryStorage();
  const { store, order } = setup(storage);
  order();
  const reloaded = createStore({ storage });
  assert.deepEqual(reloaded.state, store.state);
});
test("quota failure does not mutate in-memory state", () => {
  const storage = memoryStorage();
  const { store, id } = setup(storage),
    before = store.state;
  storage.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  assert.throws(() => store.adjustStock(id, "add", 1, "X"), /Quota/);
  assert.deepEqual(store.state, before);
});
test("stale tab cannot overwrite a newer transaction", () => {
  const storage = memoryStorage();
  const { store, id } = setup(storage);
  const second = createStore({ storage });
  second.adjustStock(id, "add", 1, "Other tab");
  assert.throws(
    () => store.adjustStock(id, "remove", 1, "Stale"),
    /another tab/,
  );
  assert.equal(createStore({ storage }).state.products[0].stock, 11);
});
test("corrupt storage is rejected without overwriting original", () => {
  const storage = memoryStorage();
  storage.setItem(STORAGE_KEY, '{"broken":true}');
  assert.throws(() => createStore({ storage }), /unsupported/);
  assert.equal(storage.getItem(STORAGE_KEY), '{"broken":true}');
});
test("external state mutations do not mutate the store", () => {
  const { store } = setup();
  const s = store.state;
  s.products[0].stock = -10;
  assert.equal(store.state.products[0].stock, 10);
});
test("CSV parser supports BOM, CRLF, commas, escaped quotes and newlines", () => {
  const rows = parseCSV(
    '\uFEFFname,sku,category,price,stock,threshold\r\n"Mug, \"\"Large\"\"",MUG,Home,12.50,5,2\r\n"Two\nLines",LINE,Home,1,2,0\r\n',
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].name, 'Mug, "Large"');
  assert.equal(rows[1].name, "Two\nLines");
});
test("CSV rejects missing columns, bad row counts and unclosed quotes", () => {
  assert.throws(() => parseCSV("name,sku\nX,Y"), /columns/);
  assert.throws(
    () => parseCSV("name,sku,category,price,stock,threshold\nX,Y,Z,1,2"),
    /column count/,
  );
  assert.throws(() => parseCSV('"unclosed'), /unclosed/);
});
test("bulk import is atomic, including duplicates within the file", () => {
  const { store } = setup();
  const row = {
      name: "Imported",
      sku: "NEW",
      category: "Test",
      price: "2.50",
      stock: "5",
      threshold: "2",
    },
    before = store.state;
  assert.throws(
    () => store.importProducts([row, { ...row }]),
    /already exists/,
  );
  assert.deepEqual(store.state, before);
  store.importProducts([row]);
  assert.equal(store.state.products.length, 2);
  assert.equal(store.state.products[1].price, 250);
});
test("CSV export escapes quotes and neutralizes spreadsheet formulas", () => {
  assert.equal(
    toCSV([["=SUM(A1)", 'Hello "world"', 2]]),
    '"\'=SUM(A1)","Hello ""world""","2"',
  );
});
test("all activity entries include a description and timestamp", () => {
  const { store, id, order } = setup();
  store.adjustStock(id, "add", 1, "X");
  const oid = order();
  store.setOrderStatus(oid, "Cancelled");
  for (const a of store.state.activities) {
    assert.ok(a.description);
    assert.ok(Number.isFinite(Date.parse(a.createdAt)));
  }
});

