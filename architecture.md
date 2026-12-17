# Architecture: Notes App (HTML, CSS, JavaScript, localStorage)

## 1. Architectural Style
A **client-only, single-page app** with a lightweight **MVC-style separation** in plain JavaScript:

- **Model:** the data and the rules for changing it (the notes array).
- **View:** functions that draw the UI from the data.
- **Controller:** event handlers that connect user actions to the model and view.
- **Storage:** one small module that is the only code allowed to touch `localStorage`.

**Core principle:** one-way data flow. The UI never edits the data directly. It always goes through the state, then saves, then re-renders.

## 2. High-Level Diagram

```
┌──────────────────────────── Browser ────────────────────────────┐
│                                                                  │
│   User ──click/type──►  Controller (event handlers)              │
│                              │                                   │
│                              ▼                                   │
│                        State / Model                             │
│                  (notes[], sortBy, editingId)                    │
│                     │                  │                         │
│                     ▼                  ▼                         │
│               Storage module       View (render)                 │
│              (localStorage R/W)    (DOM updates)                 │
│                     │                  │                         │
│                     ▼                  ▼                         │
│            [ localStorage ]      [ index.html + CSS ]            │
└──────────────────────────────────────────────────────────────────┘
```

**Data flow for any action (e.g. "add note"):**
1. The user submits the form.
2. The controller validates the input.
3. The state creates the note and updates the array.
4. The storage module saves the array.
5. The view re-renders the list.

## 3. Folder Structure

```
notes-app/
├── index.html
├── css/
│   ├── base.css          # reset, variables, typography
│   ├── layout.css        # header, grid, form positioning
│   └── components.css    # buttons, cards, form, modal
├── js/
│   ├── main.js           # entry point, wires everything
│   ├── state.js          # app state + note operations
│   ├── storage.js        # localStorage read/write
│   ├── view.js           # rendering functions
│   ├── controller.js     # event listeners
│   └── utils.js          # id generator, date format, sort helpers
└── README.md
```

Load scripts as ES modules: `<script type="module" src="js/main.js"></script>`. Note that modules need a local server (VS Code Live Server works) rather than opening the file directly. If you want zero setup, merge everything into one `script.js` with the same function names.

## 4. Layer Responsibilities

### 4.1 `storage.js`: persistence layer
- Owns the key `notes-app-data` and a version field for future migrations.
- **Exposes:** `loadNotes()` and `saveNotes(notes)`.
- Wraps all calls in `try/catch`, because storage can be full, blocked (private mode), or contain corrupted JSON.
- On any failure, `loadNotes()` returns `[]` instead of crashing.

### 4.2 `state.js`: model layer
Holds the single source of truth:

```js
const state = {
  notes: [],
  sortBy: "newest",   // newest | oldest | title
  editingId: null,    // id of the note being edited, or null
  searchTerm: ""      // for the later search feature
};
```

**Exposes:** `addNote`, `updateNote`, `deleteNote`, `togglePin`, `setSort`, `startEditing`, `stopEditing`, `getVisibleNotes`.

Every function that changes `state.notes` calls `saveNotes` at the end. `getVisibleNotes()` returns a filtered and sorted *copy*, so the stored order is never accidentally changed.

### 4.3 `view.js`: presentation layer
- **Exposes:** `renderNotes(notes)`, `renderForm(editingNote)`, and `renderEmptyState()`.
- Builds elements with `document.createElement` and sets text with `textContent`, so user input can never inject HTML or scripts.
- Contains no business logic. It only turns data into DOM.

### 4.4 `controller.js`: interaction layer
- Attaches listeners once, at startup.
- Uses **event delegation** on the notes container. One listener handles all Edit and Delete clicks by reading `data-action` and `data-id` from the clicked button, so you don't rebind listeners after every render.
- Validates input before calling the state.

### 4.5 `utils.js`: helpers
`generateId()`, `formatDate(iso)`, `sortNotes(notes, sortBy)`, and `debounce(fn, ms)`.

### 4.6 `main.js`: bootstrap

