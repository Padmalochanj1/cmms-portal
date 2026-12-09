# Plant Management Portal: Change Log

Worker = the Cloudflare file `worker.js`. Where a change needs a new Worker, the version is shown.

## 9 Dec 2026
**Scheduling method in Admin > Maintenance scheduling** (website only, no Worker change)
- New drop-down "Scheduling method": **By day** (all equipment of a location is due on the day assigned to the location) or **Levelled workload** (areas in sequence, about the same number of orders every day). The admin chooses one, picks the effective date, presses Preview (before/after numbers and charts) and Apply and save.
- Either method can be applied again later, in any order. Orders before the effective date stay as they are; around a change no second order of the same kind is created right after the last one. The file keeps the history in `settings.sched` (list of `{from, mode}`); older files with only `balanceFrom` are read as "Levelled workload from that date".
- Applying a method with an effective date earlier than a change already planned replaces that planned change (the admin is asked first). The effective date must be after today.

## 27 Nov 2026
**Coke Oven Mechanical equipment master** (website logic file, no Worker change)
- `coke-oven-mech/master.json` made from your Equipment Master List: 1,489 equipment, 28 areas, 58 types, levelled daily workload from 01/12/2026 (165 to 174 orders a day). Notes in `COKE-OVEN-MECH-MASTER-NOTES.txt`.
- Level the daily workload: when a section has more than 14 areas, "2 areas a day" cannot be met, so the even daily load now comes first (the area limit is only a small preference). Sections with up to 14 areas work as before.

## 26 Nov 2026
**HOD interface for Coke Oven and Coal Washery** (Worker 4.2, new website files)
- New sign-in section "HOD (all sections)" for both plants. One HOD overview page shows the state of E&I, Mechanical and Operation (Coal Washery: E&I and Mechanical), and "Open full view" opens the management pages of each section. Everything is view only for the HOD.
- The HOD reads each section as a management user; the Worker refuses every write action and every other plant. Users are the secrets `USERS_COKE_OVEN_HOD` and `USERS_COAL_WASHERY_HOD` (role `hod`). See `HOD-SETUP.txt`.

## 25 Nov 2026
**Excel upload in Coke Oven Operation > Daily entry** (website only, no Worker change)
- New button "Upload DPR Excel" next to the date. Choose the date, press the button and pick your DPR Excel sheet (.xlsx, same layout as the sheet you gave me). The row of that date is read in the browser and the entry screen is filled; the file is not sent anywhere.
- If the date is not in the sheet, or its row has no data, a message pops up: "Please upload updated DPR sheet".
- The user then checks the values, changes anything if required and presses Save. Nothing is saved by the upload itself. Opening stock and belt initial readings are taken only where they are typed in the Excel sheet; the five coal columns are the sum of the Excel coal columns of each coal type.
- A file that is not in the DPR layout is refused with a message.

## 24 Nov 2026 (2)
**New section Mechanical for Coal Washery and Coke Oven** (Worker 4.1, new website files)
- Both plants now show E&I, Mechanical and Operation on the sign-in page. Each Mechanical section is separate from E&I: its own users (secrets `USERS_COAL_WASHERY_MECH` and `USERS_COKE_OVEN_MECH`), its own data folder (`coal-washery-mech/`, `coke-oven-mech/`), orders, notifications, checklists, profiles and login history.
- Same pages, layout and logic as E&I. Equipment types, areas and equipment are loaded later by replacing the section's `master.json` with the JSON converted from Excel (layout in `MASTER-FORMAT.md`). Until then every page opens with an empty list.

## 24 Nov 2026
**Fix: saving a checklist failed with "clean is not defined"** (Worker 4.0.1, no website change)
- When the old Coke Oven Operation code was removed in Worker 4.0, a helper that E&I also uses to save closures and checklists was removed with it. It is restored. Saving a checklist and closing an order work again in all E&I plants; checked with order `INSP_WEEK-0044-261124`.
- Worker 4.0 must be replaced by 4.0.1; only the Worker needs to be redeployed.

