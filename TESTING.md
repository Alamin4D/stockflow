# StockFlow — verification record

## Executed in this development session

Environment: Node.js 20.20.2, Python 3.13.18, Playwright Chromium on Linux. Date: 2026-12-04 (user-local date).

| Check                                                                 | Result                                   |
| --------------------------------------------------------------------- | ---------------------------------------- |
| JavaScript syntax checks (`node --check`)                             | Passed                                   |
| Demo seed construction and stock reconciliation                       | Passed                                   |
| Domain tests (`npm test`)                                             | **33 passed / 0 failed**                 |
| Browser tests (`npm run test:e2e -- --workers=2`)                     | **14 passed / 0 failed**                 |
| Runtime browser page errors on tested page navigation                 | None observed                            |
| Formatting (`npm run format:check`)                                   | Passed                                   |
| Additional responsive smoke: 360, 768, 1024, 1440 px, all six modules | No document overflow or page exceptions  |
| npm dependency audit during install                                   | No vulnerabilities reported at that time |

The initial browser launch failed because the sandbox lacked Chromium OS libraries. `npx playwright install-deps chromium` installed them. Browser tests were then rerun normally.

The first functional browser run found an incorrect generated revenue-test fixture and a real status-form named-property collision. A later repeated run also exposed delayed dialog focus stealing input. The implementation and tests were corrected. The results above describe the **subsequent passing run**, not the initial failures.

## Domain coverage (33 cases)

- Valid synthetic seed and movement reconciliation for every product
- Unique product IDs, required fields, case-insensitive unique SKUs, bounds and atomic validation
- Safe cents conversion, historical price snapshots and stock-preserving product edits
- Positive/negative stock adjustments, running balance, no negative stock, reason requirements
- Low-stock threshold boundaries
- Immediate order stock reservation, multi-product rollback, duplicate-row aggregation
- Invalid customer/quantity/product rejection
- Exactly-once cancellation and irreversible terminal statuses
- Product deletion with active orders blocked, retained historical references and reserved SKUs
- Completed-only revenue/top sellers and current stock analytics
- LocalStorage reload, quota rollback, stale-tab protection and corrupt-state rejection
- Immutable reads
- BOM/CRLF/quoted CSV parsing; malformed input handling; all-or-nothing imports
- CSV quote escaping and spreadsheet formula protection
- Timestamped activity descriptions

## Browser coverage (14 cases)

1. Seeded dashboard totals, charts and recent order rows, no page exceptions
2. Create/edit a product and verify browser-refresh persistence
3. Reject over-removal, then adjust stock, inspect history and edit a threshold
4. Create order, verify reservation, confirm cancellation, verify restoration and refresh
5. Complete an order, remove mutation controls, verify revenue delta
6. Reject overselling from duplicate order lines without partial changes
7. CSV file upload, duplicate-import rejection and real download event
8. Category filtering, ascending price sorting and empty search state
9. Global search, order result selection and persistent dark mode
10. Mobile navigation through all six modules and document-overflow checks at 390 × 844
11. Product text containing HTML/XSS payload renders as inert text
12. Product deletion requires confirmation and can be abandoned
13. Corrupt data opens recovery without overwriting stored bytes
14. Every secondary module renders without page exceptions

## Screenshots

Browser tests write screenshots in `screenshots/`:

- Desktop viewport: **1440 × 1050**, full-page captures
- Mobile viewport: **390 × 844**, full-page capture
- Additional tablet capture: **768 × 1000**
- Light and dark dashboard; individual desktop modules

Reduced-motion mode is enabled for stable screenshots and also exercised against the application's reduced-motion CSS. Full-page files may be taller than the viewport.

## Known scope / not verified

- Automated tests use Chromium only. Safari, Firefox, screen-reader behavior and real touch devices have not been independently certified.
- Native dialog semantics, keyboard focus, visible outlines and a skip link are included; this is not a formal WCAG audit.
- The localStorage stale-tab guard is optimistic, not a cross-tab lock. Two truly simultaneous read/write sequences are not guaranteed serializable. The app targets one active editing tab.
- No server, authentication, payment flow, real customer data, cross-device sync, cost accounting, returns or refunds.
- No permanent public deployment/repository link was verified because none was created in this session.
- A passing suite does not replace the candidate's own code review or deployment smoke test.

## Deployment smoke checklist

- [ ] Open the real HTTPS deployment, not a file:// URL.
- [ ] Confirm assets work under the repository subpath.
- [ ] Add a unique product and refresh.
- [ ] Reserve stock with a fictional order and check inventory.
- [ ] Cancel once; stock is restored. Refresh and check again.
- [ ] Complete another order; confirm it cannot go back to Pending.
- [ ] Check low-stock filters and an adjustment history.
- [ ] Download a CSV and test a CSV import.
- [ ] Try the mobile menu, dark mode, search and empty states.
- [ ] Replace submission placeholders with the actual verified repository/deployment links.
