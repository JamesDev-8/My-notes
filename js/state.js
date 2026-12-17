(function (app) {
  "use strict";

  var state = {
    notes: [],
    sortBy: "newest",
    theme: "light",
    editingId: null,
    searchTerm: "",
    expandedId: null,
    storageError: false,
    storageErrorText: "Could not save changes to browser storage. Free up space or check your browser privacy settings.",
    auth: {
      status: "unauthenticated", // unauthenticated | guest | authenticated
      user: null,
      profile: null,
      mode: "signin", // signin | signup
      busy: false,
      error: "",
      info: ""
    }
  };

  function isCloudMode() {
    return state.auth.status === "authenticated" && Boolean(app.supabase);
  }

  function handleCloudError(err) {
    console.error("Cloud sync error:", err);
    state.storageError = true;
    state.storageErrorText =
      (err && err.message) || "Could not sync changes with Supabase. Please try again.";
    if (app.view && typeof app.view.refresh === "function") {
      app.view.refresh();
    }
  }

  function persistPrefs() {
    var prefs = { sortBy: state.sortBy, theme: state.theme };
    app.storage.savePrefs(prefs);
    if (isCloudMode() && state.auth.user) {
      app.supabase.upsertPreferences(state.auth.user.id, prefs).catch(handleCloudError);
    }
  }

  function addNote(input) {
    var now = new Date().toISOString();
    var minOrder = state.notes.reduce(function (min, n) {
      return typeof n.order === "number" && n.order < min ? n.order : min;
    }, 0);
    var note = {
      id: app.utils.generateId(),
      title: input.title,
      content: input.content,
      createdAt: now,
      updatedAt: now,
      pinned: false,
      order: state.notes.length > 0 ? minOrder - 1 : 0
    };
    state.notes.push(note);
    state.storageError = false;

    if (isCloudMode()) {
      app.supabase
        .insertNote(note)
        .then(function (saved) {
          state.notes = state.notes.map(function (n) {
            return n.id === note.id ? saved : n;
          });
          if (app.view && typeof app.view.refresh === "function") {
            app.view.refresh();
          }
        })
        .catch(handleCloudError);
    } else {
      state.storageError = !app.storage.saveNotes(state.notes);
    }
  }

  function updateNote(id, input) {
    var exists = state.notes.some(function (n) {
      return n.id === id;
    });
    if (!exists) {
      state.editingId = null;
      return false;
    }

    var now = new Date().toISOString();
    state.notes = state.notes.map(function (note) {
      if (note.id !== id) return note;
      return {
        id: note.id,
        title: input.title,
        content: input.content,
        createdAt: note.createdAt,
        updatedAt: now,
        pinned: Boolean(note.pinned),
        order: typeof note.order === "number" ? note.order : 0
      };
    });
    state.editingId = null;
    state.storageError = false;

    if (isCloudMode()) {
      app.supabase
        .updateNote(id, { title: input.title, content: input.content })
        .then(function (saved) {
          if (!saved) return;
          state.notes = state.notes.map(function (n) {
            return n.id === id ? saved : n;
          });
          if (app.view && typeof app.view.refresh === "function") {
            app.view.refresh();
          }
        })
        .catch(handleCloudError);
    } else {
      state.storageError = !app.storage.saveNotes(state.notes);
    }
    return true;
  }

  function deleteNote(id) {
    state.notes = state.notes.filter(function (note) {
      return note.id !== id;
    });
    if (state.editingId === id) {
      state.editingId = null;
    }
    if (state.expandedId === id) {
      state.expandedId = null;
    }
    state.storageError = false;

    if (isCloudMode()) {
      app.supabase.deleteNote(id).catch(handleCloudError);
    } else {
      state.storageError = !app.storage.saveNotes(state.notes);
    }
  }

  function togglePin(id) {
    var nextPinned = false;
    state.notes = state.notes.map(function (note) {
      if (note.id !== id) return note;
      nextPinned = !note.pinned;
      return {
        id: note.id,
        title: note.title,
        content: note.content,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt,
        pinned: nextPinned,
        order: typeof note.order === "number" ? note.order : 0
      };
    });
    state.storageError = false;

    if (isCloudMode()) {
      app.supabase.updateNote(id, { pinned: nextPinned }).catch(handleCloudError);
    } else {
      state.storageError = !app.storage.saveNotes(state.notes);
    }
  }

  function reorderNotes(draggedId, targetId, insertBefore) {
    if (!draggedId || !targetId || draggedId === targetId) return false;

    var ordered = getVisibleNotes();
    var draggedNote = ordered.find(function (n) { return n.id === draggedId; });
    var targetNote = ordered.find(function (n) { return n.id === targetId; });
    if (!draggedNote || !targetNote) return false;
    if (Boolean(draggedNote.pinned) !== Boolean(targetNote.pinned)) return false;

    var remaining = ordered.filter(function (n) { return n.id !== draggedId; });
    var targetIndex = remaining.findIndex(function (n) { return n.id === targetId; });
    if (targetIndex === -1) return false;

    var insertIndex = insertBefore ? targetIndex : targetIndex + 1;
    remaining.splice(insertIndex, 0, draggedNote);

    var orderMap = {};
    var orderPairs = [];
    remaining.forEach(function (note, idx) {
      orderMap[note.id] = idx;
      orderPairs.push({ id: note.id, order: idx });
    });

    state.notes = state.notes.map(function (note) {
      return {
        id: note.id,
        title: note.title,
        content: note.content,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt,
        pinned: Boolean(note.pinned),
        order: orderMap[note.id] !== undefined ? orderMap[note.id] : 0
      };
    });
    state.sortBy = "custom";
    state.storageError = false;

    if (isCloudMode()) {
      app.supabase.updateNoteOrders(orderPairs).catch(handleCloudError);
      persistPrefs();
    } else {
      state.storageError = !app.storage.saveNotes(state.notes);
      persistPrefs();
    }
    return true;
  }

  function setSort(sortBy) {
    state.sortBy = sortBy;
    persistPrefs();
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    persistPrefs();
  }

  function startEditing(id) {
    var exists = state.notes.some(function (n) {
      return n.id === id;
    });
    state.editingId = exists ? id : null;
  }

  function stopEditing() {
    state.editingId = null;
  }

  function toggleExpanded(id) {
    state.expandedId = state.expandedId === id ? null : id;
  }

  function getVisibleNotes() {
    var term = state.searchTerm.trim().toLowerCase();
    var filtered = term
      ? state.notes.filter(function (note) {
          return (
            (note.title || "").toLowerCase().indexOf(term) !== -1 ||
            (note.content || "").toLowerCase().indexOf(term) !== -1
          );
        })
      : state.notes;
    return app.utils.sortNotes(filtered, state.sortBy);
  }

  app.state = state;
  app.model = {
    isCloudMode: isCloudMode,
    addNote: addNote,
    updateNote: updateNote,
    deleteNote: deleteNote,
    togglePin: togglePin,
    reorderNotes: reorderNotes,
    setSort: setSort,
    toggleTheme: toggleTheme,
    startEditing: startEditing,
    stopEditing: stopEditing,
    toggleExpanded: toggleExpanded,
    getVisibleNotes: getVisibleNotes
  };
})(window.NotesApp = window.NotesApp || {});
