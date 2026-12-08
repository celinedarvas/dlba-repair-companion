# Contractor Hub color and layout review

Scope: Contractor Hub entry and call preparation, generated single and compared quote results, supporting quote details, saved-quote and home-record forms, directory listings and homeowner-review states; spacing in Overview, My Budget, My House, and Resource Hub.

Guidance used: jakubkrehel/skills `better-layout` and `better-colors`, including grouping, shared alignment edges, edge insets, responsive growth, semantic color roles, and rendered contrast. Retained the DLBA palette, Inter, native controls, routes, and existing data behavior.

| Severity | Location | Before | After | Why |
| --- | --- | --- | --- | --- |
| High | public/legacy/style.css, public/hub-polish.css | Generated quote cards and price callouts kept white fills while their text inherited dark-mode colors. | Shared surface, body text, muted text, border, and status tokens cover generated results and supporting states. | Foreground and background now change together. |
| High | public/contractors/directory.css, app/globals.css | Nested homeowner reviews and selected record text retained light-only colors. | Shared surface and text roles cover reviews, forms, notes, and statuses. | Fix the repeated cause rather than individual screenshots. |
| Medium | app/owner-refinement.css | Tool cards, resource rows, house-report panels, and the first budget field had zero inline padding. | 24px desktop and 16px narrow-screen insets use the existing spacing scale. Tools have space between rows. | Content has a consistent readable inset from its painted surface. |
| Medium | app/owner-hub.tsx, app/my-house-report.tsx | Wide tables had no visible narrow-screen scroll cue. | A narrow-screen instruction and named, keyboard-focusable scroll regions retain all columns. | Off-screen columns and actions remain discoverable and reachable. |

## Verification

- Browser: quote fixture uses the actual `buildQuoteReview` renderer, real save and home-record forms, open supporting details, and sample loading, error, saved, and reminder states.
- Dark quote comparison: 183 rendered text nodes checked; zero measured solid-background contrast failures. Single quote: 162 nodes; zero failures.
- Directory sample states: 83 rendered text nodes checked in dark mode; zero failures. Light quote and directory checks flagged only the image-banner heading, whose pseudo-element photo/scrim cannot be measured by the solid-background scanner and was inspected separately.
- Real call preparation: questions, description, generated local notes, save form, and expanded original description inspected. Dark-mode scans checked 97, 76, and 80 nodes respectively without contrast failures. A light-mode footer pair measuring 4.48:1 was replaced with the shared muted-text role.
- Real 320px iframe viewport: Overview, My Budget, My House, Resource Hub, quote states, and directory states. No controls or text extended past the content width outside intentional horizontally scrolling tables. Main Overview cards had 24px desktop and 16px narrow-screen padding.
- Shared palette tests enforce 4.5:1 for body, muted, and link text on standard surfaces and for status/button pairs in both themes. A CSS guard rejects new unthemed light fills in the Contractor Hub stylesheets.
- Browser zoom at 200%, RTL, translated content, and every possible account-data length: not verified. This review does not claim future regressions are impossible; the reusable QA fixtures and automated guards reduce that risk.

Result: approve the inspected color and spacing fixes. Remaining verification boundaries are listed above.

To repeat generated-state browser QA, run `node scripts/contractor-contrast-fixture.mjs`, open the generated local pages through Sites preview, then remove those temporary public pages before packaging. Run `node --test tests/contractor-theme.test.mjs` for the palette and stylesheet guards.
