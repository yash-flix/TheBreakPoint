# Sza’s FAQ handbook

Edit [`src/content/sza-questions.json`](../src/content/sza-questions.json) to change what Sza says. This is the source used by the live FAQ interface; there is no separate hard-coded answer list to update. When you save the file in a local preview, reload the page to see the changes. Publishing still requires the normal site review and deployment.

Each category has a list of questions. Each entry has four fields:

- **`id`**: A unique, stable label. Keep it unchanged when revising an existing answer.
- **`question`**: The question visitors see when they browse the category.
- **`answer`**: A short, standalone reply. Say what the studio can substantiate. No fixed quote, delivery date, deployment result, customer name or security/compliance promise unless the team has approved it for the site.
- **`aliases`**: Common ways visitors ask the same thing, such as “what services do we offer” and “what services do you offer”. Prefer distinct phrases to broad words such as “AI” or “help”. Avoid adding the same alias to unrelated answers.

Project estimates and timelines are agreed after scoping. Mention workflow scope, integrations, access and approvals as applicable. Don’t assert a particular approach to project data, retention or regulatory compliance without verification.

Run `node --test test/sza-faq.test.cjs` and `npm run build` after edits. To check in the browser, run `npm run dev`, open **Ask Sza**, browse a category, then type a canonical question, one of its aliases, and an unrelated question. The unrelated question should offer the controlled fallback, not invent an answer. Check the contact review using dummy details only. In development or with `VITE_PRIVATE_PREVIEW=true`, confirming the preview must say **Preview only. No enquiry saved.**

Typed FAQ questions are matched in the current browser, not sent to a model or attached to a contact enquiry. Contact is separate and opt-in.

## Reviewing enquiries

In the configured site, reviewers sign in to **Admin → Sza enquiries**. Those records are separate from **Contact submissions**. Only the reviewed enquiry fields are saved; the website does not send an enquiry email. A private preview never opens the admin inbox or writes a record.

For setup, see [Sza enquiry backend notes](../backend/SZA-ENQUIRIES.md). Set `VITE_SZA_CONTACT_ENDPOINT` to the reviewed production API's `/api/sza-enquiries` URL when deploying, and use `VITE_ADMIN_API_BASE_URL` if the admin API moves to a new host. Both values are public URLs, not credentials. Run `node --test test/sza-faq.test.cjs test/sza-admin.test.cjs` to check the save preview and a synthetic admin inbox without contacting that API.
