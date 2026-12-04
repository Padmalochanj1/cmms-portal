# Plant Management Portal (website)

Static website for GitHub Pages. Data is NOT stored here: it lives in the private data repo, reached through the Cloudflare Worker.

```
index.html            Landing page and sign-in (must stay at the top level)
pages/app.html        Electrical screens: Dashboard, Order closing, Closure report, Checklist, Tomorrow, Notifications, Admin
pages/ops.html        Operation screens (Coke Oven): Management dashboard, Data entry, Records, Reports, Settings
css/                  style.css (Electrical screens), ops.css (Operation screens), landing.css (landing page)
js/                   config.js (server address), plants.js (plants and sections), landing.js,
                      app.js + logic.js (Electrical screens), ops.js + ops-logic.js (Operation screens)
server/worker.js      Cloudflare Worker code (for reference; it is deployed in Cloudflare, not here)
```

## Set up
1. Open `js/config.js` and put your Worker address in `url`.
2. Commit everything above to the repo and turn on GitHub Pages (Settings > Pages > main branch, / (root)).

## Common changes
- Add a plant or section: edit `js/plants.js`, then add it to `UNITS` in `server/worker.js` and paste that into the Worker.
- Users of each plant and section are separate Cloudflare secrets: USERS (Coal Washery Electrical), USERS_COKE_OVEN_EI, USERS_COKE_OVEN_OPS, USERS_RMHS_EI. Each is JSON like {"name":["password","admin|user|mgmt"]}.
- Server settings (GH_TOKEN, GH_REPO, SECRET, USERS, USERS_COKE_OVEN_EI, USERS_RMHS_EI) are in Cloudflare, never in this repo.
- Do not put `master.json` or any records in this repo. This repo is public.

## Start and end time (Electrical)
Every maintenance order has a Start time and End time on Order closing and Closure report. Both are required to Close an order (optional when deferring). They are saved with the closure record and shown in the Admin closure history with the duration. A time typed but not yet saved is kept in the browser on the same computer.


## Coke Oven DPR Excel connectors
- The Coke Oven Operation > Daily entry screen selects its Excel connector from the selected reporting date.
- Reporting dates through **30-Nov-2026** use the legacy DPR workbook layout.
- Reporting dates from **01-Dec-2026** use the new workbook layout, reading the `DPR` worksheet.
- Both connectors populate the existing PMPX DPR fields; the new connector does not change the form or historical records.
- The new workbook reports finished goods in broad groups. Their totals are mapped into the existing legacy aggregate field (labelled `(25-90)`) so daily production, dispatch and closing-stock totals reconcile. The workbook does not provide the old nine grade-level breakdown, so grade-wise analytics for new-format dates must not be interpreted as actual grade distribution.
- The new workbook's `RAW MATERAILS` sheet contains inventory movement not represented by fields in the existing PMPX DPR form; it is not imported into the DPR form. Coke Oven self-consumption is mapped from the new `DPR` worksheet into the existing five coal-family fields.
- Excel files are parsed locally in the browser and are not uploaded to the Worker. Imported values are not saved until the user reviews them and presses **Save**.
