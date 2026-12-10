# DLBA Property Owner Hub

Preserve Celine's Contractor Hub identity: DLBA logo, Inter, navy #0a4569, cyan #00aeef, white surfaces, square controls, full-width quiet photo banners. This is a homeowner work tool, not a marketing landing page.

The signature is the user's Rochelle house photograph connected to a practical repair ledger. Overview shows the property and next repair; My Budget is a working ledger; My House is an informative condition report; Resource Hub is a searchable local directory.

Density 6, variance 3, motion 1. Use readable 16px body copy, 14–15px supporting labels, tabular monetary values. Cap content at 82rem. Prefer ruled rows to repeated bordered boxes. No decorative icons, gradients, invented claims, gratuitous animations, generic slogans or inflated headings. No extra dependencies.

Honor user-requested functional color: A green, B yellow, C orange, D red. Scores 1 red, 2 orange, 3 yellow, 4 pale green, 5 dark green text on green. Must-do red; positive remaining funds green; negative balance red. My House retains blue fills with yellow Grade B borders. Banner treatment remains navy.

Keep handlers, routes, fields, save behavior, privacy gates, Supabase and AI connections. Preserve sample disclosures and all example prices. Responsive layouts collapse below 650px; tables scroll inside their containers. Visible keyboard focus, 44px targets, reduced-motion support. Avoid a card inside a card.

## Shared presentation hierarchy

`public/hub-design.css` defines the common presentation layer for owner pages and contractor tools. Ordinary supporting sections use neutral surfaces, spacing, and light dividers. Color emphasizes the next action, financial status, and essential warnings; it is not applied to every section. Sample-report and privacy notices remain visible. Detailed utility guidance stays available in a native keyboard-accessible disclosure. Typography uses the existing brand font, a consistent heading scale, 16px body/actions, and at least 14px secondary text. Owner surface tokens reference shared theme tokens so light and dark modes use the same component roles.

## Hardening decisions

Retain Inter and the DLBA header stripe as established identity, even when a generic-pattern detector flags them. Condition colors and financial status fills keep their meaning without repeated inset accent stripes. Tour targets use a static visible outline, neutral elevation, and no pulsing indicator. Long content wraps within its layout; keyboard users can bypass the repeated navigation. Contractor sources load independently with bounded requests and a retry path. A failed reviews, geocoding, or map service must not block the public contractor list.

## Unslop refinement

Direction: a practical homeowner work tool; calm, clear, trustworthy; grounded in the real Rochelle house and the repair ledger. Keep the house photography, semantic condition scores, and budget status as the content that carries color. Preserve DLBA identity, Inter, square controls, facts, prices, section order, and existing routes.

Use a consistent 82rem content alignment, 24px working padding, 48px section rhythm (32px on narrow screens), and 400/500/600 weights. Tool switching belongs to the secondary tabs; three native saved-work disclosures provide notes, quotes, and records without repeating those tabs. Budget overview rows show the repair and its actual price instead of unexplained mini bars. Map symbols share one 18px, 1.5px stroke SVG set. Supporting sections use space rather than decorative vertical rules. Keep purposeful ledger and table dividers, visible focus, 44px targets, and reduced-motion behavior.

Method informed by Unslop by Damir Sokolovsky (@heydamir), CC BY 4.0: https://github.com/heydamir/unslop

## Resource directory controls

Keep search and Category in a two-column working row, stacking below 650px. Beneath them, the result count aligns to the left and the Saved checkbox to the right; use one flex row with wrapping and a 16px minimum gap. Do not add source narration to this toolbar. Async failure appears separately with Retry; filtering remains available over retained resources. An empty filtered list offers Clear filters, and an empty saved list offers Browse all resources.

Use existing `--space-2` (8px), `--space-3` (12px), `--space-4` (16px), `--space-5` (24px), `--owner-wash`, and `--owner-muted` tokens. Supporting status text uses the existing .9375rem role. Touch controls retain a 44px minimum target. This focused revision inherits the existing 160ms ease-out color/background/border feedback and reduced-motion instant feedback; no spring, bloom, idle motion, or interaction library is introduced into the established quiet working tool.

## Budget summaries and option comparison

