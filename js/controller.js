(function (app) {
  "use strict";

  var dragState = {
    draggedId: null,
    draggedPinned: null
  };

  function clearFormInputs() {
    app.view.els.titleInput.value = "";
    app.view.els.contentInput.value = "";
  }

  function loadCloudWorkspace(session) {
    app.state.auth.status = "authenticated";
    app.state.auth.user = session.user;
    app.state.auth.error = "";
    app.state.auth.info = "";
    app.state.storageError = false;
    app.storage.saveMode("cloud");

    return Promise.all([
      app.supabase.fetchNotes(),
      app.supabase.fetchPreferences(session.user.id).catch(function () { return null; }),
      app.supabase.fetchProfile(session.user.id).catch(function () { return null; })
    ]).then(function (results) {
      app.state.notes = results[0] || [];
      var cloudPrefs = results[1];
      if (cloudPrefs) {
        app.state.sortBy = cloudPrefs.sortBy || app.state.sortBy;
        app.state.theme = cloudPrefs.theme || app.state.theme;
        app.storage.savePrefs({ sortBy: app.state.sortBy, theme: app.state.theme });
      }
      app.state.auth.profile = results[2];
      app.view.renderForm(null);
      clearFormInputs();
      app.view.refresh();
    });
  }

  function enterGuestWorkspace() {
    app.state.auth.status = "guest";
    app.state.auth.user = null;
    app.state.auth.profile = null;
    app.state.auth.error = "";
    app.state.auth.info = "";
    app.state.storageError = false;
    app.storage.saveMode("guest");

    var prefs = app.storage.loadPrefs();
    app.state.notes = app.storage.loadNotes();
    app.state.sortBy = prefs.sortBy;
    app.state.theme = prefs.theme;
    app.view.renderForm(null);
    clearFormInputs();
    app.view.refresh();
  }

  function handleAuthTabClick(event) {
    var btn = event.target.closest("[data-auth-mode]");
    if (!btn) return;
    app.state.auth.mode = btn.dataset.authMode === "signup" ? "signup" : "signin";
    app.state.auth.error = "";
    app.state.auth.info = "";
    app.view.renderAuth();
  }

  function handlePasswordToggle() {
    var input = app.view.els.authPassword;
    var toggle = app.view.els.passwordToggle;
    if (!input || !toggle) return;
    var show = input.type === "password";
    input.type = show ? "text" : "password";
    toggle.textContent = show ? "Hide" : "Show";
    toggle.setAttribute("aria-pressed", show ? "true" : "false");
    toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
  }

  function handleAuthSubmit(event) {
    event.preventDefault();
    var email = (app.view.els.authEmail.value || "").trim();
    var password = app.view.els.authPassword.value || "";
    var displayName = app.view.els.authName ? app.view.els.authName.value.trim() : "";

    app.state.auth.error = "";
    app.state.auth.info = "";

    if (!email || email.indexOf("@") === -1) {
      app.state.auth.error = "Please enter a valid email address.";
      app.view.renderAuth();
      app.view.els.authEmail.focus();
      return;
    }
    if (password.length < 6) {
      app.state.auth.error = "Password must be at least 6 characters.";
      app.view.renderAuth();
      app.view.els.authPassword.focus();
      return;
    }

    app.state.auth.busy = true;
    app.view.renderAuth();

    var authPromise =
      app.state.auth.mode === "signup"
        ? app.supabase.signUp(email, password, displayName)
        : app.supabase.signIn(email, password);

    authPromise
      .then(function (result) {
        app.state.auth.busy = false;
        if (result.needsConfirmation) {
          app.state.auth.mode = "signin";
          app.state.auth.info =
            "Account created! Check your email to confirm your address, then sign in.";
          app.view.els.authPassword.value = "";
          app.view.renderAuth();
          return;
        }
        return loadCloudWorkspace(result.session).then(function () {
          app.view.els.authPassword.value = "";
          app.view.showToast("Signed in");
        });
      })
      .catch(function (err) {
        app.state.auth.busy = false;
        app.state.auth.error = (err && err.message) || "Authentication failed. Please try again.";
        app.view.renderAuth();
      });
  }

  function handleContinueAsGuest() {
    enterGuestWorkspace();
  }

  function handleOpenAuthFromGuest() {
    app.state.auth.status = "unauthenticated";
    app.state.auth.mode = "signin";
    app.state.auth.error = "";
    app.state.auth.info = "";
    app.storage.saveMode("");
    app.view.refresh();
    if (app.view.els.authEmail) app.view.els.authEmail.focus();
  }

  function handleSignOut() {
    app.supabase.signOut().then(function () {
      app.state.notes = [];
      app.state.editingId = null;
      app.state.expandedId = null;
      app.state.storageError = false;
      app.state.auth.status = "unauthenticated";
      app.state.auth.user = null;
      app.state.auth.profile = null;
      app.state.auth.mode = "signin";
      app.state.auth.error = "";
      app.state.auth.info = "Signed out.";
      app.storage.saveMode("");
      app.view.renderForm(null);
      clearFormInputs();
      app.view.refresh();
    });
  }

  function handleFormSubmit(event) {
    event.preventDefault();

    var title = app.view.els.titleInput.value.trim();
    var content = app.view.els.contentInput.value.trim();

    if (!title && !content) {
      app.view.showFormError("Please enter a title or some note text before saving.");
      app.view.els.titleInput.focus();
      return;
    }

    app.view.showFormError("");

    if (app.state.editingId) {
      var updated = app.model.updateNote(app.state.editingId, { title: title, content: content });
      if (!updated) {
        app.view.showFormError("That note was removed before your changes could be saved.");
      }
      app.view.renderForm(null);
      clearFormInputs();
    } else {
      app.model.addNote({ title: title, content: content });
      clearFormInputs();
    }

    app.view.refresh();
  }

  function handleCancelEdit() {
    app.model.stopEditing();
    app.view.showFormError("");
    app.view.renderForm(null);
    clearFormInputs();
    app.view.refresh();
  }

  function handleSortChange() {
    app.model.setSort(app.view.els.sortSelect.value);
    app.view.refresh();
  }

  function handleThemeToggle() {
    app.model.toggleTheme();
    app.view.renderTheme(app.state.theme);
  }

  function copyTextFallback(text) {
    var textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  function copyNoteToClipboard(shareText) {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      navigator.clipboard
        .writeText(shareText)
        .then(function () {
          app.view.showToast("Note copied to clipboard");
        })
        .catch(function () {
          if (copyTextFallback(shareText)) {
            app.view.showToast("Note copied to clipboard");
          } else {
            app.view.showToast("Could not copy note");
          }
        });
      return;
    }

    if (copyTextFallback(shareText)) {
      app.view.showToast("Note copied to clipboard");
    } else {
      app.view.showToast("Sharing is not supported in this browser");
    }
  }

  function handleShareNote(note) {
    var title = (note.title || "").trim() || "Untitled";
    var body = note.content || "";
    var shareText = body ? title + "\n\n" + body : title;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      navigator
        .share({ title: title, text: body || title })
        .then(function () {
          app.view.showToast("Note shared");
        })
        .catch(function (err) {
          if (err && err.name === "AbortError") return;
          copyNoteToClipboard(shareText);
        });
      return;
    }

    copyNoteToClipboard(shareText);
  }

  function clearDropIndicators() {
    var cards = app.view.els.notesContainer.querySelectorAll(".note-card");
    cards.forEach(function (card) {
      card.classList.remove("is-drop-before", "is-drop-after");
    });
  }

  function handleDragStart(event) {
    if (event.target && event.target.closest && event.target.closest("button")) {
      event.preventDefault();
      return;
    }
    var card = event.target.closest(".note-card");
    if (!card) return;
    dragState.draggedId = card.dataset.id;
    dragState.draggedPinned = card.dataset.pinned === "true";
    card.classList.add("is-dragging");
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", dragState.draggedId);
    }
  }

  function handleDragOver(event) {
    if (!dragState.draggedId) return;
    var card = event.target.closest(".note-card");
    if (!card || card.dataset.id === dragState.draggedId) {
      clearDropIndicators();
      return;
    }
    var targetPinned = card.dataset.pinned === "true";
    if (targetPinned !== dragState.draggedPinned) {
      clearDropIndicators();
      return;
    }

    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }

    var rect = card.getBoundingClientRect();
    var insertBefore = event.clientY < rect.top + rect.height / 2;

    clearDropIndicators();
    card.classList.add(insertBefore ? "is-drop-before" : "is-drop-after");
  }

  function handleDragLeave(event) {
    var card = event.target.closest(".note-card");
    if (!card) return;
    if (!card.contains(event.relatedTarget)) {
      card.classList.remove("is-drop-before", "is-drop-after");
    }
  }

  function handleDrop(event) {
    if (!dragState.draggedId) return;
    var card = event.target.closest(".note-card");
    if (!card || card.dataset.id === dragState.draggedId) return;

    var targetPinned = card.dataset.pinned === "true";
    if (targetPinned !== dragState.draggedPinned) return;

    event.preventDefault();
    var rect = card.getBoundingClientRect();
    var insertBefore = event.clientY < rect.top + rect.height / 2;

    var moved = app.model.reorderNotes(dragState.draggedId, card.dataset.id, insertBefore);
    clearDropIndicators();
    dragState.draggedId = null;
    dragState.draggedPinned = null;

    if (moved) {
      app.view.refresh();
    }
  }

  function handleDragEnd() {
    clearDropIndicators();
    var dragging = app.view.els.notesContainer.querySelectorAll(".is-dragging");
    dragging.forEach(function (card) {
      card.classList.remove("is-dragging");
    });
    dragState.draggedId = null;
    dragState.draggedPinned = null;
  }

  function handleNotesClick(event) {
    var btn = event.target.closest("[data-action]");
    if (btn) {
      var action = btn.dataset.action;
      var id = btn.dataset.id;

      if (action === "share") {
        var noteToShare = app.state.notes.find(function (n) {
          return n.id === id;
        });
        if (noteToShare) {
          handleShareNote(noteToShare);
        }
        return;
      }

      if (action === "pin") {
        app.model.togglePin(id);
        app.view.refresh();
        return;
      }

      if (action === "delete") {
        if (window.confirm("Delete this note?")) {
          var wasEditingDeleted = app.state.editingId === id;
          app.model.deleteNote(id);
          if (wasEditingDeleted) {
            app.view.renderForm(null);
            clearFormInputs();
            app.view.showFormError("");
          }
          app.view.refresh();
        }
        return;
      }

      if (action === "edit") {
        app.model.startEditing(id);
        var noteToEdit = app.state.notes.find(function (n) {
          return n.id === id;
        });
        if (noteToEdit) {
          app.view.showFormError("");
          app.view.renderForm(noteToEdit);
          app.view.refresh();
          app.view.els.titleInput.focus();
          app.view.els.noteForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        return;
      }
    }

    var card = event.target.closest(".note-card");
    if (card && card.dataset.id) {
      app.model.toggleExpanded(card.dataset.id);
      app.view.refresh();
    }
  }

  function handleNotesKeyDown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (!event.target || !event.target.classList || !event.target.classList.contains("note-card")) {
      return;
    }
    event.preventDefault();
    if (event.target.dataset && event.target.dataset.id) {
      app.model.toggleExpanded(event.target.dataset.id);
      app.view.refresh();
    }
  }

  function handleStorageSync(event) {
    if (event.key === app.storage.DATA_KEY && app.state.auth.status === "guest") {
      app.state.notes = app.storage.loadNotes();
      if (
        app.state.editingId &&
        !app.state.notes.some(function (n) { return n.id === app.state.editingId; })
      ) {
        app.model.stopEditing();
        app.view.renderForm(null);
        clearFormInputs();
      }
      app.view.refresh();
    }
    if (event.key === app.storage.PREFS_KEY) {
      var prefs = app.storage.loadPrefs();
      app.state.sortBy = prefs.sortBy;
      app.state.theme = prefs.theme;
      app.view.refresh();
    }
  }

  function initController() {
    if (app.view.els.authTabs) {
      app.view.els.authTabs.addEventListener("click", handleAuthTabClick);
    }
    if (app.view.els.passwordToggle) {
      app.view.els.passwordToggle.addEventListener("click", handlePasswordToggle);
    }
    if (app.view.els.authForm) {
      app.view.els.authForm.addEventListener("submit", handleAuthSubmit);
    }
    if (app.view.els.guestBtn) {
      app.view.els.guestBtn.addEventListener("click", handleContinueAsGuest);
    }
    if (app.view.els.authOpenBtn) {
      app.view.els.authOpenBtn.addEventListener("click", handleOpenAuthFromGuest);
    }
    if (app.view.els.logoutBtn) {
      app.view.els.logoutBtn.addEventListener("click", handleSignOut);
    }

    app.view.els.noteForm.addEventListener("submit", handleFormSubmit);
    app.view.els.cancelBtn.addEventListener("click", handleCancelEdit);
    app.view.els.sortSelect.addEventListener("change", handleSortChange);
    app.view.els.themeToggle.addEventListener("click", handleThemeToggle);
    app.view.els.notesContainer.addEventListener("click", handleNotesClick);
    app.view.els.notesContainer.addEventListener("keydown", handleNotesKeyDown);
    app.view.els.notesContainer.addEventListener("dragstart", handleDragStart);
    app.view.els.notesContainer.addEventListener("dragover", handleDragOver);
    app.view.els.notesContainer.addEventListener("dragleave", handleDragLeave);
    app.view.els.notesContainer.addEventListener("drop", handleDrop);
    app.view.els.notesContainer.addEventListener("dragend", handleDragEnd);
    window.addEventListener("storage", handleStorageSync);
  }

  app.controller = {
    initController: initController,
    loadCloudWorkspace: loadCloudWorkspace,
    enterGuestWorkspace: enterGuestWorkspace
  };
})(window.NotesApp = window.NotesApp || {});
