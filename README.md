# DLBA Repair Companion

Working Step 1 prototype built from Celine’s Figma Page 2. React + Vinext, hosted on a Cloudflare Worker through Sites.

## Features
- Electrical, plumbing, and heating/cooling call questions
- Optional JPG/PNG/WEBP/GIF upload, 10 MB maximum, resized in-browser
- Photo context chat and real server-side AI endpoint
- Editable contractor message, copy and TXT download
- Browser-local description drafts; one account-backed save for each repair and its photos
- Responsive desktop/mobile layouts
- Links into the retained quote review and home manual prototype

## Run
Use Node 22.13+ and pnpm. Run `pnpm install`, then `pnpm dev`. Production build: `pnpm build`.

## AI setup — U-M GPT Toolkit photo help
Photo help uses GPT-4.1 mini through the U-M GPT Toolkit OpenAI-compatible chat completions endpoint at `https://api.toolkit.umgpt.umich.edu/v1/chat/completions`.

Open `/settings/ai` while signed in as the site owner. Paste your U-M GPT Toolkit key and select **Save and connect**. This sends one tiny completion to validate model access, then encrypts the key with AES-256-GCM before storing it in the `ai_credentials` D1 table. The plaintext key is never returned to the browser or stored in source, browser storage, or database columns. The page also supports replacing and removing the saved key.

`AI_CREDENTIAL_ENCRYPTION_KEY` is a base64-encoded 32-byte hosting secret, provisioned separately from the database. Keep it stable: replacing it would make existing ciphertext unreadable. `AI_SETUP_OWNER_EMAIL` restricts setup to the verified owner email in Sites’ authenticated request headers; a signed-in user ID is also required. Setup writes require a matching Origin. The private page uses no third-party scripts and sends no analytics. Existing Site access controls remain in place.

Photo help decrypts the saved key on the server for each request. Server-only `AI_API_KEY` and `UMGPT_API_KEY` remain supported when no saved key exists. Missing or unreadable credentials disable photo review while preserving manual notes. Toolkit tests and reviews use the key’s quota and may incur charges. No automatic retries or alternate-provider fallback. Quote review and scanned-quote reading use the same saved Toolkit connection. The optional Home Manual guide tool retains its existing integration.

This is a student prototype, not an official DLBA service.

## Saved repairs and navigation
Each stage has a saved-items dropdown in the same navigation bar. Call records save the repair name, original notes, editable contractor message and photo IDs together in owner-scoped Supabase `repair_records` rows. Image bytes continue to use the existing private Supabase photo endpoint. Quote versions attach to the same account record; Home Manual retains its existing account storage.

Saving uploads all staged photos before committing the record. Failed uploads never report a successful record save. Reopening a call record restores the message and its attached photos; quote links open the selected version. Older browser-only repairs remain visible with a **This browser** label and can be saved into the account without changing their IDs. Unsaved description drafts remain local to this browser.

## Understanding and comparing quotes
Quote entry starts blank; samples require an explicit selection. Reviewing automatically uses the saved backend key. The review names the contractors/projects, explains the main differences, gives a conditional fit for each option, and lists specific questions to ask before signing. A collapsed detailed table keeps source excerpts available to check. Saving is always visible in the same action box as the table.

The server requests structured JSON through U-M GPT Toolkit, checks per-quote passage references and retrieves their original wording from the supplied text, rejects incomplete output, and never returns the key. Source references are normalized and deduplicated; a bad reference marks only that finding as unverified and removes its unsupported explanation instead of discarding the whole review. The explanations use short, everyday sentences and distinguish a missing price from an undecided color or product choice. Recommendations remain conditional; missing details are questions to verify, not claims that work is excluded. PDF text is read locally; scans can be read using the saved connection after the user chooses **Read this scan**. Scanned PDFs are rendered to page images locally (up to 12 pages), so no unsupported PDF payload is sent to the chat endpoint.

## Compact quote overview and local plugins
The review gives each type of information one home: one complete comparison summary with its decision note, all benefits and concerns grouped by contractor, one question list with each reason attached, and a separate definitions disclosure. Three questions are visible first; extra questions expand in the same list. Copy all includes the complete consolidated list. The supporting table contains source-backed facts rather than a second question list or more takeaway panels. The full comparison table and original text remain available, and saving stays visible.

The project vendors the Caveman and daisyUI plugin sources with pinned upstream revisions under `.codex-plugins/`. See its README for local activation status. The hosted Safari/cloud Codex plugin cache is read-only, so project-local setup is distinct from active plugin installation. The website itself uses pinned daisyUI 5.7.0 and keeps full, natural sentences.

## Verification
`node --test tests/*.test.mjs` checks authorization, encryption and tamper detection against an in-memory SQLite database, credential replacement/deletion, photo API behavior with a mocked provider, grouped repair persistence, account isolation, quote preservation and upload failure handling. `pnpm exec tsc --noEmit` checks types. Live AI needs a valid U-M GPT Toolkit key; mocked tests do not verify provider credentials or quota.

## Source control
Source: https://github.com/celinedarvas/dlba-repair-companion. The live prototype is hosted separately through Sites; GitHub pushes do not automatically deploy the website.


## Shared Supabase storage and actual paid costs

The existing Supabase project stores private `owner_plans`, `repair_records` (including quote versions), and `repair_cost_reports`, alongside its contractor directory, home records, and photo bucket. Sites/DLBA owner authentication remains the trusted server identity; no new sign-in system or Supabase project is required. Browser clients never receive the server key. Private tables have RLS enabled and no anon/authenticated grants; the Worker scopes every read/write to the authenticated owner using its server-side connection. D1 still holds login sessions and encrypted connection settings.

Existing D1 plans and repair records are preserved and copied into Supabase without deleting their source rows. The server checks for newer legacy updates during the transition; conditional writes protect newer cloud saves. Quote appends use the service-only, security-invoker `save_owner_repair` RPC to append atomically and reject duplicate versions without losing notes or photos.

My Budget includes a separate actual-paid-cost form. Estimates and quote prices are never automatically treated as actual spending. Sharing starts unchecked, requires an explicit choice, and can be withdrawn without deleting the private cost. Submission retries reuse a record ID. The `shared_repair_cost_summary` view includes only opted-in records, exposes category-level counts and quartiles, excludes all names/addresses/notes/quotes/owner IDs, and suppresses categories with fewer than five distinct contributing owners. `/api/repair-cost-summary` is a read-only research summary; it does not automatically change the sample or official property-listing estimates.

The inspector-to-listing workflow and an official DLBA review/publishing process are separate future work.
