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