```js
import { loadNotes } from "./storage.js";
import { state } from "./state.js";
import { initController } from "./controller.js";
import { refresh } from "./view.js";

state.notes = loadNotes();
initController();
refresh();
```

## 5. Data Design

**Storage key:** `notes-app-data`

```json
{
  "version": 1,
  "notes": [
    {
      "id": "b1f9c2e0-...",
      "title": "Shopping list",
      "content": "Milk, eggs, bread",
      "createdAt": "2026-12-08T05:53:00.000Z",
      "updatedAt": "2026-12-08T06:10:00.000Z",
      "pinned": false
    }
  ]
}
```

A separate key such as `notes-app-prefs` can store the sort choice and theme.

**Why a version field?** If you later add tags or colors, you can detect old data and migrate it instead of breaking.

## 6. HTML Structure (index.html)

```html
<body>
  <header class="app-header">
    <h1>My Notes</h1>
    <select id="sort-select" aria-label="Sort notes">
      <option value="newest">Newest first</option>
      <option value="oldest">Oldest first</option>
      <option value="title">Title A–Z</option>
    </select>
  </header>

  <main>
    <form id="note-form" class="note-form">
      <label for="note-title">Title</label>
      <input id="note-title" type="text" maxlength="100" />
      <label for="note-content">Note</label>
      <textarea id="note-content" rows="5"></textarea>
      <p id="form-error" class="error" role="alert" hidden></p>
      <button type="submit" id="save-btn">Add note</button>
      <button type="button" id="cancel-btn" hidden>Cancel</button>
    </form>

    <section id="notes-container" class="notes-grid" aria-live="polite"></section>
    <p id="empty-state" hidden>No notes yet. Add your first one.</p>
  </main>
</body>
```

## 7. CSS Architecture
- **Variables first:** define colors, spacing, and radius in `:root` for easy theming and dark mode.
- **Mobile-first:** a single-column base layout, then widen with `@media (min-width: 768px)`.
- **Layout:** CSS Grid for the notes (`grid-template-columns: repeat(auto-fill, minmax(260px, 1fr))`).
- **Naming:** simple BEM-style classes (`.note-card`, `.note-card__title`, `.note-card--pinned`).
- **States:** `.is-editing`, `[hidden]`, and `:focus-visible` outlines for accessibility.

```css
:root {
  --bg: #f7f7f9;
  --card: #ffffff;
  --text: #1f2430;
  --accent: #3b6cf6;
  --danger: #d64545;
  --radius: 10px;
  --gap: 1rem;
}
```

## 8. Key Code Skeletons

**storage.js**
```js
const KEY = "notes-app-data";

export function loadNotes() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data.notes) ? data.notes : [];
  } catch (err) {
    console.error("Could not load notes:", err);
    return [];
  }
}

export function saveNotes(notes) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, notes }));
    return true;
  } catch (err) {
    console.error("Could not save notes:", err);
    return false; // caller can show a warning
  }
}
```

**state.js (add and delete)**
```js
import { saveNotes } from "./storage.js";
import { generateId } from "./utils.js";

export const state = { notes: [], sortBy: "newest", editingId: null, searchTerm: "" };

export function addNote({ title, content }) {
  const now = new Date().toISOString();
  state.notes.push({
    id: generateId(), title, content,
    createdAt: now, updatedAt: now, pinned: false
  });
  saveNotes(state.notes);
}

export function deleteNote(id) {
  state.notes = state.notes.filter(n => n.id !== id);
  saveNotes(state.notes);
}
```

**controller.js (delegation)**
```js
notesContainer.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const { action, id } = btn.dataset;

  if (action === "delete" && confirm("Delete this note?")) deleteNote(id);
  if (action === "edit") startEditing(id);
  if (action === "pin") togglePin(id);
  refresh();
});
```

**view.js (safe rendering)**
```js
function createNoteCard(note) {
  const card = document.createElement("article");
  card.className = "note-card";

  const title = document.createElement("h3");
  title.textContent = note.title || "Untitled"; // textContent = no XSS

  const body = document.createElement("p");
  body.textContent = note.content;

  card.append(title, body /*, date, buttons */);
  return card;
}
```

