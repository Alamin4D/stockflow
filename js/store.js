export const STORAGE_KEY = "stockflow.v1";
export const STATUSES = ["Pending", "Processing", "Completed", "Cancelled"];
export const uid = (prefix) => `${prefix}-${globalThis.crypto.randomUUID()}`;
export const blankState = () => ({
  version: 1,
  products: [],
  orders: [],
  movements: [],
  activities: [],
});
export const money = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    value / 100,
  );
const required = (value, label, max = 120) => {
  const text = String(value ?? "").trim();
  if (!text || text.length > max)
    throw new Error(`${label} is required (maximum ${max} characters).`);
  return text;
};
const integer = (value, label, min = 0) => {
  if (
    value === "" ||
    value === null ||
    typeof value === "boolean" ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) < min ||
    Number(value) > 100000000
  )
    throw new Error(
      `${label} must be a whole number from ${min} to 100,000,000.`,
    );
  return Number(value);
};
export function priceToCents(value) {
  const text = String(value ?? "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text))
    throw new Error(
      "Price must be a non-negative number with up to two decimals.",
    );
  const cents = Math.round(Number(text) * 100);
  if (!Number.isSafeInteger(cents) || cents > 100000000)
    throw new Error("Price must be at most $1,000,000.");
  return cents;
}
export function validateState(s) {
  if (
    !s ||
    s.version !== 1 ||
    !["products", "orders", "movements", "activities"].every((k) =>
      Array.isArray(s[k]),
    )
  )
    throw new Error("Saved data has an unsupported format.");
  const unique = (list) => new Set(list.map((x) => x.id)).size === list.length;
  for (const key of ["products", "orders", "movements", "activities"])
    if (!unique(s[key]) || s[key].some((x) => typeof x.id !== "string"))
      throw new Error("Saved data contains invalid identifiers.");
  for (const p of s.products) {
    if (
      typeof p.name !== "string" ||
      typeof p.sku !== "string" ||
      typeof p.category !== "string" ||
      !p.name ||
      !p.sku ||
      !p.category ||
      !Number.isSafeInteger(p.price) ||
      p.price < 0 ||
      !Number.isSafeInteger(p.stock) ||
      p.stock < 0 ||
      !Number.isSafeInteger(p.threshold) ||
      p.threshold < 0 ||
      typeof p.archived !== "boolean"
    )
      throw new Error("Saved product data is invalid.");
  }
  if (
    new Set(s.products.map((p) => p.sku.toUpperCase())).size !==
    s.products.length
  )
    throw new Error("Saved SKUs must be unique.");
  const ids = new Set(s.products.map((p) => p.id));
  for (const o of s.orders) {
    if (
      !STATUSES.includes(o.status) ||
      !o.customer?.name ||
      typeof o.customer.email !== "string" ||
      !Array.isArray(o.items) ||
      !o.items.length ||
      !Number.isFinite(Date.parse(o.createdAt)) ||
      !Number.isSafeInteger(o.total) ||
      o.total < 0 ||
      o.items.some(
        (i) =>
          !ids.has(i.productId) ||
          typeof i.name !== "string" ||
          typeof i.sku !== "string" ||
          !Number.isSafeInteger(i.quantity) ||
          i.quantity < 1 ||
          !Number.isSafeInteger(i.price) ||
          i.price < 0,
      ) ||
      o.items.reduce((sum, i) => sum + i.price * i.quantity, 0) !== o.total
    )
      throw new Error("Saved order data is invalid.");
  }
  for (const a of s.activities)
    if (
      typeof a.description !== "string" ||
      !Number.isFinite(Date.parse(a.createdAt))
    )
      throw new Error("Saved activity data is invalid.");
  for (const m of s.movements)
    if (
      !ids.has(m.productId) ||
      !Number.isSafeInteger(m.delta) ||
      !Number.isSafeInteger(m.balance) ||
      m.balance < 0 ||
      typeof m.reason !== "string" ||
      !Number.isFinite(Date.parse(m.createdAt))
    )
      throw new Error("Saved stock history is invalid.");
  return s;
}
export function createStore({
  storage,
  initial = blankState(),
  now = () => new Date().toISOString(),
} = {}) {
  let raw = storage?.getItem(STORAGE_KEY);
  let state = validateState(raw ? JSON.parse(raw) : structuredClone(initial));
  if (!raw && storage) storage.setItem(STORAGE_KEY, JSON.stringify(state));
  const subscribers = new Set();
  const activity = (s, type, description) =>
    s.activities.unshift({
      id: uid("ACT"),
      type,
      description,
      createdAt: now(),
    });
  const movement = (s, p, delta, reason, reference = "") =>
    s.movements.unshift({
      id: uid("MOV"),
      productId: p.id,
      delta,
      balance: p.stock,
      reason,
      reference,
      createdAt: now(),
    });
  function transact(action) {
    // Persist before publishing: quota failures cannot leave the UI ahead of disk.
    // Reject stale tabs rather than silently overwriting another tab's changes.
    if (storage && storage.getItem(STORAGE_KEY) !== JSON.stringify(state))
      throw new Error(
        "Data changed in another tab. Reload before making changes.",
      );
    const draft = structuredClone(state);
    const result = action(draft);
    validateState(draft);
    if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(draft));
    state = draft;
    subscribers.forEach((fn) => fn());
    return result;
  }
  const product = (s, id, archived = false) => {
    const p = s.products.find((p) => p.id === id && (archived || !p.archived));
    if (!p) throw new Error("Product not found.");
    return p;
  };
  function productFields(s, data, except) {
    const name = required(data.name, "Product name");
    const sku = required(data.sku, "SKU", 40).toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9._-]*$/.test(sku))
      throw new Error(
        "SKU can contain letters, numbers, dots, hyphens and underscores.",
      );
    if (s.products.some((p) => p.sku.toUpperCase() === sku && p.id !== except))
      throw new Error("This SKU already exists, including archived products.");
    return {
      name,
      sku,
      category: required(data.category, "Category", 50),
      price: priceToCents(data.price),
      threshold: integer(data.threshold, "Low-stock threshold"),
    };
  }
  const api = {
    get state() {
      return structuredClone(state);
    },
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
    addProduct(data) {
      return transact((s) => {
        const p = {
          ...productFields(s, data),
          stock: integer(data.stock, "Opening stock"),
          id: uid("PRD"),
          archived: false,
          createdAt: now(),
        };
        s.products.push(p);
        movement(s, p, p.stock, "Opening stock");
        activity(s, "product", `Created product “${p.name}” (${p.sku}).`);
        return p.id;
      });
    },
    editProduct(id, data) {
      return transact((s) => {
        const p = product(s, id);
        Object.assign(p, productFields(s, data, id));
        activity(s, "product", `Updated product “${p.name}” (${p.sku}).`);
      });
    },
    deleteProduct(id) {
      return transact((s) => {
        const p = product(s, id);
        if (
          s.orders.some(
            (o) =>
              ["Pending", "Processing"].includes(o.status) &&
              o.items.some((i) => i.productId === id),
          )
        )
          throw new Error(
            "Resolve active orders for this product before deleting it.",
          );
        p.archived = true;
        activity(
          s,
          "product",
          `Deleted product “${p.name}”. Historical records retained.`,
        );
      });
    },
    adjustStock(id, direction, quantity, reason) {
      return transact((s) => {
        if (!["add", "remove"].includes(direction))
          throw new Error("Choose a valid adjustment type.");
        const p = product(s, id),
          amount = integer(quantity, "Quantity", 1),
          note = required(reason, "Adjustment reason", 250);
        const delta = direction === "add" ? amount : -amount;
        if (p.stock + delta < 0)
          throw new Error(
            `Insufficient stock. Only ${p.stock} units available.`,
          );
        if (p.stock + delta > 100000000)
          throw new Error("Stock limit exceeded.");
        p.stock += delta;
        movement(s, p, delta, note);
        activity(
          s,
          "inventory",
          `${delta > 0 ? "Added" : "Removed"} ${amount} units ${delta > 0 ? "to" : "from"} “${p.name}”: ${note}`,
        );
      });
    },
    setThreshold(id, threshold) {
      return transact((s) => {
        const p = product(s, id);
        p.threshold = integer(threshold, "Low-stock threshold");
        activity(
          s,
          "inventory",
          `Set low-stock threshold for “${p.name}” to ${p.threshold}.`,
        );
      });
    },
    createOrder(data) {
      return transact((s) => {
        const name = required(data.name, "Customer name", 100),
          email = required(data.email, "Email", 150);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
          throw new Error("Enter a valid customer email.");
        if (!Array.isArray(data.items) || !data.items.length)
          throw new Error("Add at least one product.");
        const quantities = new Map();
        for (const i of data.items)
          quantities.set(
            i.productId,
            (quantities.get(i.productId) || 0) +
              integer(i.quantity, "Quantity", 1),
          );
        const items = [...quantities].map(([id, quantity]) => {
          const p = product(s, id);
          if (p.stock < quantity)
            throw new Error(
              `Not enough stock for ${p.name}. Available: ${p.stock}.`,
            );
          return {
            productId: p.id,
            name: p.name,
            sku: p.sku,
            price: p.price,
            quantity,
          };
        });
        const number =
          Math.max(1040, ...s.orders.map((o) => o.number || 0)) + 1;
        const o = {
          id: uid("ORD"),
          number,
          customer: { name, email },
          items,
          status: "Pending",
          total: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
          createdAt: now(),
          updatedAt: now(),
        };
        if (!Number.isSafeInteger(o.total))
          throw new Error("Order value exceeds supported limit.");
        for (const i of items) {
          const p = product(s, i.productId);
          p.stock -= i.quantity;
          movement(s, p, -i.quantity, "Order placed", `SF-${number}`);
        }
        s.orders.unshift(o);
        activity(
          s,
          "order",
          `Created order #SF-${number} for ${name} (${money(o.total)}).`,
        );
        return o.id;
      });
    },
    setOrderStatus(id, status) {
      return transact((s) => {
        const o = s.orders.find((o) => o.id === id);
        if (!o) throw new Error("Order not found.");
        if (!STATUSES.includes(status))
          throw new Error("Invalid order status.");
        if (o.status === status) return;
        if (["Cancelled", "Completed"].includes(o.status))
          throw new Error(`${o.status} orders cannot change status.`);
        if (o.status === "Processing" && status === "Pending")
          throw new Error("A processing order cannot return to Pending.");
        if (status === "Cancelled") {
          for (const i of o.items) {
            const p = product(s, i.productId, true);
            p.stock += i.quantity;
            movement(
              s,
              p,
              i.quantity,
              "Order cancelled — stock restored",
              `SF-${o.number}`,
            );
          }
          activity(
            s,
            "cancellation",
            `Cancelled order #SF-${o.number}; stock restored once.`,
          );
        } else
          activity(
            s,
            "status",
            `Order #SF-${o.number}: ${o.status} → ${status}.`,
          );
        o.status = status;
        o.updatedAt = now();
      });
    },
    importProducts(rows) {
      return transact((s) => {
        if (!rows.length || rows.length > 2000)
          throw new Error("Import between 1 and 2,000 products.");
        for (const row of rows) {
          const p = {
            ...productFields(s, row),
            stock: integer(row.stock, "Stock"),
            id: uid("PRD"),
            archived: false,
            createdAt: now(),
          };
          s.products.push(p);
          movement(s, p, p.stock, "CSV import opening stock");
        }
        activity(s, "product", `Imported ${rows.length} products from CSV.`);
      });
    },
  };
  return api;
}
export function analytics(state) {
  const products = state.products.filter((p) => !p.archived),
    completed = state.orders.filter((o) => o.status === "Completed");
  const sellers = new Map();
  for (const o of completed)
    for (const i of o.items) {
      const prior = sellers.get(i.productId) || {
        id: i.productId,
        name: i.name,
        quantity: 0,
        revenue: 0,
      };
      prior.quantity += i.quantity;
      prior.revenue += i.price * i.quantity;
      sellers.set(i.productId, prior);
    }
  return {
    products,
    orders: state.orders.length,
    revenue: completed.reduce((s, o) => s + o.total, 0),
    lowStock: products.filter((p) => p.stock <= p.threshold),
    outOfStock: products.filter((p) => p.stock === 0),
    stockValue: products.reduce((s, p) => s + p.stock * p.price, 0),
    units: products.reduce((s, p) => s + p.stock, 0),
    topSellers: [...sellers.values()].sort((a, b) => b.quantity - a.quantity),
  };
}
export function parseCSV(text) {
  const rows = [];
  let row = [],
    field = "",
    quoted = false;
  const source = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '"') {
      if (quoted && source[i + 1] === '"') {
        field += '"';
        i++;
      } else if (quoted || field === "") quoted = !quoted;
      else throw new Error("Invalid CSV quote.");
    } else if (c === "," && !quoted) {
      row.push(field);
      field = "";
    } else if (c === "\n" && !quoted) {
      row.push(field);
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (quoted) throw new Error("CSV has an unclosed quotation mark.");
  row.push(field);
  if (row.some((x) => x.trim())) rows.push(row);
  const headers = rows.shift()?.map((h) => h.trim().toLowerCase());
  const expected = ["name", "sku", "category", "price", "stock", "threshold"];
  if (
    !headers ||
    expected.some((h) => !headers.includes(h)) ||
    new Set(headers).size !== headers.length
  )
    throw new Error(`CSV needs columns: ${expected.join(", ")}.`);
  return rows.map((r, index) => {
    if (r.length !== headers.length)
      throw new Error(`CSV row ${index + 2} has the wrong column count.`);
    return Object.fromEntries(headers.map((h, i) => [h, r[i].trim()]));
  });
}

export const toCSV = (rows) =>
  rows
    .map((row) =>
      row
        .map((value) => {
          let text = String(value ?? "");
          if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
          return `"${text.replaceAll('"', '""')}"`;
        })
        .join(","),
    )
    .join("\r\n");
