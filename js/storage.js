(function (app) {
  "use strict";

  var DATA_KEY = "notes-app-data";
  var PREFS_KEY = "notes-app-prefs";
  var MODE_KEY = "notes-app-mode";

  function loadNotes() {
    try {
      var raw = localStorage.getItem(DATA_KEY);
      if (!raw) return [];
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.notes)) return [];
      return data.notes.map(function (note, index) {
        if (typeof note.order === "number") return note;
        return Object.assign({}, note, { order: index });
      });
    } catch (err) {
      console.error("Could not load notes:", err);
      return [];
    }
  }

  function saveNotes(notes) {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify({ version: 1, notes: notes }));
      return true;
    } catch (err) {
      console.error("Could not save notes:", err);
      return false;
    }
  }

  function loadPrefs() {
    try {
      var raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return { sortBy: "newest", theme: "light" };
      var prefs = JSON.parse(raw);
      var validSorts = ["newest", "oldest", "title", "custom"];
      var validThemes = ["light", "dark"];
      var sortBy = prefs && validSorts.indexOf(prefs.sortBy) !== -1 ? prefs.sortBy : "newest";
      var theme = prefs && validThemes.indexOf(prefs.theme) !== -1 ? prefs.theme : "light";
      return { sortBy: sortBy, theme: theme };
    } catch (err) {
      console.error("Could not load preferences:", err);
      return { sortBy: "newest", theme: "light" };
    }
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
      return true;
    } catch (err) {
      console.error("Could not save preferences:", err);
      return false;
    }
  }

  function loadMode() {
    try {
      return localStorage.getItem(MODE_KEY) || "";
    } catch (err) {
      return "";
    }
  }

  function saveMode(mode) {
    try {
      if (!mode) {
        localStorage.removeItem(MODE_KEY);
      } else {
        localStorage.setItem(MODE_KEY, mode);
      }
    } catch (err) {
      console.error("Could not save mode:", err);
    }
  }

  app.storage = {
    DATA_KEY: DATA_KEY,
    PREFS_KEY: PREFS_KEY,
    MODE_KEY: MODE_KEY,
    loadNotes: loadNotes,
    saveNotes: saveNotes,
    loadPrefs: loadPrefs,
    savePrefs: savePrefs,
    loadMode: loadMode,
    saveMode: saveMode
  };
})(window.NotesApp = window.NotesApp || {});