## 9. Application Lifecycle
1. **Load:** `main.js` reads storage into `state.notes`.
2. **Init:** the controller attaches its listeners.
3. **Render:** `refresh()` draws the form and the notes.
4. **Interact:** user action → controller → state change → save → `refresh()`.
5. **Persist:** every change is already saved, so closing the tab loses nothing.

## 10. Error Handling and Edge Cases

| Case | Handling |
|------|----------|
| Empty title and body | Show an inline error, don't save |
| Corrupted JSON in storage | Catch it, start with an empty list |
| Storage full or blocked | `saveNotes` returns false, show a banner |
| Very long text | `maxlength` on inputs and CSS `overflow-wrap: anywhere` |
| Editing a note that was deleted in another tab | Re-check the id exists before saving |
| Multiple tabs open | Listen to the `storage` event and re-load and re-render |

## 11. Security and Privacy
- Always render with `textContent`, never `innerHTML`, for user content.
- Data stays on the device and nothing is sent anywhere.
- Notes are stored in plain text, so tell users not to store passwords or sensitive data.

## 12. Performance
- Re-rendering the whole list is fine for hundreds of notes. If it ever gets slow, render only changed cards.
- Debounce the search input (200–300 ms).
- Save once per action, not on every keystroke, unless you add auto-save with a debounce.

## 13. Testing Plan (Manual, Beginner-Friendly)
1. Add, edit, and delete a note, then refresh and confirm it persists.
2. Switch sort modes and refresh to confirm the order is remembered.
3. In DevTools → Application → Local Storage, delete the key and reload. The app should show the empty state, not crash.
4. Paste `<script>alert(1)</script>` as a note. It should show as plain text.
5. Resize to phone width and confirm the layout holds.

## 14. Extension Path
The architecture leaves room to grow without a rewrite:
- **Search and tags:** add fields to the note and a filter step in `getVisibleNotes`.
- **Export/import:** a function in `storage.js` that downloads or reads JSON.
- **Drag-and-drop ordering:** add an `order` field to each note.
- **Later backend:** swap `storage.js` for API calls, and the rest of the app stays the same.
# Architecture: Notes App (HTML, CSS, JavaScript, localStorage)

## 1. Architectural Style
A **client-only, single-page app** with a lightweight **MVC-style separation** in plain JavaScript:

- **Model:** the data and the rules for changing it (the notes array).
- **View:** functions that draw the UI from the data.
- **Controller:** event handlers that connect user actions to the model and view.
- **Storage:** one small module that is the only code allowed to touch `localStorage`.

**Core principle:** one-way data flow. The UI never edits the data directly. It always goes through the state, then saves, then re-renders.

## 2. High-Level Diagram

```
┌──────────────────────────── Browser ────────────────────────────┐
│                                                                  │
│   User ──click/type──►  Controller (event handlers)              │
│                              │                                   │
│                              ▼                                   │
│                        State / Model                             │
│                  (notes[], sortBy, editingId)                    │
│                     │                  │                         │
│                     ▼                  ▼                         │
│               Storage module       View (render)                 │
│              (localStorage R/W)    (DOM updates)                 │
│                     │                  │                         │
│                     ▼                  ▼                         │
│            [ localStorage ]      [ index.html + CSS ]            │
└──────────────────────────────────────────────────────────────────┘
```

**Data flow for any action (e.g. "add note"):**
1. The user submits the form.
2. The controller validates the input.
3. The state creates the note and updates the array.
4. The storage module saves the array.
5. The view re-renders the list.

## 3. Folder Structure

```
notes-app/
├── index.html
├── css/
│   ├── base.css          # reset, variables, typography
│   ├── layout.css        # header, grid, form positioning
│   └── components.css    # buttons, cards, form, modal
├── js/
│   ├── main.js           # entry point, wires everything
│   ├── state.js          # app state + note operations
│   ├── storage.js        # localStorage read/write
│   ├── view.js           # rendering functions
│   ├── controller.js     # event listeners
│   └── utils.js          # id generator, date format, sort helpers
└── README.md
```

