# TheBreakPoint deployment handoff for Yash

This branch is for review. It does not authorize or certify a production deployment. `vercel.json` disables Vercel Git-triggered deployments for `review/thebreakpoint-redesign` only. This does not change the production branch, prevent a manual deployment, or control other deployment services. Review the site and the operational checklist before merging or enabling enquiry intake.

## What changed

- The studio site keeps the dark theme and adds a clearer homepage, a readable booking handoff illustration, responsive service and editorial layouts, locally hosted fonts, and reduced-motion support. The Contact page was left unchanged in the visual polish.
- Services covers the eight agreed areas: enterprise WhatsApp, inbound or requested-callback sales voice, contact-center copilots and QA, multichannel customer service, IT and shared services, document intake, enterprise knowledge assistants, and AI evaluation. Work lists a public engineering project without client or performance claims.
- Sza is a browser-based guide with 40 reviewed questions, browseable categories, and a fallback for out-of-scope requests. It does not send or store questions visitors type into the guide. The enquiry form is separate and lets the visitor review their details first. See [Sza handbook](SZA-HANDBOOK.md).
- Sza enquiries **save to MongoDB instead of sending email**. The admin inbox reads a separate, paginated `sza_enquiries` collection after admin authentication. Legacy Contact POST and its separately configured notifications are unaffected; legacy submission reads now require admin access.

## Verify before merging

From the repository root:

```sh
npm ci
npm run build
node --test test/sza-faq.test.cjs test/sza-admin.test.cjs
```

For the Express tests:

```sh
cd backend
npm ci
node --test test/szaEnquiries.test.js
```

The review run passed 7 frontend and 20 backend tests; backend tests use synthetic records and fake storage. FAQ checks cover all 40 canonical questions and their aliases, including the services, process and delivery-timeline wording. For an isolated review build, set `VITE_PRIVATE_PREVIEW=true` for that build. Sza preview submissions do not save or send anything and the admin route is unavailable. Check the desktop and mobile layouts, FAQ fallback, clear Contact path, and reduced-motion setting. The automated tests do not verify a deployed database, host or proxy.

## Launch configuration and order

1. Review the Privacy and Terms drafts before publishing. Agree who may view enquiries and set a retention and deletion process, including backups. Confirm public use of the requested Fireball avatar, alongside approved wording and handling for names, email addresses and messages; disable request-body logging and tracing at the host, proxy and monitoring layers. Do not use real visitor data for the initial smoke test.
2. Configure the Express backend separately from the Vercel frontend. The current Vercel configuration only serves the SPA; it does not run the Express intake. Store the approved `MONGO_URI`, `ADMIN_PASSWORD_HASH` and dedicated `ADMIN_JWT_SECRET` in the backend host’s secret manager. Use a high-entropy admin secret (at least 32 characters) distinct from `JWT_SECRET`. Keep backend credentials out of client variables, screenshots, PRs, issues and chat. Treat any old credential artifacts as sensitive and verify they are no longer in use. See [the backend contract](../backend/SZA-ENQUIRIES.md). The existing Resend settings apply only to legacy Contact notifications, not Sza.
3. Keep `SZA_ENQUIRIES_ENABLED` unset. Confirm the backend connects to the intended staging database and that the admin inbox is inaccessible when signed out and works after a fresh admin login. This change invalidates old admin sessions. If overriding its backend, set `VITE_ADMIN_API_BASE_URL` to the Express host base URL without `/api`. Confirm staging frontend origin is allowed by the existing admin CORS configuration. Do not point a review build at production records.
4. In staging, set backend `SZA_ALLOWED_ORIGINS` to the exact approved HTTPS frontend origins (comma-separated, no trailing slash) and set the frontend build variable `VITE_SZA_CONTACT_ENDPOINT` to the approved Express `/api/sza-enquiries` endpoint. These frontend URLs are public configuration, never secret locations for credentials. With authorization and a staging admin check complete, set `SZA_ENQUIRIES_ENABLED=true` and restart Express. Verify one explicitly submitted synthetic enquiry appears in the admin inbox, the typed FAQ is not included, no email is sent, and no unauthenticated read is possible. Remove the synthetic record according to the agreed test procedure.
5. Repeat the approved deployment and test procedure for production only after review, retention approval and explicit release sign-off. Confirm deployment protection for project previews if used, and evaluate a shared ingress limit if more than one backend instance handles traffic.

## Roll back

- Stop new Sza writes by unsetting `SZA_ENQUIRIES_ENABLED` and restarting Express. Optionally unset `VITE_SZA_CONTACT_ENDPOINT` and rebuild the frontend to remove the form; it can still show the public studio contact link and answer FAQs.
- Existing enquiries remain stored and admin-only. Follow the agreed retention policy instead of deleting collections during a rollback.
- Revert visual changes independently if needed. Do not restore a release that exposes submission records publicly or weakens admin authorization. Verify safe admin-only reads and intake-off status before calling the rollback complete.

Legacy Contact notifications require the server-side `CONTACT_NOTIFY_TO` variable. Without configured recipients, Contact submissions still save but no notification is sent.
