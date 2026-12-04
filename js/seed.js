import { blankState, createStore } from "./store.js";
export function demoState() {
  let date = new Date();
  const store = createStore({
    initial: blankState(),
    now: () => date.toISOString(),
  });
  const specs = [
    ["Studio Headphones", "AUD-001", "Electronics", 129, 52, 10, "headphones"],
    ["Everyday Backpack", "BAG-002", "Accessories", 79, 43, 10, "backpack"],
    ["Ceramic Coffee Mug", "HOM-003", "Home & Living", 24, 67, 15, "cup"],
    ["Mechanical Keyboard", "TEC-004", "Electronics", 149, 31, 8, "keyboard"],
    ["Essential Cotton Tee", "APP-005", "Apparel", 32, 58, 12, "shirt"],
    ["Minimal Desk Lamp", "HOM-006", "Home & Living", 65, 26, 8, "lamp"],
    ["Wireless Mouse", "TEC-007", "Electronics", 45, 11, 10, "mouse"],
    ["Canvas Tote Bag", "BAG-008", "Accessories", 28, 8, 10, "bag"],
    ["Insulated Water Bottle", "LIF-009", "Lifestyle", 35, 38, 10, "bottle"],
    ["Linen Notebook", "STA-010", "Stationery", 18, 6, 8, "book"],
    ["Classic Sunglasses", "ACC-011", "Accessories", 59, 0, 5, "glasses"],
    ["Desk Organizer", "HOM-012", "Home & Living", 38, 22, 8, "box"],
  ];
  date = new Date(Date.now() - 14 * 86400000);
  const ids = specs.map(([name, sku, category, price, stock, threshold]) =>
    store.addProduct({ name, sku, category, price, stock, threshold }),
  );
  
  const customers = [
    ["Olivia Rhye", "olivia@example.com"],
    ["Phoenix Baker", "phoenix@example.com"],
    ["Lana Steiner", "lana@example.com"],
    ["Demi Wilkinson", "demi@example.com"],
    ["Drew Cano", "drew@example.com"],
    ["Natali Craig", "natali@example.com"],
    ["Andi Lane", "andi@example.com"],
    ["Kate Morrison", "kate@example.com"],
    ["Alex Morgan", "alex@example.com"],
    ["Sam Wilson", "sam@example.com"],
    ["Jamie Chen", "jamie@example.com"],
    ["Taylor Reed", "taylor@example.com"],
  ];
  customers.forEach(([name, email], index) => {
    date = new Date();
    date.setDate(date.getDate() - (6 - Math.floor(index / 2)));
    date.setHours(9 + (index % 7), 12, 0, 0);
    if (date > new Date()) date = new Date();
    const id = store.createOrder({
      name,
      email,
      items: [
        { productId: ids[index % 6], quantity: (index % 3) + 1 },
        { productId: ids[(index + 2) % 6], quantity: 1 },
      ],
    });
    if (index < 8) store.setOrderStatus(id, "Completed");
    else if (index === 8) store.setOrderStatus(id, "Cancelled");
    else if (index < 11) store.setOrderStatus(id, "Processing");
  });
  date = new Date();
  store.adjustStock(ids[6], "remove", 4, "Quality check: damaged packaging");
  return store.state;
}
