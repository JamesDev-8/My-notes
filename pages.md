# UI Pages & Google Stitch Prompts: Simple Notes App

This document defines every UI page/screen state needed for the **Simple Notes App** based on [pr.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/pr.md) and [architecture.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/architecture.md).

Because this is a **client-only single-page application (SPA)** (`index.html`), the "pages" below represent the **distinct screens, interactive states, overlays, and responsive views** you should generate in **Google Stitch** to cover the entire user journey.

---

## Screen Map Overview

| # | Page / Screen Name | Scope | Purpose |
|---|---|---|---|
| 1 | **Main Notes Workspace (Populated)** | MVP | Primary desktop view: header with sort dropdown, create-note form, and responsive grid of saved note cards. |
| 2 | **Empty State (No Notes Yet)** | MVP | First-run / zero-notes view showing the empty-state message and onboarding cue. |
| 3 | **Edit Note & Validation State** | MVP | Reused note form in active edit mode (`is-editing`), with pre-filled fields, `Save changes` / `Cancel`, inline error alert, and storage warning banner. |
| 4 | **Read Full Note Modal / Detail View** | MVP | Full-content reading overlay opened when clicking a note card, displaying complete text, timestamps, and quick actions. |
| 5 | **Delete Confirmation Dialog** | MVP | Focused confirmation modal (`"Delete this note?"`) preventing accidental deletion. |
| 6 | **Mobile Responsive View (390px)** | MVP | Single-column mobile-first layout verifying usability on phone screens. |
| 7 | **Enhanced Workspace (Post-MVP)** | Nice-to-Have | Optional screen adding search, pinned notes, color tags, dark mode, character counter, auto-save status, and JSON export/import. |

---

## Shared Design System (Include Across All Stitch Prompts)

Use these exact visual tokens from [architecture.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/architecture.md) so all screens generated in Google Stitch look like one cohesive product:

- **Style:** Clean, minimalist, beginner-friendly productivity web app; calm paper-and-ink aesthetic, high contrast, generous whitespace, zero visual clutter.
- **Color Palette (Light Mode):**
  - Page background (`--bg`): `#f7f7f9`
  - Card & form surface (`--card`): `#ffffff`
  - Primary text (`--text`): `#1f2430`
  - Muted secondary text: `#5c6475`
  - Subtle border: `#e2e5ec`
  - Primary accent (`--accent`): `#3b6cf6` (hover `#2b59db`)
  - Danger / Destructive (`--danger`): `#d64545` (hover `#b93535`)
- **Geometry & Spacing:**
  - Border radius (`--radius`): `10px` on cards, inputs, modals, and buttons
  - Base gap (`--gap`): `16px` (`1rem`)
  - Subtle card shadow: `0 1px 3px rgba(31, 36, 48, 0.06)`
- **Typography:** Clean system sans-serif (`Inter`, `-apple-system`, `Segoe UI`, `sans-serif`), clear hierarchy between app heading, card titles, body preview, and muted timestamps.
- **Accessibility:** Visible labels on all inputs, clear `:focus-visible` focus rings (`2px solid #3b6cf6`), readable contrast, keyboard-friendly buttons.

---

## Page 1: Main Notes Workspace (Populated State — Desktop)

**Covers:** Create note, Read notes (card grid), Arrange/Sort notes ([pr.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/pr.md) §4, §8; [architecture.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/architecture.md) §6, §7).

### What Is Included
1. **Top Header (`.app-header`):**
   - Left: App title `My Notes` (`<h1>`) with a subtle note/document icon and optional note count badge (e.g., `6 notes`).
   - Right: Sort control dropdown (`#sort-select`, `aria-label="Sort notes"`) with label `Sort by` and options:
     - `Newest first` (selected by default)
     - `Oldest first`
     - `Title A–Z`
2. **Create Note Form (`#note-form`):**
   - White elevated card (`#ffffff`, `10px` radius, centered or top-aligned max-width `720px` or left/top workspace band).
   - `Title` text input (`#note-title`, placeholder `"Note title..."`, `maxlength="100"`).
   - `Note` multi-line textarea (`#note-content`, 5 rows, placeholder `"Write your note here..."`).
   - Primary submit button `#save-btn`: `Add note` in `#3b6cf6` with white text.
