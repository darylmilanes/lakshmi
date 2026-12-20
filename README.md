# Lakshmi Books · v3.3.4

Mobile-first shared books for one business per Firebase project. Serve the repository root over HTTPS or localhost. No build step. Sandbox uses browser storage, simulated administrators and no Firebase credentials. Never enter real data in Sandbox.

## Try the workflow

1. Open Sandbox, select My local books, create a business and use Team to add a second administrator with a unique Sandbox ID. The first additional administrator is a one-time bootstrap. Subsequent additions require existing independent votes. Use Switch in Team to try each role.
2. Open Configuration for business details, cash contribution plans, ownership, profit and loss shares, responsibilities, accounts, channels and policy notes. These are records, not postings. Percentage totals cannot exceed 100%. Confirm complete allocations separately. Policy notes are informational. Use Policies for actual voting thresholds.
3. Add accounts in Ledger. Approve each from another eligible account under Approvals. Enter a dated journal with positive amounts on opposite sides and identify any personal beneficiary. Each approved journal posts once. The JE suffix uses the original request sequence, so gaps are expected. Expand ledger accounts for running balances. Correct a posting with an offsetting journal.
4. In-app pending notices go to all active administrators. Use Review for decisions and follow-ups. Rejected requests retain their history. Revise and resubmit creates a fresh request. No automatic email or background push.
5. Install through the sidebar or the browser's Add to Home Screen option. Local drafts stay on the same browser profile. Sign in and load online before going offline. Reload online once with the service worker active to cache Firebase modules. Shared posting and approvals require reconnection. Saved drafts are manually reopened and submitted. Clear submitted drafts to avoid reuse.

## Shared setup

Use an isolated trusted origin for financial testing. Pages under the same host share browser storage. Do not publish private keys, credentials or business data.

1. Create a dedicated Firebase project and web app. Enable Email/Password and Google sign-in, authorize the host, create administrator login accounts, and create Firestore. The public web configuration for lakshmi-f2ccd is in config.js. Never use service account credentials here.
2. Publish firestore.rules to that project before connecting clients. In the Firebase console create document access/team with an array field uids containing only the first administrator's Firebase UID. Configure the posting mode from RELEASE.md before signing in to create the workspace.
3. In Team, request each additional administrator using their exact Firebase UID. After activation add that UID to access/team through the console. The console list controls raw data access. The trusted service also prunes removed administrators on posting. For departures revoke console access and disable authentication promptly in addition to removing the person in Team. Verify revocation independently, especially in pilot mode.
4. Serve from main at the root using GitHub Pages or another HTTPS host. Verify authentication, a denied outsider read and write, concurrent requests, sign-out, and offline recovery on the actual devices before operational use. Run node --test for local accounting checks.

## Controls and limits

The append-only Firestore stream uses authenticated actor IDs, server timestamps and an atomic sequence counter. Clients replay the stream, enforcing approvals and ignoring invalid actions. Rules do not independently validate accounting or business policy semantics. Treat this as a pilot for trusted administrators. Test rules in an emulator and deploy the trusted posting service before relying on shared financial controls. Full replay and local snapshots are intended for small volumes. Browser snapshots and drafts are unencrypted and can be lost. Use trusted devices only.

Default approval requires all eligible admins in any order. Requester, linked participant, targeted admin and declared beneficiary are excluded. Amount policies use cash contribution or journal total, otherwise zero. A temporary absence needs two independent approvals and an expiry. If no eligible quorum exists the action is blocked. Administrator or policy changes mark outstanding requests for review. Keep at least three active administrators after setup. Settings and team records do not establish legal ownership.

## Operations in v1.4–v1.9

Use the Operations section in the sidebar or the home shortcuts. All operation requests, including sales, use the approval rules. Stock and ledger changes take effect together on final approval. Pending sales do not reserve stock. Reject and resubmit if approval fails because prices, availability or counts changed. Use a unique reference per activity type and enter stock movements chronologically.

