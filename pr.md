# Product Requirements: Simple Notes App (Beginner Project)

## 1. Overview
A small web app where a person can write, read, edit, delete, and arrange notes in the browser. Everything is saved in `localStorage`, so there is no database, no login, and no server. It is built with plain HTML, CSS, and JavaScript, and the goal is to teach core web basics through a real, useful app.

**Learning goals:** DOM manipulation, events, forms, arrays and objects, `localStorage` with JSON, and basic UI state.

## 2. Target User
- **Primary:** a beginner developer building this to learn.
- **End user:** anyone who wants quick private notes on one device.

## 3. Scope

**In scope (MVP):** create, read, edit, delete, arrange, and persist notes.

**Out of scope:** accounts, cloud sync, sharing, rich text, images, collaboration, and mobile apps.

## 4. Core Features (MVP)

| # | Feature | What it does |
|---|---------|--------------|
| 1 | **Create note** | A form with a title and body. "Add" saves it and shows it in the list. |
| 2 | **Read notes** | All notes appear as cards or a list showing the title, a short preview, and the date. Clicking a note shows the full content. |
| 3 | **Edit note** | The user opens a note, changes the title or body, and saves. The "last edited" time updates. |
| 4 | **Delete note** | A delete button with a confirmation ("Delete this note?"). |
| 5 | **Arrange notes** | The user can sort by newest, oldest, or title A–Z. The chosen order is remembered. |
| 6 | **Auto-persist** | Notes are saved to `localStorage` on every change and reloaded on page open. |
| 7 | **Empty state** | When there are no notes, a friendly message says "No notes yet, add your first one." |

## 5. Nice-to-Have (after the MVP)
- **Search** by title or content.
- **Pin** important notes to the top.
- **Drag and drop** for manual ordering.
- **Color labels** or simple tags.
- **Dark mode** toggle.
- **Export/import** notes as a JSON file, which is also a backup against cleared browser data.
- **Character counter** and an auto-save indicator.

## 6. User Stories
1. As a user, I can add a note with a title and text so I can remember something.
2. As a user, I can see all my notes when I open the app so I don't lose anything.
3. As a user, I can edit a note so I can fix or update it.
4. As a user, I can delete a note I no longer need.
5. As a user, I can change the order of my notes so I find the important ones fast.
6. As a user, I can close the browser and find my notes still there.

## 7. Data Model
Each note is one object, stored in an array under a single key such as `notes-app-data`:

```json
{
  "id": "1733640000000",
  "title": "Shopping list",
  "content": "Milk, eggs, bread",
  "createdAt": "2026-12-08T05:53:00Z",
  "updatedAt": "2026-12-08T06:10:00Z",
  "pinned": false
}
```

- **id:** a unique value, such as `Date.now()` or `crypto.randomUUID()`.
- **Storage:** use `JSON.stringify` when saving and `JSON.parse` when loading.

## 8. Screens and Layout
Keep it to one page:
- **Header:** app name and the sort dropdown.
- **Note form:** title input, body textarea, and an Add/Save button.
- **Notes grid or list:** note cards, each with Edit and Delete buttons.
- **Edit mode:** the same form is reused, pre-filled, with a Cancel button.

## 9. Functional Rules
- A note needs at least a title or a body. Reject fully empty notes with a clear message.
- Trim extra whitespace from titles.
- Deleting always asks for confirmation.
- If `localStorage` is empty or the data is corrupted, start with an empty list without crashing.
- Escape user text when rendering it (use `textContent`, not `innerHTML`) so pasted HTML or scripts can't run.

## 10. Non-Functional Requirements
- **Works offline** once the files are loaded.
- **Responsive:** usable on phone and desktop.
- **Accessible basics:** labels on inputs, keyboard-usable buttons, and readable contrast.
- **Performance:** it should feel instant for hundreds of notes.
- **Limit to know about:** `localStorage` holds about 5 MB, and notes live only in that one browser. Clearing site data erases them.

## 11. Suggested File Structure
```
notes-app/
├── index.html
├── style.css
├── script.js
└── README.md
```

## 12. Suggested Build Order
1. HTML layout and basic CSS.
2. Add a note and render it on screen.
3. Save to and load from `localStorage`.
4. Delete a note.
5. Edit a note.
6. Sorting.
7. Empty state, validation, and polish.
8. Pick one nice-to-have, such as search or pin.

## 13. Success Criteria
- All MVP features work without errors in the browser console.
- Notes survive a page refresh and a browser restart.
- The app is usable on a phone-sized screen.
- The code is split into small functions (`addNote`, `renderNotes`, `saveNotes`, and so on) that you can explain to someone else.

