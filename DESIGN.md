# Design System: DevMate Dark Studio

<!-- impeccable:design-schema 1 -->

## Design Language: Dark Studio (Engineering Craft)

A production-grade, tactile, focused environment built for developers. Avoids generic AI landing page cliches (no saturated neon gradients, no repetitive rounded card soup, no toy-like fonts). Prioritizes density, contrast, clean borders, crisp typography, and unambiguous state indication.

---

## 1. Color Palette

### Base Surfaces (Obsidian Layering)
- `--bg-canvas`: `#080b10` (App canvas and background)
- `--bg-surface`: `#0d1117` (Main editor workspace, code areas)
- `--bg-overlay`: `#161b22` (Sidebars, toolbars, modal sheets)
- `--bg-active`: `#21262d` (Hover states, tab active, secondary button)
- `--bg-elevated`: `#2d333b` (Popovers, floating dialogs)

### Borders & Dividers
- `--border-subtle`: `#21262d` (Internal panels, tab splits)
- `--border-default`: `#30363d` (Containers, cards, sidebar edge)
- `--border-focus`: `#58a6ff` (Focused inputs, active tab indicators)

### Brand & Interactive Accents
- `--accent-primary`: `#1f6feb` (Primary action button, key brand mark)
- `--accent-hover`: `#388bfd` (Primary button hover)
- `--accent-cyan`: `#79c0ff` (Operators, code highlights)
- `--accent-purple`: `#d2a8ff` (Functions, AI indicators)
- `--accent-emerald`: `#3fb950` (Live statuses, connected users, run action)
- `--accent-coral`: `#ff7b72` (Errors, runtime failure, destructive stop)
- `--accent-amber`: `#f0883e` (Modified indicator, warnings)

### Text Hierarchy
- `--text-primary`: `#f0f6fc` (Headers, active code, primary labels)
- `--text-secondary`: `#c9d1d9` (Body prose, form values, member names)
- `--text-muted`: `#8b949e` (Breadcrumbs, timestamps, shortcuts)
- `--text-faint`: `#484f58` (Placeholder text, line numbers)

---

## 2. Typography

- **Code & Measurements**: `'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace`
  - Used for code editors, line numbers, terminal output, room IDs, and status metrics.
- **UI & Interface**: `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
  - Clean humanist geometric grotesque with high legibility at micro sizes (11px–14px).

### Type Scale
- `Display`: `40px` / line-height `1.15` / weight `800` (Hero headline)
- `Heading 1`: `24px` / line-height `1.25` / weight `700` (Section headers)
- `Heading 2`: `18px` / line-height `1.3` / weight `600` (Card titles, room header)
- `Body`: `14px` / line-height `1.5` / weight `400` (Code editor, chat body)
- `Meta / Caption`: `12px` / line-height `1.4` / weight `500` (Status bar, badges)

---

## 3. Shadows & Elevation

- **Subtle Layer Drop**: `0 1px 3px rgba(0, 0, 0, 0.4)`
- **Modal / Floating Card**: `0 8px 24px rgba(0, 0, 0, 0.65), 0 0 0 1px #30363d`
- **Active Focus Ring**: `0 0 0 3px rgba(88, 166, 255, 0.2)`
- **Strictly Avoid**: Zero-offset colored neon glow halos or cartoon block drop-shadows.

---

## 4. Components & Interactive States

- **Buttons**:
  - `Primary`: Solid `#1f6feb`, white text, 6px border radius, crisp 1px `#388bfd` top edge.
  - `Secondary / Outline`: `#21262d` surface with `#30363d` border; hover tints to `#30363d`.
  - `Action Success (Run)`: `#238636` with `#2ea043` border.
  - `Action Destructive (Stop)`: `#da3633` with `#f85149` border.
- **Input Fields**:
  - Deep dark background (`#0d1117`), 1px `#30363d` border, rounded 6px, clear label hierarchy.
- **Navigation & Activity Bar**:
  - Slim 48px activity icon rail with crisp monochrome SVGs, blue accent pill when active.