1. Configure sales channels and financial accounts. Create ledger accounts for bank/cash, inventory, receivable, tax and advances (Asset), supplier and reimbursement payables (Liability), capital and opening equity (Equity), revenue (Revenue), cost of sales (Cost of sales) and expenses (Expense).
2. Products offers Supplier, Product and Price CSV templates, previews and exports. Import in that order, approving each batch before using its records. Use UTF-8, exact headers, plain decimal numbers and one row per distinct SKU/variation. Keep leading zeros as text in Excel. Supplier and channel columns use exact names. Base price is per unit. Channel prices override it. Add mode creates new records. Merge mode can update existing records after approval. Each batch accepts up to 500 rows and 500 KB.
3. Use Treasury → Link account once per cash or bank account. Post opening funds or contributions only once. Configured contributor amounts are plans. Use Deposits and Withdrawals with an appropriate offset. A fund transfer moves value between linked ledgers.
4. Receive existing goods with Stock receipt and an opening offset. Use Spending for purchases instead of recording the same receipt twice. Quantities are whole units or packs. Amount is the full cost for the line. Use separate references per purchase line. Each channel tracks its own moving average cost. A transfer moves carrying value without revenue. Counts use the current average and an adjustment account. For a zero balance, receive new stock at an explicit cost.
5. Credit purchases create bills. Installments apply to one bill at a time. Record a reimbursement claim before paying it. Clear advances via expenses or cash returns. Link personal claims to the affected administrator.
6. Sales records paid sales with one or more product lines in base units. Choose consolidated for a daily total with an order count. Use Marketplace → Online order for an unpaid platform order or daily batch instead of entering it again in Sales. Both paths reduce inventory and post cost of sales.
7. Enter platform withholding, deductions, payouts and refunds against that order or batch. Refunds consume the specified units. Only mark restock when the goods are saleable again. Review the difference under Settlement reconciliation. Partial payouts remain open. Excess payouts are blocked. Repay platform clears a credit after a later refund. This is manual entry, without any external marketplace or bank API.

Operations use two decimal places. Drafts support journal entries and notes. Operational forms require online submission in shared mode. Historical entries and balances require independent review before live use.

## Financial workflows in v2.0–v2.4

- Home and Reports share a date range. Sales and profit use posted ledger activity in that range. Cash is the closing balance of linked financial accounts. Inventory uses approved stock movements at carrying value through the end date. A manual inventory journal does not change physical stock. Sales trends show the last twelve months with revenue activity.
- Reports downloads UTF-8 CSV or image-based A4 PDF, generated on-device. Balance sheet and trial balance show closing balances. Cash flow groups movements of linked accounts. Review the opening / unclassified section for manual or ambiguous movements. Subsidiary ledgers show opening, change and closing amounts for operational items. Use Ledger for full journal detail.
- Reconciliation uses the selected count or statement date. Enter the actual balance and mark only book items missing from the statement. An unmatched deposit adds to the statement balance and an unmatched withdrawal reduces it. Review the variance before submitting. Recount after correcting source data or request Adjust variance for a genuine difference. Use Physical count to adjust stock at carrying cost. Counts and adjustments have separate approvals.
- Closing covers calendar months, quarters or years containing the chosen date. It checks pending dated requests, unresolved variances and journal changes. Closing locks posting dates without generating tax or retained earnings journals. Each overlapping lock requires a separate approved reopening. A lock does not certify that all accounts have been reconciled.
- Set contributor profit shares totaling 100% and link each administrator beneficiary to the right participant before allocating. Simulate using the dashboard range or a closed period. Profit allocation uses a closed period, a later unlocked posting date, an equity account and a payable. Submit each participant separately. The first allocation freezes the reserve percentage and exact shares. Overlapping plans and duplicate allocations are blocked. Reopening and changing the underlying figures or participant details can prevent remaining allocations. Resolve changes before distributing.
- Reserves are retained within equity, not transferred into a separate bank account. Payment reduces the payable and checks the linked cash balance. Reinvestment moves the payable back to equity. Individual statements show contributions, allocations, payments and reinvestments. Confirm legal entitlement, prior losses, reserves and distributable funds independently. The simulator uses positive period profit only.

These controls are applied by the client event replay engine. Shared Firebase rules, trusted administration, access revocation, deployment and device testing described above remain necessary.

## v2.5 to v3.0

