# AI usage — StockFlow

## Transparency

This project was produced in an AI-assisted development session using a helpful agent on **Arena.ai**. The assistant generated the initial HTML, CSS, JavaScript, automated tests, documentation and synthetic demo data; ran the tests; inspected screenshots; and corrected issues found during validation.

**This is not a claim of independent human authorship, candidate review, or candidate understanding.** The candidate must read, understand and test the code before submission, record any personal modifications, and be able to explain the implementation in an interview. No human testing or code changes are claimed in this document unless performed later and explicitly recorded.

## 1. Meaningful prompts / implementation briefs

The user's actual prompt was the supplied StockFlow assessment followed by **“ai ta banai daw modern and user friendly”** (build this, modern and user-friendly).

The following are the task's normalized AI implementation briefs used to structure this session. They document the substantive work requested from the assistant; **they are not fabricated quotations of six separate user chat messages**.

1. **Assessment implementation:** “Build the supplied StockFlow assessment as a functional application, not just a mockup, using HTML, CSS, ES6+ vanilla JavaScript, and LocalStorage. Cover all required modules and document setup.”
2. **UI design:** “Create a modern, user-friendly workspace with a persistent sidebar, warm off-white surfaces, forest-green accents, dynamic dashboard charts, responsive mobile navigation, accessible dialogs, useful empty states, and clear feedback. Avoid frontend frameworks and external runtime assets.”
3. **Inventory domain:** “Separate business logic from DOM code. Validate unique case-insensitive SKUs, whole quantities, integer-cent prices and editable low-stock thresholds. Record every stock movement with reason, timestamp and balance. Never allow negative stock.”
4. **Order invariants:** “Create multi-line orders atomically, merging duplicate product rows before checking stock. Capture historical names/SKUs/prices, reserve stock at creation, restore it once on cancellation, and make completed/cancelled states terminal.”
5. **Persistence and security:** “Publish mutations only after successful LocalStorage persistence. Handle quota errors and corrupt data without silently overwriting it, reject stale-tab writes, escape user content and protect CSV exports against spreadsheet formulas.”
6. **Bonuses and verification:** “Add CSV product import and report exports, low-stock notifications, dark mode, pure Node business tests, real Chromium end-to-end tests and desktop/mobile screenshots. Exercise invalid inputs and fix errors found by tests rather than assuming generated code works.”
7. **Handoff:** “Provide README setup and deployment instructions, an honest AI-usage record, actual test results and a downloadable source archive. Do not invent remote repository links, deployments, human review or a fake interaction transcript.”

## 2. Examples of generated code used

### Transactional draft updates — `js/store.js`

```js
const draft = structuredClone(state);
const result = action(draft);
validateState(draft);
if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(draft));
state = draft;
subscribers.forEach((fn) => fn());
return result;
```

The final implementation also checks for a stale browser tab before cloning. This prevents common sequential lost updates; it does not make LocalStorage a cross-tab transactional database.

### Combine duplicate order rows — `js/store.js`

```js
const quantities = new Map();
for (const i of data.items) {
  quantities.set(
    i.productId,
    (quantities.get(i.productId) || 0) + integer(i.quantity, "Quantity", 1),
  );
}
```

Each aggregated quantity is checked against stock before any decrement. Product snapshots are stored on the resulting order.

### Idempotent cancellation guard — `js/store.js`

```js
if (o.status === status) return;
if (["Cancelled", "Completed"].includes(o.status)) {
  throw new Error(`${o.status} orders cannot change status.`);
}
```

Only after those guards can the cancellation branch restore reserved quantities. The status change, stock restoration, movement history and activity log are persisted together.

### Browser regression test — `tests/browser/app.spec.js`

The generated cancellation test creates an order, checks the reduced stock, opens the destructive confirmation, confirms cancellation, checks restored stock, verifies that cancellation controls disappear, and refreshes to confirm the value was persisted.

## 3. Modifications made to generated code during this session

These corrections were made **by the assistant after testing/review**, not falsely attributed to the candidate:

