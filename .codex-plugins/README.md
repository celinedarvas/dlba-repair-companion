# Project-local Codex plugins

Caveman and daisyUI are vendored here. Their exact upstream repositories and commits are recorded in `sources.json`. The local catalog is `.agents/plugins/marketplace.json`.

The sources and catalog are prepared for this project. This does not mean the plugins are activated in Codex: the Safari/cloud session's global Codex plugin cache is read-only, so `codex plugin marketplace add` cannot complete there. A supported local Codex Desktop installation can discover the project catalog and install the plugins from its Plugins interface.

For concise writing, use Caveman's **lite** level (full sentences, no filler). The website continues to use Celine's natural voice, not broken or abbreviated grammar.

daisyUI 5.7.0 is also installed as a pinned development dependency for the website. `scripts/build-quote-css.mjs` compiles only card, collapse, badge and button components for the quote page, without adding Tailwind preflight to the existing site. `styles/quote-components.css` defines the scoped DLBA theme.

Licenses are included in each plugin directory. No API keys, runtime data or authentication credentials belong in these files.