Load scripts as ES modules: `<script type="module" src="js/main.js"></script>`. Note that modules need a local server (VS Code Live Server works) rather than opening the file directly. If you want zero setup, merge everything into one `script.js` with the same function names.

## 4. Layer Responsibilities

### 4.1 `storage.js`: persistence layer
- Owns the key `notes-app-data` and a version field for future migrations.
- **Exposes:** `loadNotes()` and `saveNotes(notes)`.
- Wraps all calls in `try/catch`, because storage can be full, blocked (private mode), or contain corrupted JSON.
- On any failure, `loadNotes()` returns `[]` instead of crashing.

### 4.2 `state.js`: model layer
Holds the single source of truth:

```js
const state = {
  notes: [],
  sortBy: "newest",   // newest | oldest | title
  editingId: null,    // id of the note being edited, or null
  searchTerm: ""      // for the later search feature
};
```

**Exposes:** `addNote`, `updateNote`, `deleteNote`, `togglePin`, `setSort`, `startEditing`, `stopEditing`, `getVisibleNotes`.

Every function that changes `state.notes` calls `saveNotes` at the end. `getVisibleNotes()` returns a filtered and sorted *copy*, so the stored order is never accidentally changed.

### 4.3 `view.js`: presentation layer
- **Exposes:** `renderNotes(notes)`, `renderForm(editingNote)`, and `renderEmptyState()`.
- Builds elements with `document.createElement` and sets text with `textContent`, so user input can never inject HTML or scripts.
- Contains no business logic. It only turns data into DOM.

### 4.4 `controller.js`: interaction layer
- Attaches listeners once, at startup.
- Uses **event delegation** on the notes container. One listener handles all Edit and Delete clicks by reading `data-action` and `data-id` from the clicked button, so you don't rebind listeners after every render.
- Validates input before calling the state.

### 4.5 `utils.js`: helpers
`generateId()`, `formatDate(iso)`, `sortNotes(notes, sortBy)`, and `debounce(fn, ms)`.

### 4.6 `main.js`: bootstrap

```js
import { loadNotes } from "./storage.js";
import { state } from "./state.js";
import { initController } from "./controller.js";
import { refresh } from "./view.js";

state.notes = loadNotes();
initController();
refresh();
```

## 5. Data Design

**Storage key:** `notes-app-data`

```json
{
  "version": 1,
  "notes": [
    {
      "id": "b1f9c2e0-...",
      "title": "Shopping list",
      "content": "Milk, eggs, bread",
      "createdAt": "2026-12-08T05:53:00.000Z",
      "updatedAt": "2026-12-08T06:10:00.000Z",
      "pinned": false
    }
  ]
}
```

A separate key such as `notes-app-prefs` can store the sort choice and theme.

**Why a version field?** If you later add tags or colors, you can detect old data and migrate it instead of breaking.

## 6. HTML Structure (index.html)

```html
<body>
  <header class="app-header">
    <h1>My Notes</h1>
    <select id="sort-select" aria-label="Sort notes">
      <option value="newest">Newest first</option>
      <option value="oldest">Oldest first</option>
      <option value="title">Title A–Z</option>
    </select>
  </header>

  <main>
    <form id="note-form" class="note-form">
      <label for="note-title">Title</label>
      <input id="note-title" type="text" maxlength="100" />
      <label for="note-content">Note</label>
      <textarea id="note-content" rows="5"></textarea>
      <p id="form-error" class="error" role="alert" hidden></p>
      <button type="submit" id="save-btn">Add note</button>
      <button type="button" id="cancel-btn" hidden>Cancel</button>
    </form>

    <section id="notes-container" class="notes-grid" aria-live="polite"></section>
    <p id="empty-state" hidden>No notes yet. Add your first one.</p>
  </main>
</body>
```

## 7. CSS Architecture
- **Variables first:** define colors, spacing, and radius in `:root` for easy theming and dark mode.
- **Mobile-first:** a single-column base layout, then widen with `@media (min-width: 768px)`.
- **Layout:** CSS Grid for the notes (`grid-template-columns: repeat(auto-fill, minmax(260px, 1fr))`).
- **Naming:** simple BEM-style classes (`.note-card`, `.note-card__title`, `.note-card--pinned`).
- **States:** `.is-editing`, `[hidden]`, and `:focus-visible` outlines for accessibility.