Remaining funds use the existing green status fill, and funding gaps use the existing red status fill, in both themes. These meaningful status surfaces must stand out; keep no accent top border, shadow, or decorative stripe. The amount also uses the semantic green/red; missing prices are described as “Before adding N missing prices.” Keep the Grade B color treatment. Compare repair options in a native two-column table with existing 16px row padding, 8px status gap, 15px body and 14px supporting/header roles, light horizontal dividers, right-aligned tabular totals, and each option’s amount left or over budget. Totals include the current buffer. These comparisons never edit the repair plan. “View my house report” belongs inside the Grade B repair-plan context; do not leave a standalone link below the comparison.

## Paid repair costs

“Record amount paid” belongs in each repair row’s Actions column. It opens a native modal dialog with that repair selected, amount paid, completion date, and unchecked optional research consent. Planned prices and paid records remain separate. Existing paid records and sharing controls live in a compact disclosure immediately beneath the repair table. Retain the existing repair-costs API and Supabase table. Dialog uses a 36rem maximum width, 24px padding, 32px viewport reserve, native focus containment/Escape and focus restoration; backdrop is neutral black at 45%. Fields stack below 650px. No new dependencies.

## Budget input and result layout

My Budget places the editable money available field above known repair prices and the buffer in a left column; the green/red balance spans those three rows on the right. The field label starts with “Enter” so it reads as an input. Use 16px vertical and 24px horizontal input-section padding, 12px vertical and 24px horizontal supporting-row padding, 24px balance padding, 4px supporting-row gaps, 8px balance gaps, 24px supporting amounts, and a 40–64px responsive balance amount. The editable amount uses 28px type and a 56px minimum input height. Keep the total panel content-driven and shorter than the original three-row layout; no square aspect ratio or fixed height. Retain square controls, semantic fills, and light row rules. Below 650px, stack input, prices, buffer, then balance. No patterns, shadows, or decorative accents. Overview retains its existing summary layout.

## Budget navigation and working context

Known repair prices links to the repair list; the extra-for-surprises summary links to the buffer slider. Use visible underlined labels, native hash navigation, focusable destinations, and 24px scroll margin. While the repair list is in view, a compact three-value sticky bar shows known prices, buffer and remaining funds; it is constrained to the repair workspace and becomes static below 500px viewport height. Beside the buffer slider, show the same live dollar calculation and missing-price caveat. Keep the existing 14px metadata, 18px compact amounts, 12px/16px spacing and theme colors. My House uses one short fund-versus-sample-estimate sentence and Open My Budget, without a duplicate mini table or buffer explanation.

## Repair phase actions

Phase panels remain single native buttons, with a visible underlined action: “View Phase N repairs,” or “Add a repair to Phase N” for an empty phase. Selecting a populated phase clears conflicting search/missing-price filters, selects the phase and moves focus to its repair-list heading. Selecting an empty phase adds one blank repair in that phase and focuses its name. Show all phases uses the same list destination. Keep aria-pressed for the selected phase, existing theme colors, 15px action text and 12px separation; scroll smoothly unless reduced motion is requested.

## Quick budget edits

The repair workspace summary includes a phase filter, money available input, Edit prices action, buffer percentage selector and remaining funds. Both money inputs share the same plan state; both buffer controls share the same percentage. Totals always include all phases and say so visibly. Phase filtering uses the existing navigation without adding a repair. Edit prices focuses the first visible repair price; it is disabled when no rows match. Use native labeled controls with 44px minimum targets, existing colors and type. Layout uses five columns on desktop, three below 900px and two below 650px with the phase selector spanning the row. On narrow screens keep the bar static so it does not cover repair inputs.

## Quick-edit spacing and type refinement

Group the phase, Money available ($) and buffer controls in one aligned row, followed by three aligned results. All editable values share 16px regular type and a 46px control height. All calculated amounts share 24px semibold type (20px below 650px). Labels share the 14px role, with 8px control gaps, 24px column gaps and 16px between controls and results. Known prices is the underlined edit action, avoiding an extra Edit prices line. Show “Totals include all phases” once below the results. On mobile the phase spans both control columns; money and buffer share the next row, while the three results remain aligned. Keep the narrow-screen bar static.