## 23 Nov 2026
**Coke Oven Operation rebuilt as the Daily Production Report (DPR) from your Excel sheet** (Worker 4.0, new website files)
- The old Coke Oven Operation screens, settings and back end are removed (`ops.js`, `ops-logic.js`, `ops.css` and the old Worker code). The data folder is now `coke-oven-dpr/`; delete the old `coke-oven-ops/` folder in the data repo. Users and roles (`USERS_COKE_OVEN_OPS`: admin, entry, mgmt) are unchanged.
- **Daily entry:** the same sections and headings as the Excel sheet, in the same order. Blue cells are calculated live as you type, white cells are typed. Opening stocks and initial belt readings carry over from the previous day (type a value only to correct them).
- **Cokeoven / Self Consumption of Raw Material (MT):** the coal columns are now 1. PHCC, 2. SHCC, 3. SSCC, 4. PCI, 5. Indigenous, with TOTAL Cons. as their sum, as in the Excel formula.
- **Reports:** Month sheet (every section, days as rows, calculated columns shaded, month total/average/last row), Day report (all sections of one date), Month summary (finished goods summary as in the Excel summary block, plus every month figure), CSV download of the whole sheet, and Print.
- **Dashboard:** KPI cards and 11 sections in the Excel order (stock, production, dispatch, raw material, power/water/steam, delay, charging coal quality, coke quality, safety, process, belt readings) with interactive charts, tooltips, legend toggles and a month selector.
- **Settings (admin):** annual capacity (250,000), steam capacity (82 TPH), standard running minutes (1440), monthly belt reset, and removal of a day.
- Excel data of 1 to 20 November 2026 is loaded (`data-repo/coke-oven-dpr/`). The calculations were checked against 1,360 Excel values; the only differences are 3 cells that are typed numbers in the Excel sheet.

## 21 Nov 2026
**Login log for the whole website** (Worker 3.5, no change in the website)
- Every sign-in attempt for every plant and section is written to the data repo: `logs/login-YYYY-MM-DD.json` at the top of the repo, one file per day (Indian date), newest entry last. There is no screen for it in the website.
- Each entry has: Indian time (`ist`) and UTC time (`t`), plant, section, user name as typed, result (success or failed), reason for a failure (wrong password, unknown user, locked after too many wrong attempts, no valid role), role and unit for a success, IP address, country, browser, and whether a password change was required. Passwords are never written.
- A problem with writing the log never stops a sign-in. A file holds at most 3000 entries a day.

## 20 Nov 2026
**Back to Order closing after saving a checklist** (website only)
- When the checklist is opened from Order closing (Checklist button), saving it returns to Order closing, where the order is ready to close. A checklist opened from the Closure report returns to the Closure report. A checklist chosen from the Checklist closing tab stays on that tab.