3. **Notes Grid (`#notes-container.notes-grid`):**
   - Responsive CSS Grid (`grid-template-columns: repeat(auto-fill, minmax(260px, 1fr))`, `16px` gap).
   - Each **Note Card (`.note-card`)** displays:
     - **Title (`.note-card__title`):** Bold single-line or 2-line heading (falls back to `"Untitled"` if blank).
     - **Preview body:** 3-line clamped plain text snippet (`overflow-wrap: anywhere`) so long notes stay tidy.
     - **Footer metadata & actions:**
       - Muted timestamp (e.g., `Edited Dec 8, 2026` or `Dec 8, 6:10 AM`).
       - Action buttons: `Edit` (subtle secondary/ghost button) and `Delete` (subtle red `#d64545` ghost/outline button).
     - Interactive hover cue on the card showing it can be clicked to read the full content.

### Google Stitch Prompt

```text
Design a clean, minimalist desktop web application screen (1440x900) for a client-side "Simple Notes App" called "My Notes".

Visual style & color tokens:
- Light, calm productivity aesthetic with generous whitespace and zero clutter
- Page background: #f7f7f9
- Card and form surfaces: #ffffff with 1px solid #e2e5ec border, 10px border-radius, and subtle soft shadow
- Primary text: #1f2430, muted secondary text: #5c6475
- Primary accent color: #3b6cf6, danger/delete color: #d64545
- Typography: clean modern sans-serif (Inter / system-ui)

Layout & exact components:
1. Top App Header (max-width 1100px centered, 16px-24px padding):
   - Left: H1 title "My Notes" with a minimal notebook icon and a subtle pill badge "6 notes"
   - Right: Labeled dropdown "Sort by" showing "Newest first" (with options implied: Newest first, Oldest first, Title A–Z)

2. Create Note Form Card (centered above the grid, max-width 720px, white card #ffffff, 10px radius, 20px padding):
   - Label "Title" above a clean text input with placeholder "Give your note a title..."
   - Label "Note" above a 5-row textarea with placeholder "Write your note here..."
   - Bottom-right aligned primary button in #3b6cf6 with white text: "Add note"

3. Notes Grid Section (max-width 1100px centered, 3-column responsive card grid with 16px gap):
   - Show 6 realistic note cards of uniform balanced height:
     1) "Shopping list" — "Milk, eggs, sourdough bread, coffee beans, and fresh spinach for the week..." — "Dec 8, 2026"
     2) "JS Array Methods" — "Remember: map() transforms items, filter() keeps matching items, reduce() combines..." — "Dec 8, 2026"
     3) "Weekend Reading" — "Finish chapter 4 on DOM event delegation and try building a small keyboard shortcut..." — "Dec 7, 2026"
     4) "Untitled" (muted italic title style) — "Quick reminder to back up project folder before Friday afternoon." — "Dec 6, 2026"
     5) "Project Milestones" — "1. HTML layout and CSS. 2. Add & render notes. 3. LocalStorage persistence..." — "Dec 5, 2026"
     6) "Recipe: Pasta" — "Boil salted water, toast garlic in olive oil, add cherry tomatoes and fresh basil..." — "Dec 4, 2026"
   - Each card has: bold title, 3-line body preview, subtle divider, muted date on the bottom-left, and two compact accessible buttons on the bottom-right: "Edit" (neutral outline/ghost) and "Delete" (subtle #d64545 text/outline).
   - Cards should look clickable with clean alignment and strong contrast.
```

---

## Page 2: Empty State (First-Time / Zero Notes — Desktop)

