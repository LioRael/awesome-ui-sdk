# Contributing

**Add one file:** `content/pages/resources/<slug>.md`. Copy the example, replace its values, and open a PR with just that file. No form, README edit, or `order` field.

For example, save this as `content/pages/resources/example-project.md`:

```markdown
---
id: example-project
title: Example Project
website: https://project.example/
category: libraries
description: A React menu library that uses UI SDK for keyboard navigation and focus.
---
```

The fields above are required. Use a lowercase, hyphenated `id` matching the filename, a canonical HTTPS URL, and one factual English sentence about what the resource does and where it uses UI SDK. Keep the same ID if the project is renamed. Choose one category: `libraries`, `adapters`, `tools`, or `showcases`. `official` is reserved for official UI SDK resources.

**Optional:** Add these fields **before** the closing `---`, when verified:

```yaml
frameworks: [react]
links:
  - label: Source
    url: https://github.com/owner/project
```

Framework IDs: `react`, `vue`, `svelte`, `solid`, `web-components`, `angular`, `ember`, `octane`. Tag the runtimes a library documents or a demo actually shows; React in Next.js or Vite is still `react`. Omit unknown frameworks and unavailable links. Optional Markdown after the closing `---` can explain how to try the project or record a verified limitation.

## In your PR

- Check the [Resources directory](https://awesome-ui-sdk.dev/resources) for duplicates.
- Link to one concrete piece of evidence: a source import, a package dependency tied to the integration, or documentation showing it. If source is unavailable, link to explicit live-site attribution and say so. A planned migration or copied skill is not evidence.
- State what you checked and disclose if you maintain the project. Describe only what the evidence supports, not how the entire app is built.

CI validates and generates the catalogue. Community entries sort by title within their category. The site and generated README update after merge; do not commit generated files. For a fix or removal, edit the existing file and link the source for the change in your PR.

## Developing the website

Use Bun 1.4.4 from the repository root. No local setup is required for a contribution.

```sh
bun install --frozen-lockfile
bun run dev
```

Open `http://127.0.0.1:3000/resources/<slug>` to preview your entry. Restart the dev command after editing a resource file so it regenerates the catalogue. Run `bun run test` and `bun run build` for code changes. The Next.js app renders the resources and filters from the Markdown catalogue compiled by Docs SDK.

## Licensing

By contributing, you release your contribution to this list under [CC0 1.0 Universal](LICENSE). The licenses of linked projects do not change.
