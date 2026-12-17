# My Notes

A plain HTML, CSS, and JavaScript notes app with **Supabase Authentication & Cloud Sync**, plus an offline **Local Mode** fallback (`localStorage`)—no server, no build tools, and no plugins required.

## Features

- **Supabase Auth (Sign In & Create Account):** Styled to match the My Notes light/dark theme, using Supabase Auth (`/auth/v1`) and RLS-protected tables (`public.users`, `public.notes`, `public.user_preferences`).
- **Offline Local Mode:** Optionally continue without an account to save notes locally in `localStorage`.
- **Left Notes Sidebar:** Saved notes live in a dedicated left sidebar on desktop (and stack below the editor on mobile), with a `Pinned` section on top.
- **Pin, Share & Drag-and-Drop:** Pin important notes, share/copy notes to clipboard, and drag notes above or below one another for a custom order.
- **Dark & Light Mode:** Toggle between normal light mode and dark mode from the header; synced to Supabase when signed in and saved in `localStorage`.

## How to Run

Open [index.html](index.html) directly in your browser (double-click the file).

## Folder Structure

```text
├── index.html          # Main page HTML structure (auth screen + workspace)
├── schema.sql          # Supabase PostgreSQL schema, triggers, and RLS policies
├── css/
│   ├── base.css        # Light & dark theme variables, reset, and typography
│   ├── layout.css      # Sticky header, auth screen, left sidebar, and right editor
│   └── components.css  # Auth card, sidebar cards, pin/share controls, form, buttons
├── js/
│   ├── utils.js        # ID generator, date formatting, and sort helpers
│   ├── supabase.js     # Supabase Auth & REST client using publishable key
│   ├── storage.js      # localStorage read/write layer (guest notes + preferences)
│   ├── state.js        # App state, cloud/local persistence, and note operations
│   ├── view.js         # Safe DOM rendering (createElement + textContent)
│   ├── controller.js   # Event listeners, auth actions, validation, and drag/drop
│   └── main.js         # Entry point that restores auth session or guest mode
└── README.md           # Project overview and folder guide
```
