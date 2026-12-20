# Lakshmi Books · v1.3

Mobile-first shared books for one business per Firebase project. Serve the repository root over HTTPS or localhost. No build step. Practice mode uses browser storage, simulated administrators and no Firebase credentials. Never enter real data in practice mode.

## Try the workflow

1. Open practice books, create a business and use Team to add a second administrator with a unique practice ID. The first additional administrator is a one-time bootstrap. Subsequent additions require existing independent votes. Use Switch in Team to try each role.
2. Open Configuration for business details, cash contribution plans, ownership, profit and loss shares, responsibilities, accounts, channels and policy notes. These are records, not postings. Percentage totals cannot exceed 100%. Confirm complete allocations separately. Policy notes are informational. Use Policies for actual voting thresholds.
3. Add accounts in Ledger. Approve each from another eligible account under Approvals. Enter a dated journal with positive amounts on opposite sides and identify any personal beneficiary. Each approved journal posts once. The JE suffix uses the original request sequence, so gaps are expected. Expand ledger accounts for running balances. Correct a posting with an offsetting journal.
4. In-app pending notices go to all active administrators. Use Review for decisions and follow-ups. Rejected requests retain their history. Revise and resubmit creates a fresh request. No automatic email or background push.
5. Install through the sidebar or the browser's Add to Home Screen option. Local drafts stay on the same browser profile. Sign in and load online before going offline. Reload online once with the service worker active to cache Firebase modules. Shared posting and approvals require reconnection. Saved drafts are manually reopened and submitted. Clear submitted drafts to avoid reuse.

## Shared setup

Use an isolated trusted origin for financial testing. Pages under the same host share browser storage. Do not publish private keys, credentials or business data.

1. Create a dedicated Firebase project and web app. Enable email/password sign-in, authorize the host, create administrator login accounts, and create Firestore. Set the default export of config.js to the web app's public configuration object. Never use service account credentials here.
2. Publish firestore.rules to that project before connecting clients. In the Firebase console create document access/team with an array field uids containing only the first administrator's Firebase UID. Sign in and create the workspace.
3. In Team, request each additional administrator using their exact Firebase UID. After activation add that UID to access/team through the console. The console list controls raw data access independently of app votes. For departures revoke console access and disable authentication promptly in addition to removing the person in Team. An app removal alone does not revoke database reads.
4. Serve from main at the root using GitHub Pages or another HTTPS host. Verify authentication, a denied outsider read and write, concurrent requests, sign-out, and offline recovery on the actual devices before operational use. Run node --test for local accounting checks.

## Controls and limits

The append-only Firestore stream uses authenticated actor IDs, server timestamps and an atomic sequence counter. Clients replay the stream, enforcing approvals and ignoring invalid actions. Rules do not independently validate accounting or business policy semantics. Treat this as a pilot for trusted administrators. Test rules in an emulator and add independent server-side validation before relying on it for financial controls. Full replay and local snapshots are intended for small volumes. Browser snapshots and drafts are unencrypted and can be lost. Use trusted devices only.

Default approval requires all eligible admins in any order. Requester, linked participant, targeted admin and declared beneficiary are excluded. Amount policies use cash contribution or journal total, otherwise zero. A temporary absence needs two independent approvals and an expiry. If no eligible quorum exists the action is blocked. Administrator or policy changes mark outstanding requests for review. Keep at least three active administrators after setup. Settings and team records do not establish legal ownership.

v1.3 covers manual journals. Sales, product CSV, inventory, automatic operational posting and period close are later releases.
