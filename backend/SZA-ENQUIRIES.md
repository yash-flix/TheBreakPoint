# Sza enquiries

Sza stores only the visitor's explicitly submitted contact form in the separate MongoDB collection `sza_enquiries`. The existing admin panel reads it through an admin-only endpoint. Sza does not send email, copy chat transcripts, or save IP addresses, consent-widget contents, or honeypot data. The route does not log submitted details. Disable request-body logging and record capture at proxies, hosting, tracing, and database monitoring layers.

## Before an approved launch

1. Agree on who has access, acceptable contact and privacy language, retention and deletion (including backups), and how these are enforced. This change does not set a retention duration or delete existing data.
2. Configure `MONGO_URI` using the secret manager, with the database account and collection approved for this deployment. MongoDB persists name, email, message, optional company and time of submission. Configure `ADMIN_PASSWORD_HASH` (bcrypt) and a dedicated, high-entropy `ADMIN_JWT_SECRET` from a secure random generator, at least 32 characters, not the regular account `JWT_SECRET`. Keep all credentials off the frontend, source control, and chat. Existing admin tokens are intentionally invalidated; re-login in the existing admin panel.
3. Set `SZA_ALLOWED_ORIGINS` to comma-separated exact browser origins without a trailing slash. Production accepts HTTPS only; non-production also allows HTTP loopback. Explicitly set `SZA_ENQUIRIES_ENABLED=true` when ready. In production intake additionally requires the above database and admin configuration. To stop new submissions, unset the flag and restart; already saved enquiries remain accessible to admins.
4. After authorized deployment, set the public build variable `VITE_SZA_CONTACT_ENDPOINT` to the URL ending in `/api/sza-enquiries`, or use the same-origin path if forwarded to Express. Leave it unset in private previews unless a safe, isolated intake is intended. Ensure Express receives browser preflight and forwards authorized admin requests per the existing app-wide CORS policy. The Sza intake origin policy is separate.
5. Confirm proxy limits, response caching and access: five attempts per IP per 15 minutes; sixty valid submissions per process per hour. Limits reset on restart and can share an IP behind proxies. Do not blindly enable Express trust proxy. Add a shared or ingress limiter for multiple instances. Origin checks protect browser interactions, not caller authentication.

## Contract

- `POST /api/sza-enquiries`: JSON fields `name` (1–100), `email` (one bare address, up to 254), `message` (1–3000), optional `company` (up to 160), optional `website` (honeypot, must be empty). Body limit 16 KiB. No cookies or credentials. Returns HTTP 201 and `{ok:true}` only after the record is saved. A failed or ambiguous response must not be presented as a confirmed save, or automatically retried.
- `GET /api/admin/sza-enquiries`: existing `x-auth-token` header with a signed unexpired admin token; returns `{ok:true,enquiries:[…],nextCursor?}` newest first, up to 25. Entries contain only `_id,name,email,message,company?,createdAt`. Pass the returned cursor as `?cursor=...` for the next page. Do not cache the response.
- Legacy public contact submissions via POST continue working, including separately configured email notifications. Legacy contact reads require admin access; the old public contact GET handlers are removed.

## Local verification

From `backend/` run `npm ci`, then `node --test test/szaEnquiries.test.js`. Tests exercise local HTTP with synthetic input, fake storage and test-only admin credentials. They do not contact MongoDB or send messages. Real database persistence, platform/ingress configuration, and production deployment are not verified by these tests.

Legacy Contact notifications require the server-side `CONTACT_NOTIFY_TO` variable. Without configured recipients, Contact submissions still save but no notification is sent.