## Three budget groups

Keep related settings and results together in three columns: phase and known repair prices; money available and remaining; buffer percentage and buffer amount. Avoid separate grids that look like six independent tiles. All numbers and phase selections share exactly 24px semibold type, including editable values. All labels share 14px regular type. Editable fields share 52px height. Keep the result inside its column with a 12px gap; columns use 24px gaps. On mobile stack the three groups, with a full-width setting and a compact label/value result below within each group, retaining the same typography. Keep the whole-plan scope note once and all existing state/edit actions.

## Compact table toolbar proportions

The quick-edit bar supports the repair table. Keep its existing three groups but use the table's 15px regular type for every numeric value and phase selection. Labels remain 14px. Controls have a 46px height; each calculated result sits on one inline label/value row beneath its control with a 4px gap. Use 8px vertical toolbar padding. Avoid large or bold totals here; the main budget summary above already provides that emphasis. Preserve all edits, filtering and responsive behavior.

## Persistent navigation and calculation feedback

The main owner navigation stays at the top during scrolling. Contractor Hub, the contractor directory and quote/records tools keep both main and contractor navigation together in a single sticky wrapper. Search remains outside the sticky stack. Measure its actual height with ResizeObserver for native anchor clearance and the budget toolbar offset, including font/theme/viewport changes. On narrow screens, each navigation row scrolls horizontally without wrapping so it leaves room for the task. Retain existing navigation labels and current-page indicators. Known prices uses the same 14px regular label type as Remaining and Buffer amount. A single note explains that money/buffer edits recalculate totals, while phase filters the list and whole-plan totals include all phases.

## Compact navigation identity

Once the large DLBA header is above the viewport, show its small 72×42px logo in the sticky main navigation before Overview and align the links left. At the top keep the original header and centered navigation. Use IntersectionObserver on the header to toggle the pinned state, with ResizeObserver retaining the correct stacked toolbar offset. No animated movement. Keep the compact logo on a white surface for legibility in dark mode. Shorten the budget helper to “Totals update as you edit · all phases” and separate it from result rows by 12px.

## Resource categories and multiple selection

Use DIY guides & workshops, Financial help & discounts (including Home Depot Rapid Pass and DLBA Finish Line Grant), and Appliances & materials. Preserve existing vocational listings under Training & career support. Normalize older incoming category names into these groups without changing resource names, descriptions, links or saved bookmarks. Replace the single Category dropdown with one native checkbox fieldset labeled “Categories (choose any).” Include resources matching any checked category; no checked categories shows all. Search and Saved continue to narrow the resulting union. Provide Show all categories when active, and preserve Clear filters in empty states. Search stays full width above the wrapping 44px category targets; stack options on mobile. Reuse existing type and theme tokens; avoid a duplicate category control.

## Readable category checklist

Arrange category checkboxes in a two-column grid capped at 64rem, with one category per cell. Use 16px regular labels with 1.5 line height, a 12px checkbox-to-label gap, 10px vertical target padding and 32px column gaps. Align checkboxes to the first text line so long labels wrap without shifting neighboring items. Below 650px use a single column. Preserve all category names and multiple selection, search, Saved and reset behavior. Do not render the choices as one long wrapping sentence.

## Demo continuity and resource results

Restore an existing browser draft even when loading the remote owner plan fails; keep the error visible and do not mark the plan as saved. This lets the sample repair flow continue between My House and My Budget without dropping local edits during a service outage. Keep resource load/retry status above the search controls so the first available resource follows the result count immediately. Put the Detroit renovation guide first among DIY entries, while keeping Home Depot Rapid Pass under financial help.

When a guest selects Save my plan, show a clear sign-in message and retain the browser draft. Do not imply that a private account save succeeded.


## Owner login page chrome

The privacy and owner access page uses the same full DLBA logo header, resource links, sticky owner navigation, compact logo on scroll, and theme control as the planning pages. Mark the owner login link as the current page. Keep tool search outside the sticky wrapper and give the login form measured navigation clearance for hash links. Preserve the login form, IDs, sample disclosures, and authentication handlers.