**Covers:** Empty state ([pr.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/pr.md) §4 #7; [architecture.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/architecture.md) §4.3, §6).

### What Is Included
1. **Top Header (`.app-header`):**
   - `My Notes` heading and disabled or subtle `Sort by: Newest first` select control.
2. **Create Note Form (`#note-form`):**
   - Identical form at the top, ready for the user's first note (`Title`, `Note`, `Add note` button), optionally with a gentle focus state on the Title field.
3. **Empty State Container (`#empty-state`):**
   - Centered below the form inside a soft dashed-border or clean card-less empty area.
   - Simple minimalist illustration or monochrome note icon (e.g., blank page with pencil).
   - Primary message (exact copy from spec): `"No notes yet. Add your first one."`
   - Short reassuring helper subtext: `"Your notes are saved automatically in this browser—no account needed."`

### Google Stitch Prompt

```text
Design the Empty State screen (1440x900 desktop) for the "My Notes" web app, matching the exact minimalist design system (#f7f7f9 background, #ffffff cards, #1f2430 text, #3b6cf6 primary accent, 10px border-radius, Inter sans-serif).

Layout & exact components:
1. Top App Header (max-width 1100px centered):
   - Left: H1 title "My Notes" with a minimal notebook icon
   - Right: Sort dropdown "Sort by: Newest first" in a subtle muted/disabled appearance since there are no notes yet

2. Create Note Form Card (centered, max-width 720px, white #ffffff card, 10px radius):
   - Label "Title" with focused text input (2px #3b6cf6 focus ring) and placeholder "Give your note a title..."
   - Label "Note" with 5-row textarea and placeholder "Write your note here..."
   - Primary button in #3b6cf6: "Add note"

3. Empty State Area (centered below the form, max-width 520px, generous vertical spacing):
   - Soft dashed border container (#d5dae4) or open centered block
   - Simple line-art icon of an empty notepad and pencil in muted slate (#8a94a6)
   - Clear heading: "No notes yet. Add your first one."
   - Muted subtext: "Everything stays private in your browser's localStorage—no login or server required."
   - No note cards rendered anywhere on the screen.
```

---

## Page 3: Edit Note Mode & Validation States (Desktop)

**Covers:** Edit note ([pr.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/pr.md) §4 #3, §8), Functional validation & storage error handling ([pr.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/pr.md) §9; [architecture.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/architecture.md) §6, §10).

### What Is Included
1. **Optional Top Storage Warning Banner (Error Edge Case):**
   - Dismissible warning bar if `localStorage` is full or blocked: `"Could not save changes to browser storage. Free up space or export your notes."`
2. **Form in Active Edit Mode (`#note-form.is-editing`):**
   - Distinct visual highlight (e.g., `2px solid #3b6cf6` border or soft blue top accent strip + `"Editing note"` status pill).
   - Pre-filled `Title` input (e.g., `"Shopping list"`) and pre-filled `Note` textarea (`"Milk, eggs, bread, olive oil"`).
   - Inline validation alert (`#form-error`, `role="alert"`): subtle `#d64545` tinted error box showing `"Please enter a title or note content before saving."` (shown cleanly below the textarea to demonstrate the validation state).
   - Action row:
     - Metadata on left: `"Last edited Dec 8, 2026 at 6:10 AM"`
     - Secondary button `#cancel-btn`: `Cancel`
     - Primary button `#save-btn`: `Save changes` (in `#3b6cf6`)
3. **Notes Grid Below:**
   - The card currently being edited has a subtle `.is-editing` highlight / `"Editing..."` badge so the user clearly sees which card in the grid corresponds to the form above.

### Google Stitch Prompt

```text
Design the Edit Note Mode & Inline Validation screen (1440x900 desktop) for the "My Notes" web app using the same minimalist design system (#f7f7f9 background, #ffffff cards, #1f2430 text, #3b6cf6 accent, #d64545 danger/error, 10px radius).

Layout & exact components:
1. Top App Header: "My Notes" on the left, "Sort by: Newest first" dropdown on the right.

2. Active Edit Form Card (centered, max-width 720px, white #ffffff card with a 2px #3b6cf6 highlight border and subtle soft blue glow):
   - Top bar inside the form: a small blue pill badge "Editing note" on the left, and muted text "Last edited Dec 8, 2026 · 6:10 AM" on the right.
   - Label "Title" with pre-filled input value: "Shopping list"
   - Label "Note" with pre-filled 5-row textarea value: "Milk, eggs, sourdough bread, olive oil, and coffee beans."
   - Below textarea, include a clean inline validation alert box (soft red tint #fdf2f2, 1px #f3c2c2 border, #d64545 text with small alert icon): "A note needs at least a title or some text."
   - Form footer buttons aligned right:
     - Secondary neutral button: "Cancel"
     - Primary #3b6cf6 button: "Save changes"

3. Notes Grid Below (max-width 1100px, 3-column grid):
   - First card ("Shopping list") shows an active blue border (#3b6cf6) and a small "Editing" tag so the user sees which card is loaded in the form.
   - Other 3-5 note cards appear normally beside it with "Edit" and "Delete" buttons.
```

---

## Page 4: Read Full Note Modal / Detail View (Desktop)

**Covers:** Clicking a note shows the full content ([pr.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/pr.md) §4 #2: *"Clicking a note shows the full content"*).

### What Is Included
1. **Dimmed Backdrop (`rgba(31, 36, 48, 0.45)`):**
   - Underlying workspace (header, form, notes grid) softly dimmed behind the modal.
2. **Note Reader Modal (`.modal`, max-width `640px`):**
   - Header: Full note title (`<h2>`), close (`×`) icon button with clear focus state (`Esc` accessible).
   - Timestamp bar: `Created Dec 8, 2026 · 5:53 AM` and `Last edited Dec 8, 2026 · 6:10 AM`.
   - Body container: Full, untruncated plain-text note content with preserved line breaks (`white-space: pre-wrap`, `overflow-wrap: anywhere`), scrollable if long.
   - Footer actions:
     - Left: `Delete` button in `#d64545` outline/text style.
     - Right: `Close` (neutral) and `Edit note` (primary `#3b6cf6`).

### Google Stitch Prompt

```text
Design a Read Full Note modal overlay screen (1440x900 desktop) over the "My Notes" workspace, keeping the exact visual system (#f7f7f9 background, #ffffff modal surface, #1f2430 text, #3b6cf6 accent, #d64545 danger, 10px radius).

Layout & exact components:
1. Background Layer:
   - The main "My Notes" workspace (header, create note form, and note cards grid) visible underneath a semi-transparent dark backdrop (rgba(31, 36, 48, 0.45)).

2. Centered Reader Modal (640px wide, #ffffff surface, 10px border-radius, generous 24px-28px padding, crisp shadow):
   - Modal Header:
     - Large readable title: "JS Array Methods & DOM Notes"
     - Top-right close icon button ("×") with accessible hit area
   - Metadata sub-row beneath the title in muted #5c6475 small text:
     - "Created Dec 8, 2026, 5:53 AM  ·  Last edited Dec 8, 2026, 6:10 AM"
   - Divider line (#e2e5ec)
   - Full Note Body (plain text with clean line spacing and preserved paragraphs/lists):
     - Paragraph 1: "Use document.createElement() and textContent when rendering user notes so pasted HTML or script tags are never executed."
     - Paragraph 2: "Helpful array methods:\n- map() to transform every note\n- filter() to remove a deleted note by id\n- sort() on a shallow copy so stored order stays intact"
   - Divider line (#e2e5ec)
   - Modal Footer:
     - Bottom-left: Destructive outline/ghost button in #d64545: "Delete"
     - Bottom-right: Secondary button "Close" and primary #3b6cf6 button "Edit note"
```

---

## Page 5: Delete Confirmation Dialog (Modal Overlay)

**Covers:** Delete note confirmation ([pr.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/pr.md) §4 #4, §9; [architecture.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/architecture.md) §3 `modal`, §8 `Delete this note?`).

### What Is Included
1. **Dimmed Backdrop (`rgba(31, 36, 48, 0.45)`):**
   - Underlying notes grid dimmed.
2. **Confirmation Dialog (`role="dialog"`, `aria-modal="true"`, max-width `420px`):**
   - Warning icon in subtle `#d64545` tinted circle.
   - Heading: `"Delete this note?"`
   - Supporting text naming the target note so the user is certain: `"\"Shopping list\" will be permanently removed from this browser. This action cannot be undone."`
   - Footer buttons aligned right:
     - Secondary `Cancel` button (default safe focus)
     - Primary destructive `#d64545` button: `Delete note`

### Google Stitch Prompt

```text
Design a focused Delete Confirmation Dialog overlay (1440x900 desktop) on top of the "My Notes" workspace, matching the design tokens (#ffffff dialog card, #1f2430 text, #d64545 destructive red, 10px radius, Inter sans-serif).

Layout & exact components:
1. Background Layer:
   - Dimmed "My Notes" workspace behind an overlay backdrop (rgba(31, 36, 48, 0.45)).

2. Centered Confirmation Dialog (420px wide, #ffffff background, 10px border-radius, 24px padding):
   - Top-left or centered small circular icon badge (soft red #fdf2f2 background, #d64545 trash/warning icon).
   - Dialog Title: "Delete this note?"
   - Clear body copy in #5c6475: "\"Shopping list\" will be permanently removed from this browser. This action cannot be undone."
   - Action row at bottom-right (12px gap):
     - Secondary neutral button: "Cancel" (outlined #e2e5ec, #1f2430 text)
     - Primary danger button: "Delete note" (solid #d64545 background, white text)
```

---

## Page 6: Mobile Responsive Layout (390×844)

**Covers:** Non-functional mobile responsiveness ([pr.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/pr.md) §10, §13 #5; [architecture.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/architecture.md) §7 mobile-first single-column base layout).

### What Is Included
1. **Compact Single-Column Header:**
   - `My Notes` on top or left, full-width or compact `Sort by` dropdown neatly aligned without horizontal overflow.
2. **Full-Width Note Form:**
   - Single-column stacked inputs (`Title`, `Note`), full-width `Add note` button (`min-height: 44px` for comfortable touch targets).
3. **Single-Column Notes Stack:**
   - 1-column vertical list of note cards (`16px` gap), no horizontal scrolling, touch-friendly `Edit` and `Delete` buttons (`44px` tap targets).

### Google Stitch Prompt

```text
Design a mobile responsive layout (390x844 phone screen) for the "My Notes" web app, matching the exact desktop design system (#f7f7f9 background, #ffffff cards, #1f2430 text, #3b6cf6 accent, #d64545 danger, 10px radius).

Layout & exact components:
1. Mobile Header (16px horizontal padding):
   - Compact row with "My Notes" H1 title on the left and a clean "Sort: Newest" dropdown on the right (or stacked cleanly with zero text wrapping or overflow).

2. Full-Width Create Note Form Card (16px side margins, #ffffff, 10px radius, 16px padding):
   - "Title" input (placeholder "Give your note a title...")
   - "Note" 4-row textarea (placeholder "Write your note here...")
   - Full-width primary button in #3b6cf6, 44px height: "Add note"

3. Single-Column Notes List (16px side margins, 12px-16px vertical gap):
   - 3 stacked full-width note cards ("Shopping list", "JS Array Methods", "Weekend Reading"):
     - Title, 2-to-3 line text preview, muted date, and touch-friendly "Edit" and "Delete" buttons with ample spacing so fingers don't mis-tap.
   - Clean vertical rhythm with zero horizontal overflow.
```

---

## Page 7: Enhanced Workspace — Post-MVP Nice-to-Haves (Optional)

**Covers:** Post-MVP features ([pr.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/pr.md) §5; [architecture.md](file:///c:/Users/PC/Desktop/KEPHAWORKS/architecture.md) §4.2 `searchTerm` & `togglePin`, §5 `notes-app-prefs`, §14 Extension Path).

### What Is Included
1. **Extended Header Toolbar:**
   - `My Notes` title + subtle `"Saved"` auto-save status pill.
   - Live Search input (`"Search notes by title or text..."`) with debounced icon.
   - Sort dropdown (`Newest first`, `Oldest first`, `Title A–Z`).
   - Utility icon buttons: **Dark Mode toggle** (sun/moon), **Export JSON**, and **Import JSON**.
2. **Enhanced Note Form:**
   - `Title` + `Note` textarea with live **character counter** (`48 / 100` on title or `142 chars` on body) and optional **color label picker** (Neutral, Blue, Amber, Mint, Rose dots).
3. **Pinned & All Notes Sections:**
   - Top section: **Pinned** (`2` cards with `.note-card--pinned` accent border and active filled pin icon).
   - Below: **Other Notes** grid, each card showing an optional subtle color tag dot and pin toggle button alongside `Edit` and `Delete`.
4. *(Optional Variant)* **Dark Mode Theme:** Deep slate background (`#12151c`), card surface (`#1b202b`), crisp `#e9edf5` text, `#5b87ff` accent.

### Google Stitch Prompt

```text
Design an Enhanced Post-MVP Desktop Screen (1440x900) for the "My Notes" web app, extending the clean minimalist design (#f7f7f9 background, #ffffff cards, #1f2430 text, #3b6cf6 accent, #d64545 danger, 10px radius) with optional power features.

Layout & exact components:
1. Top Utility Header (max-width 1140px centered):
   - Left: "My Notes" title + subtle green dot status pill "All changes saved"
   - Center/Right toolbar:
     - Search bar input with magnifying glass icon: "Search notes..."
     - Sort dropdown: "Newest first"
     - Compact secondary buttons: "Export", "Import", and a Moon icon button for Dark Mode toggle

2. Enhanced Create Note Form Card (centered, max-width 740px):
   - "Title" input with subtle inline character count "0 / 100"
   - "Note" textarea with bottom-left color label selector dots (Default, Blue, Amber, Green, Rose) and bottom-right character counter "0 chars"
   - Primary #3b6cf6 button: "Add note"

3. Pinned Notes Section (max-width 1140px):
   - Small uppercase section label: "PINNED"
   - 2-card row with a subtle blue top/left accent highlight and an active filled Pin icon in the top-right corner of each card ("Project Milestones", "Shopping list").

4. All Notes Grid Section (max-width 1140px):
   - Small uppercase section label: "OTHERS"
   - 4 note cards in a responsive grid, each showing a small colored tag pill (e.g., "Work", "Study", "Personal"), Pin icon button, "Edit", and "Delete".
```

---

## Tips for Using These Prompts in Google Stitch
1. **Generate Page 1 first** and lock in its visual look, spacing, and typography as your baseline.
2. When generating **Pages 2–7**, mention *"matching the exact visual style of the Main Notes Workspace"* (or reference the generated screen in Stitch) so spacing, button sizes, and card proportions stay uniform.
3. For **Dark Mode** of any page, append: `"Render this exact layout in Dark Mode using #12151c background, #1b202b card surfaces, #2a3140 borders, #e9edf5 primary text, #98a2b3 muted text, #5b87ff accent, and #f06565 danger."`
