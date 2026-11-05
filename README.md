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

## AI setup
Set `OPENAI_API_KEY` as a server runtime secret. Optional `OPENAI_MODEL` defaults to `gpt-4.1-mini`. Never put a key in client code or commit it. Local development supports `.dev.vars` (ignored). Production secrets are set in the hosting environment.

Without a key, AI review is visibly unavailable. The app never fakes an AI response; homeowners can still make a message from their own notes. AI observations need user review and in-person contractor confirmation. No automatic price estimates or diagnostic claims.

Photo + context are sent to OpenAI only when the user requests review, with `store: false`. No photo storage is implemented. Written notes use localStorage and are specific to this browser. This is a student prototype, not an official DLBA service.

## Verification
`node --test tests/photo-help.test.mjs` exercises the API contract with a mocked provider. `pnpm exec tsc --noEmit` checks types. Live AI needs a runtime key; mocked tests do not verify provider credentials or billing.

## Source control
Source: https://github.com/celinedarvas/dlba-repair-companion. The live prototype is hosted separately through Sites; GitHub pushes do not automatically deploy the website.