**Order details popup and procedures** (Worker 3.4)
- Every order number is now a link (Dashboard, Order closing, Closure report, Tomorrow's orders, Create order list, Admin histories). Clicking it opens a popup with, in this order: Order No, Equipment details, Order details, Procedure, then two expandable sections: Checklist items and Last order details.
- Checklist items shows the items of the order, with the recorded readings and results once the checklist is saved. Last order details shows the previous order of the same equipment and frequency (for a rescheduled order, the deferred original) with its closure and readings, and loads when you open it.
- Procedures: Admin > Checklist items. Select an equipment type and a frequency, type the procedure and press Save changes. It is shown in the order popup and above the checklist when the order is closed. Management users see it read-only.
- New Worker action `order_detail` (read-only, every role).

**New order type IO - Improvement Order in Create order** (Worker 3.3)
- Types are now PM, CM, IM, OM and IO. An IO order number starts with IO, for example `IO-0001-261121-01`.
- To add another type later, edit two places: `OTYPES` in `js/app.js` (the list shown in the form) and the list `['PM', 'CM', 'IM', 'OM', 'IO']` in `worker.js` (the check when saving).

**Area-wise levelled workload (one rule for every plant)** (website only, no Worker change)
- Admin > Maintenance scheduling > *Level the daily workload*: choose the effective date, Preview, then Apply and save.
- From the effective date the areas are taken in the order of the numbers in "Assigned day for each location" (1 to 7), starting with the weekday of the effective date. An area stays together on a day; when a day is full the rest moves to the next day, so all 7 days carry about the same number of orders.
- New "Day" column in Equipment details ("By area" = follows its area). New equipment follows its area.
- Within its weekday an equipment is due every 1, 2, 4, 13, 26 or 52 whole weeks (Weekly, Fortnightly, Monthly, Quarterly, Half-yearly, Yearly).
- Before the effective date, or while it is empty, the old location-day rule applies, so earlier orders and reports do not change.
- Tested: RMHS 15 to 21 orders a day (was up to 136), Coal Washery 17 to 26 (was 4 to 79), Coke Oven trial 24 to 32 (was 6 to 202). Some days carry 3 areas where small areas cannot fill a day.
- RMHS is already switched on from 20/11/2026.

**New plant RMHS, section E&I** (Worker 3.2)
- Plant added to the sign-in page; users are the Cloudflare secret `USERS_RMHS_EI`; data folder `rmhs-ei/`.
- 181 equipment loaded from your register (EQ-0001 to EQ-0181), "Electrical_Panel" corrected to "Electrical Panel", criticality Medium, schedule start 20/11/2026.

## 19 Nov 2026
**Notification type and order types** (Worker 3.1)
- New notification type **Interruption**.
- Create order now needs a **Type of order**: PM, CM, IM or OM. The type starts the order number, for example `CM-0001-261119-01`.
- MTTR / MTBF source "Additional orders" became "Corrective (CM) orders".

**Password buttons moved into the profile page** (website only)
- "Change password" and "Reset a user's password" are removed from the index page. They are in the profile page, and the forms stay closed until the button is pressed.
- Operation sections get a short profile page (User Type, Username and the two buttons).

## 18 Nov 2026
**MTTR / MTBF tab** (Worker 3.0)
- New tab and index tile, view only for all roles. Monthly and Yearly views, overall, by area and by equipment, with availability.
- Failures from Breakdown notifications (default), Attention-action orders and CM Additional orders. Operating hours per day can be set.

**User profiles, E&I sections only** (Worker 2.9)
- Click your name on the index page to open My profile: Name, Emp. Code, User Type, Department, Function, and the password buttons.
- Only the administrator edits profiles ("Edit user profiles" at the bottom). Details are stored in `profiles.json`.
- The app shows the user's Name; the user type is no longer shown. "Closed by", "Logged by" and "Created by" show names.

**Create order tile on the index page** (website only)

**Deferred orders, Create order tab, corrective orders** (Worker 2.8)
- Defer now needs a **new date**. The deferred order stays DEFERRED on its date and a new order (`-R1`, `-R2`, ...) appears on the new date.
- New **Create order** tab for every role: an additional order without a checklist, closed directly in Order closing.
- An Attention result in a checklist now also creates a corrective order (`ACT-...`, type CM) due on the closing date.
- These orders are stored in `extras/YYYY-MM.json` and appear on the Dashboard, Tomorrow's orders and Closure report.

**Management access to Admin, and the Compliance tab** (Worker 2.7)
- Management users see the Admin tab (view only), except Maintenance scheduling.
- New **Compliance** sub-tab: Weekly, Monthly and Yearly (January to December), by day or week, location and frequency. Compliance counts from the date set in the tab (default 01/11/2026).

## Data and settings added
- Data repo files: `extras/YYYY-MM.json`, `profiles.json`, and the folder `rmhs-ei/`.
- `master.json`: `settings.complianceFrom`, `settings.balanceFrom`, and `day` on each equipment.
- Cloudflare secret: `USERS_RMHS_EI`.

## To do when you upload
- Website repo: upload everything in the `website` folder.
- Cloudflare: paste `cloudflare/worker.js` (version 3.2) and deploy.
- Data repo: upload `data-repo/rmhs-ei/master.json`.
- Coal Washery and Coke Oven: each admin sets the effective date once in Level the daily workload. Coke Oven also needs its frequencies ticked and start dates set.
