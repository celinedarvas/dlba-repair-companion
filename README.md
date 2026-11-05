# DLBA Repair Companion

Working Step 1 prototype built from Celine’s Figma Page 2. React + Vinext, hosted on a Cloudflare Worker through Sites.

## Features
- Electrical, plumbing, and heating/cooling call questions
- Optional JPG/PNG/WEBP/GIF upload, 10 MB maximum, resized in-browser
- Photo context chat and real server-side AI endpoint
- Editable contractor message, copy and TXT download
- Trade-specific browser-local notes; photos stay in memory
- Responsive desktop/mobile layouts
- Links into the retained quote review and home manual prototype

## Run
Use Node 22.13+ and pnpm. Run `pnpm install`, then `pnpm dev`. Production build: `pnpm build`.

## AI setup — Gemini
The app uses Google Gemini (`gemini-3.8-flash`) for actual photo + text analysis. It does not use OpenAI or fall back to a paid provider.

For a private class demo, get a key in Google AI Studio from a project on **Free Tier with billing disabled**, then enter it in the app’s password field and confirm the free-tier checkbox. The key stays in React memory only, is sent to the same-origin server with an explicit analysis request, and is forwarded to Google in a request header. The app does not save or log it. Reloading clears the key. Do not paste secrets in chat or commit them to GitHub.

Alternatively set `GEMINI_API_KEY` as a server runtime secret and optionally `GEMINI_MODEL`. Never use a `NEXT_PUBLIC_*` variable. Local development supports ignored `.dev.vars`; production keys belong in hosting secrets.

The app cannot inspect or guarantee a Google project’s billing configuration. A key from a paid project can incur charges. Use a separate free-tier project, do not enable billing, and check quotas in AI Studio. A 429 displays a quota message without retries or paid fallback.

Free-tier content may be used to improve Google products. Use non-sensitive example photos; the app discloses this before upload review. Photos and user context are sent to Google only when the user requests review. No photo storage is implemented. Written notes use localStorage and are specific to this browser. AI observations require review and contractor confirmation. This is a student prototype, not an official DLBA service.

## Verification
`node --test tests/photo-help.test.mjs` exercises the API contract with a mocked provider. `pnpm exec tsc --noEmit` checks types. Live AI needs a valid Gemini key; mocked tests do not verify provider credentials or billing.

## Source control
Source: https://github.com/celinedarvas/dlba-repair-companion. The live prototype is hosted separately through Sites; GitHub pushes do not automatically deploy the website.