| Initial implementation / assumption                                                                       | Correction                                                                                                                                      | Reason                                                                                                                    |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Form-submit dispatcher used `switch (form.id)` while the order-status form contained a control named `id` | Changed to `switch (form.getAttribute('id'))`                                                                                                   | HTML form named properties can shadow DOM properties. The browser test exposed that the status handler was not executing. |
| Dialog focus was moved by a 40 ms `setTimeout`                                                            | Focus the first field synchronously after `showModal()`                                                                                         | The delayed focus could steal focus while typing; a browser test showed email text ending up in the name field.           |
| Dashboard browser-test fixture expected `$2,513.00`                                                       | Corrected the seed expectation to `$1,705.00`; verified the completed-order calculation, and verified the completion delta against actual state | The generated expected number was wrong, not the completed-only revenue rule.                                             |
| Mobile screenshot was captured while the sidebar resize transition was still running                      | Browser tests request reduced motion; production CSS respects that preference                                                                   | Prevents an in-between transition frame from becoming the submitted mobile screenshot.                                    |
| Mobile breakpoint hid the theme toggle                                                                    | Kept the compact theme button available on mobile                                                                                               | Dark mode should not become inaccessible on smaller screens.                                                              |

## 4. How generated code was tested

### Automated business tests

Run `npm test` (Node's built-in test runner). It covers product IDs/validation/duplicates; cents conversion; stock non-negativity and history; thresholds; snapshot prices; all-or-nothing multi-product creation; duplicate product lines; invalid customers/quantities; cancellation once; terminal states; deletion safety; dynamic analytics; reload persistence; quota rollback; stale-tab detection; corruption handling; cloned readers; CSV parsing, import rollback and formula protection; timestamped logs.

### Automated browser tests

Run `npm run test:e2e -- --workers=2` after installing the Playwright Chromium browser and OS dependencies. Tests operate through actual forms and clicks. They cover dashboard rendering, product changes and refresh, stock adjustments/history, threshold edits, order reservation/cancellation, completed status, duplicate-row overselling, CSV upload/download, filtering/empty states, global search/theme persistence, mobile navigation/overflow, XSS text handling, delete confirmations, corruption recovery and secondary-module rendering.

Initial browser execution was blocked by missing Linux `libnspr4.so`. Installed Playwright's OS dependencies, then reran. This was an environment setup problem, not a passing test run.

Desktop/mobile/dark screenshots were generated from actual running browser pages. The assistant inspected the desktop/mobile output and corrected the mobile capture timing. See `TESTING.md` for final counts and scope.

## 5. Incorrect AI suggestion and handling

**Incorrect generated code:** dispatching forms with `form.id` was assumed safe even though the form had `<input name="id">`.

**Observed failure:** the browser test selected Completed and submitted the order-status form, but the order remained Pending. Pure domain tests passed, demonstrating why UI integration tests were necessary.

**Investigation and fix:** HTMLFormElement exposes named controls as properties, so a control named `id` can shadow `form.id`. Read the DOM attribute explicitly instead:

```js
// Incorrect in this form:
switch (form.id) {
  /* handlers */
}

// Final fix:
switch (form.getAttribute("id")) {
  /* handlers */
}
```

**Verification:** reran the completed-status browser test, then the full domain and browser suites. The fixed test verifies Completed is persisted, mutation controls are removed, and completed revenue increases by the captured product price.

A second actual AI error was the hard-coded expected seed revenue; it was corrected by checking the completed orders, not by changing business logic to fit the test.

## Candidate review — complete before submission

Not yet claimed as completed:

- [ ] I can explain all state transitions and stock history fields.
- [ ] I understand integer cents, cloned transactions and persistence failure handling.
- [ ] I personally reran the tests and manually exercised the live deployment.
- [ ] I made and recorded my own improvements, or clearly state that I made none.
- [ ] I reviewed the generated code and can explain it without relying on the assistant.
- [ ] I published the repository and verified a permanent deployment URL.

### Personal changes / additional prompts

Add your actual dates, prompts, code changes, reasons and test evidence here. Do not invent work or mark unchecked review items as complete without doing them.
