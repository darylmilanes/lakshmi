# v3.0 release checks

**Status: code delivered for staging. Live financial use remains unverified.**

## Deployment boundaries

Serve only static client files from an isolated HTTPS origin. The Node service is separate and cannot run on GitHub Pages. No hosting or paid service is provisioned. Never place credentials, backups or real records in this repository.

### Trusted shared mode

1. Use a dedicated staging Firebase project. Configure email authentication and the web app, and set the default export in config.js. Publish firestore.rules. Create access/team with only the initial authorized UID in uids and pilotWrites set to false. Do not grant anyone else access until bootstrap completes.
2. On a trusted Node 22+ host use the repository working tree outside the static web root. Run npm install --prefix server, review and pin the resolved dependency lock before deployment. Use application default credentials scoped to the intended project, with Firestore transaction and Firebase Auth user lookup permissions. Keep secrets outside the repository.
3. Set BOOKS_ORIGIN to the exact client origin, including https:// without path or trailing slash. Run npm start --prefix server behind a rate-limited HTTPS reverse proxy forwarding /post to 127.0.0.1:8080. Limit request size and redact authorization headers and bodies from logs. Set postingURL in config.js to the full trusted HTTPS /post URL. Refresh the PWA cache when changing configuration.
4. The service verifies the Firebase ID token and revocation, checks the approved UID list and current sequence inside a transaction, supplies actor and time, replays approvals and verifies journal, balance and inventory invariants. It refuses changes when prior events are invalid. Removing someone also prunes the access list. Add new approved UIDs separately through the console. One first additional administrator can be enrolled by the initial administrator without another vote.
5. Do not combine modes. Direct client writes default to denied. For disposable pilot data only, an independent test project can use pilotWrites true and postingURL null. This bypasses server accounting validation. Never enable it for financial records.

## Verified locally

Run node --test at the repository root with Node 22+. The suite exercises four-administrator setup, posting, rejection, duplicate protection, exception expiry, batch atomicity, stock costing, reports, closing and reopening, reconciliations, distributions, planning, recurring dates, CSV merge conflicts, incremental replay, encrypted recovery and offline file inclusion. Interface smoke checks used a simulated DOM. These tests do not exercise deployed services.

## Hold live rollout until verified

- Test Firestore rules with anonymous, outsider, authorized, and removed accounts. Confirm client writes fail in trusted mode. Test stale sequences, concurrent approvals, expired tokens, reconnects and interrupted submissions against the deployed server.
- Reconcile opening balances, taxes, product quantities, inventory asset accounts, sales, cash and supplier balances independently. Automatic checks cover arithmetic and recorded movements. They cannot establish correct account selection or real-world authorization.
- Verify installation, service worker updates, keyboard access, portrait and landscape layouts, text scaling, draft recovery, CSV and PDF downloads on iOS, Android, tablet and desktop. Browser snapshots and drafts are unencrypted. Restrict shared devices and protect the site origin.
- Perform an encrypted backup drill and separately test provider-level disaster recovery on a staging copy. No in-app overwrite of shared records is supported. A passphrase protects confidentiality, not proof of archive origin.
- Check Firestore read volume, full replay latency, dependency updates, denial-of-service controls and incident response. Review any change to accounting rules against historical records before publishing. Keep a verified rollback version and independent backups.