See [Release and deployment checks](RELEASE.md) before configuring shared access. The Sandbox is local to the browser. The Firebase web client is configured. The trusted posting URL is unset.

- Planning compares approved monthly, quarterly and annual targets with actuals through the dashboard end date. Cash reserves, expense limits and margin targets are advisory. A new reference revises the target for that metric, period and expense account.
- Insights estimates break-even sales using operating expenses divided by gross margin rate. ROI divides period earnings by contributions and reinvestments through period end. Product and channel views use operational sales and returns. Channel fees are deducted at channel level.
- Automation supports recurring expenses and deposits. The next due occurrence is generated when viewing the app. Review to submit it for approval. Missed dates are offered oldest first. Stopping a schedule does not cancel already submitted requests. Reminders and financial alerts appear inside the app. Batch approvals accept up to 30 routine requests, with independent permission checks and all-or-nothing validation.
- Data exports passphrase-encrypted event archives. Keep a secure independent copy of the passphrase. Recovery validates history and opens a separate read-only session. It does not restore Firebase, passwords or local drafts. History shows configuration as of an event.
- Product CSV accepts reordered template headers, semicolon and tab delimiters. Add rejects duplicates. Merge matches exact SKU, case-insensitive supplier name, or SKU plus channel. Full rows replace matches. Conflicting changes need a fresh import. Import suppliers first.
- Synchronization processes new shared events incrementally after initial loading. Server authorization still reads the full history. This is intended for small books. Measure reads, latency and storage in staging.

## v3.1 sign-in

Firebase Authentication must have Email/Password and Google enabled. In Settings → Authorized domains, add each actual host without a protocol, path or port. Check darylmilanes.com, www.darylmilanes.com and darylmilanes.github.io only where used. The Firebase auth handler remains on lakshmi-f2ccd.firebaseapp.com. Google opens directly from a tap using the Firebase popup flow. Allow popups or use email sign-in if the browser blocks them.

A Google login does not grant book access. Check the user's Firebase UID in Authentication and follow the shared setup for granting access. Test both methods on the deployed HTTPS site and on an installed iPhone PWA. Verify account selection, cancellation, sign-out, session restoration and denial of an unlisted user.

## v3.2 compact interface

The full-screen navigation overlay has its own brand header and grouped destinations. Tap unused space or press Escape to dismiss. Form controls retain keyboard operation. Button and field focus outlines are suppressed by request, which reduces visibility for keyboard-only navigation. Field text stays at 16px to avoid unwanted mobile zoom.

Application choices, date and time selection, discard checks, confirmations, validation messages and notifications are rendered in the app. Calendar dots indicate journal activity. No holiday calendar is bundled. File selection, downloads, installation and Google authorization remain browser or operating-system surfaces. Test on a physical iPhone in both Safari and standalone mode before rollout, including keyboard resizing, landscape safe areas and scrolling to Sign out.

## v3.3 account access

Sign up creates a Firebase email account only. Team authorization is still required. Forgot password sends an email link. Authorized users can find Restore backup under Controls → Data. Recovery opens a separate read-only copy.

## v3.3.1 Sandbox

Open Sandbox from the sign-in screen. Paper Grove Supplies is a fictional, device-local workspace with four administrators, 194 posted journals, two sales channels, stock movements and a pending expense. Use Team → Switch to complete approvals. Changes persist in this browser, separately from shared books.

My local books opens the original lakshmi.practice storage and its existing drafts. If it is empty, open the same browser profile, site and installation used previously. Sample books switches back. Never clear site data to refresh the app. The full navigation remains available before business setup.

## v3.3.2 navigation

The six sidebar sections follow work type. The section containing the current screen opens automatically. Find a page searches across sections and task descriptions. Analysis contains Dashboard, Reports, Planning and Insights. Oversight shows a count of requests eligible for your vote. Drafts are hidden in read-only recovery. Sandbox switching is local only, and installation help is hidden when running standalone.

## v3.3.3 Sample books

The Ledger groups 64 illustrative accounts by classification. Expand an account to review activity. The new sample includes 102 products, separate channel stock, partial settlements, expense claims, a closed month and profit allocations. Existing samples and drafts remain under Previous sample books in the Sandbox menu. My local books and shared records are separate.