```css
:root {
  --bg: #f7f7f9;
  --card: #ffffff;
  --text: #1f2430;
  --accent: #3b6cf6;
  --danger: #d64545;
  --radius: 10px;
  --gap: 1rem;
}
```

## 8. Key Code Skeletons

**storage.js**
```js
const KEY = "notes-app-data";

export function loadNotes() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data.notes) ? data.notes : [];
  } catch (err) {
    console.error("Could not load notes:", err);
    return [];
  }
}

export function saveNotes(notes) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, notes }));
    return true;
  } catch (err) {
    console.error("Could not save notes:", err);
    return false; // caller can show a warning
  }
}
```

**state.js (add and delete)**
```js
import { saveNotes } from "./storage.js";
import { generateId } from "./utils.js";

export const state = { notes: [], sortBy: "newest", editingId: null, searchTerm: "" };

export function addNote({ title, content }) {
  const now = new Date().toISOString();
  state.notes.push({
    id: generateId(), title, content,
    createdAt: now, updatedAt: now, pinned: false
  });
  saveNotes(state.notes);
}

export function deleteNote(id) {
  state.notes = state.notes.filter(n => n.id !== id);
  saveNotes(state.notes);
}
```

**controller.js (delegation)**
```js
notesContainer.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const { action, id } = btn.dataset;

  if (action === "delete" && confirm("Delete this note?")) deleteNote(id);
  if (action === "edit") startEditing(id);
  if (action === "pin") togglePin(id);
  refresh();
});
```

**view.js (safe rendering)**
```js
function createNoteCard(note) {
  const card = document.createElement("article");
  card.className = "note-card";

  const title = document.createElement("h3");
  title.textContent = note.title || "Untitled"; // textContent = no XSS

  const body = document.createElement("p");
  body.textContent = note.content;

  card.append(title, body /*, date, buttons */);
  return card;
}
```

## 9. Application Lifecycle
1. **Load:** `main.js` reads storage into `state.notes`.
2. **Init:** the controller attaches its listeners.
3. **Render:** `refresh()` draws the form and the notes.
4. **Interact:** user action → controller → state change → save → `refresh()`.
5. **Persist:** every change is already saved, so closing the tab loses nothing.

## 10. Error Handling and Edge Cases

| Case | Handling |
|------|----------|
| Empty title and body | Show an inline error, don't save |
| Corrupted JSON in storage | Catch it, start with an empty list |
| Storage full or blocked | `saveNotes` returns false, show a banner |
| Very long text | `maxlength` on inputs and CSS `overflow-wrap: anywhere` |
| Editing a note that was deleted in another tab | Re-check the id exists before saving |
| Multiple tabs open | Listen to the `storage` event and re-load and re-render |

## 11. Security and Privacy
- Always render with `textContent`, never `innerHTML`, for user content.
- Data stays on the device and nothing is sent anywhere.
- Notes are stored in plain text, so tell users not to store passwords or sensitive data.

## 12. Performance
- Re-rendering the whole list is fine for hundreds of notes. If it ever gets slow, render only changed cards.
- Debounce the search input (200–300 ms).
- Save once per action, not on every keystroke, unless you add auto-save with a debounce.

## 13. Testing Plan (Manual, Beginner-Friendly)
1. Add, edit, and delete a note, then refresh and confirm it persists.
2. Switch sort modes and refresh to confirm the order is remembered.
3. In DevTools → Application → Local Storage, delete the key and reload. The app should show the empty state, not crash.
4. Paste `<script>alert(1)</script>` as a note. It should show as plain text.
5. Resize to phone width and confirm the layout holds.

## 14. Extension Path
The architecture leaves room to grow without a rewrite:
- **Search and tags:** add fields to the note and a filter step in `getVisibleNotes`.
- **Export/import:** a function in `storage.js` that downloads or reads JSON.
- **Drag-and-drop ordering:** add an `order` field to each note.
- **Later backend:** swap `storage.js` for API calls, and the rest of the app stays the same.

