(function (app) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  var els = {
    storageWarning: document.getElementById("storage-warning"),
    storageWarningText: document.getElementById("storage-warning-text"),
    countBadge: document.getElementById("notes-count-badge"),
    syncStatusPill: document.getElementById("sync-status-pill"),
    syncStatusText: document.getElementById("sync-status-text"),
    userChip: document.getElementById("user-chip"),
    userAvatar: document.getElementById("user-avatar"),
    userName: document.getElementById("user-name"),
    authOpenBtn: document.getElementById("auth-open-btn"),
    logoutBtn: document.getElementById("logout-btn"),
    themeToggle: document.getElementById("theme-toggle"),
    themeLabel: document.getElementById("theme-label"),
    themeIconMoon: document.getElementById("theme-icon-moon"),
    themeIconSun: document.getElementById("theme-icon-sun"),
    authView: document.getElementById("auth-view"),
    authHeading: document.getElementById("auth-heading"),
    authSubtitle: document.getElementById("auth-subtitle"),
    authTabs: document.getElementById("auth-tabs"),
    tabSignin: document.getElementById("tab-signin"),
    tabSignup: document.getElementById("tab-signup"),
    authForm: document.getElementById("auth-form"),
    authNameField: document.getElementById("auth-name-field"),
    authName: document.getElementById("auth-name"),
    authEmail: document.getElementById("auth-email"),
    authPassword: document.getElementById("auth-password"),
    passwordToggle: document.getElementById("password-toggle"),
    authError: document.getElementById("auth-error"),
    authInfo: document.getElementById("auth-info"),
    authSubmitBtn: document.getElementById("auth-submit-btn"),
    guestBtn: document.getElementById("guest-btn"),
    workspaceView: document.getElementById("workspace-view"),
    sortSelect: document.getElementById("sort-select"),
    noteForm: document.getElementById("note-form"),
    formModeBadge: document.getElementById("form-mode-badge"),
    titleInput: document.getElementById("note-title"),
    contentInput: document.getElementById("note-content"),
    formError: document.getElementById("form-error"),
    saveBtn: document.getElementById("save-btn"),
    cancelBtn: document.getElementById("cancel-btn"),
    notesContainer: document.getElementById("notes-container"),
    emptyState: document.getElementById("empty-state"),
    toast: document.getElementById("toast")
  };

  var toastTimer = null;

  function createShareIcon() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "15");
    svg.setAttribute("height", "15");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    var circle1 = document.createElementNS(SVG_NS, "circle");
    circle1.setAttribute("cx", "18");
    circle1.setAttribute("cy", "5");
    circle1.setAttribute("r", "3");

    var circle2 = document.createElementNS(SVG_NS, "circle");
    circle2.setAttribute("cx", "6");
    circle2.setAttribute("cy", "12");
    circle2.setAttribute("r", "3");

    var circle3 = document.createElementNS(SVG_NS, "circle");
    circle3.setAttribute("cx", "18");
    circle3.setAttribute("cy", "19");
    circle3.setAttribute("r", "3");

    var line1 = document.createElementNS(SVG_NS, "line");
    line1.setAttribute("x1", "8.59");
    line1.setAttribute("y1", "13.51");
    line1.setAttribute("x2", "15.42");
    line1.setAttribute("y2", "17.49");

    var line2 = document.createElementNS(SVG_NS, "line");
    line2.setAttribute("x1", "15.41");
    line2.setAttribute("y1", "6.51");
    line2.setAttribute("x2", "8.59");
    line2.setAttribute("y2", "10.49");

    svg.append(circle1, circle2, circle3, line1, line2);
    return svg;
  }

  function createPinIcon(isPinned) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "15");
    svg.setAttribute("height", "15");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", isPinned ? "currentColor" : "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    var path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M12 17v5");
    var pinShape = document.createElementNS(SVG_NS, "path");
    pinShape.setAttribute(
      "d",
      "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"
    );

    svg.appendChild(path);
    svg.appendChild(pinShape);
    return svg;
  }

  function createSectionLabel(text, count, spaced) {
    var heading = document.createElement("div");
    heading.className = spaced
      ? "sidebar-section-label sidebar-section-label--spaced"
      : "sidebar-section-label";

    var titleSpan = document.createElement("span");
    titleSpan.textContent = text;

    var countSpan = document.createElement("span");
    countSpan.textContent = String(count);

    heading.append(titleSpan, countSpan);
    return heading;
  }

  function createNoteCard(note) {
    var isExpanded = app.state.expandedId === note.id;
    var card = document.createElement("article");
    card.className = "note-card";
    card.dataset.id = note.id;
    card.dataset.pinned = note.pinned ? "true" : "false";
    card.draggable = true;
    card.tabIndex = 0;
    card.setAttribute("aria-expanded", isExpanded ? "true" : "false");

    if (note.pinned) {
      card.classList.add("note-card--pinned");
    }
    if (app.state.editingId === note.id) {
      card.classList.add("is-editing");
    }
    if (isExpanded) {
      card.classList.add("is-expanded");
    }

    var hasTitle = Boolean(note.title && note.title.trim());
    var labelTarget = hasTitle ? note.title.trim() : "Untitled note";

    var topRow = document.createElement("div");
    topRow.className = "note-card__top";

    var bodyWrap = document.createElement("div");
    bodyWrap.className = "note-card__body-wrap";

    var header = document.createElement("header");
    var titleEl = document.createElement("h3");
    titleEl.className = hasTitle
      ? "note-card__title"
      : "note-card__title note-card__title--untitled";
    titleEl.textContent = hasTitle ? note.title.trim() : "Untitled";
    header.appendChild(titleEl);

    var contentEl = document.createElement("p");
    contentEl.className = "note-card__content";
    contentEl.textContent = note.content;

    bodyWrap.append(header, contentEl);

    var topActions = document.createElement("div");
    topActions.className = "note-card__top-actions";

    var shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "btn btn--icon btn--share";
    shareBtn.dataset.action = "share";
    shareBtn.dataset.id = note.id;
    shareBtn.setAttribute("aria-label", "Share " + labelTarget);
    shareBtn.setAttribute("title", "Share note");
    shareBtn.appendChild(createShareIcon());

    var pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.className = note.pinned ? "btn btn--pin is-pinned" : "btn btn--pin";
    pinBtn.dataset.action = "pin";
    pinBtn.dataset.id = note.id;
    pinBtn.setAttribute("aria-pressed", note.pinned ? "true" : "false");
    pinBtn.setAttribute("aria-label", (note.pinned ? "Unpin " : "Pin ") + labelTarget);
    pinBtn.setAttribute("title", note.pinned ? "Unpin note" : "Pin note");
    pinBtn.appendChild(createPinIcon(Boolean(note.pinned)));

    topActions.append(shareBtn, pinBtn);
    topRow.append(bodyWrap, topActions);

    var footer = document.createElement("footer");
    footer.className = "note-card__footer";

    var timeEl = document.createElement("time");
    timeEl.className = "note-card__date";
    var isEdited = Boolean(note.updatedAt && note.createdAt && note.updatedAt !== note.createdAt);
    timeEl.dateTime = note.updatedAt || note.createdAt;
    timeEl.textContent = isEdited
      ? "Edited " + app.utils.formatDateTime(note.updatedAt)
      : app.utils.formatDate(note.createdAt);
    timeEl.title = isEdited
      ? "Created " + app.utils.formatDateTime(note.createdAt) + " · Edited " + app.utils.formatDateTime(note.updatedAt)
      : "Created " + app.utils.formatDateTime(note.createdAt);

    var actions = document.createElement("div");
    actions.className = "note-card__actions";

    var editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn--card";
    editBtn.dataset.action = "edit";
    editBtn.dataset.id = note.id;
    editBtn.setAttribute("aria-label", "Edit " + labelTarget);
    editBtn.textContent = "Edit";

    var deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn--card btn--danger";
    deleteBtn.dataset.action = "delete";
    deleteBtn.dataset.id = note.id;
    deleteBtn.setAttribute("aria-label", "Delete " + labelTarget);
    deleteBtn.textContent = "Delete";

    actions.append(editBtn, deleteBtn);
    footer.append(timeEl, actions);

    card.append(topRow, footer);
    return card;
  }

  function renderNotes(notes) {
    els.notesContainer.replaceChildren();
    var fragment = document.createDocumentFragment();

    var pinned = notes.filter(function (note) {
      return Boolean(note.pinned);
    });
    var others = notes.filter(function (note) {
      return !note.pinned;
    });

    if (pinned.length > 0) {
      fragment.appendChild(createSectionLabel("Pinned", pinned.length, false));
      pinned.forEach(function (note) {
        fragment.appendChild(createNoteCard(note));
      });
      if (others.length > 0) {
        fragment.appendChild(createSectionLabel("Others", others.length, true));
      }
    }

    others.forEach(function (note) {
      fragment.appendChild(createNoteCard(note));
    });

    els.notesContainer.appendChild(fragment);
  }

  function renderEmptyState(isEmpty) {
    els.emptyState.hidden = !isEmpty;
    els.notesContainer.hidden = isEmpty;
  }

  function renderForm(editingNote) {
    if (editingNote) {
      els.noteForm.classList.add("is-editing");
      els.formModeBadge.textContent = "Editing note";
      els.titleInput.value = editingNote.title || "";
      els.contentInput.value = editingNote.content || "";
      els.saveBtn.textContent = "Save changes";
      els.cancelBtn.hidden = false;
    } else {
      els.noteForm.classList.remove("is-editing");
      els.formModeBadge.textContent = "New note";
      els.saveBtn.textContent = "Add note";
      els.cancelBtn.hidden = true;
    }
  }

  function showFormError(message) {
    if (message) {
      els.formError.textContent = message;
      els.formError.hidden = false;
    } else {
      els.formError.textContent = "";
      els.formError.hidden = true;
    }
  }

  function renderAuth() {
    var auth = app.state.auth;
    var showAuthScreen = auth.status === "unauthenticated";
    if (els.authView) els.authView.hidden = !showAuthScreen;
    if (els.workspaceView) els.workspaceView.hidden = showAuthScreen;

    var isSignup = auth.mode === "signup";
    if (els.tabSignin && els.tabSignup) {
      els.tabSignin.classList.toggle("is-active", !isSignup);
      els.tabSignin.setAttribute("aria-selected", !isSignup ? "true" : "false");
      els.tabSignup.classList.toggle("is-active", isSignup);
      els.tabSignup.setAttribute("aria-selected", isSignup ? "true" : "false");
    }
    if (els.authNameField) els.authNameField.hidden = !isSignup;
    if (els.authHeading) els.authHeading.textContent = isSignup ? "Create your account" : "Welcome back";
    if (els.authSubtitle) {
      els.authSubtitle.textContent = isSignup
        ? "Sign up to save and sync your notes with Supabase."
        : "Sign in to sync your notes securely across devices.";
    }
    if (els.authPassword) {
      els.authPassword.setAttribute("autocomplete", isSignup ? "new-password" : "current-password");
    }
    if (els.authSubmitBtn) {
      els.authSubmitBtn.disabled = auth.busy;
      els.authSubmitBtn.textContent = auth.busy
        ? (isSignup ? "Creating account..." : "Signing in...")
        : (isSignup ? "Create account" : "Sign in");
    }
    if (els.guestBtn) els.guestBtn.disabled = auth.busy;

    if (els.authError) {
      els.authError.textContent = auth.error || "";
      els.authError.hidden = !auth.error;
    }
    if (els.authInfo) {
      els.authInfo.textContent = auth.info || "";
      els.authInfo.hidden = !auth.info;
    }
  }

  function renderTheme(theme) {
    var isDark = theme === "dark";
    if (document.documentElement) {
      document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    }
    if (els.themeToggle) {
      els.themeToggle.setAttribute("aria-pressed", isDark ? "true" : "false");
      els.themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to normal light mode" : "Switch to dark mode"
      );
    }
    if (els.themeLabel) {
      els.themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
    }
    if (els.themeIconMoon) {
      els.themeIconMoon.hidden = isDark;
    }
    if (els.themeIconSun) {
      els.themeIconSun.hidden = !isDark;
    }
  }

  function renderHeader() {
    var auth = app.state.auth;
    var inWorkspace = auth.status !== "unauthenticated";
    var count = app.state.notes.length;

    if (els.countBadge) {
      els.countBadge.textContent = count + (count === 1 ? " note" : " notes");
      els.countBadge.hidden = !inWorkspace;
    }
    if (els.syncStatusPill && els.syncStatusText) {
      els.syncStatusPill.hidden = !inWorkspace;
      els.syncStatusText.textContent = auth.status === "authenticated" ? "Cloud synced" : "Saved locally";
    }

    var displayLabel = "";
    if (auth.status === "authenticated" && auth.user) {
      displayLabel =
        (auth.profile && auth.profile.display_name) ||
        (auth.user.user_metadata && auth.user.user_metadata.display_name) ||
        auth.user.email ||
        "Account";
    }
    if (els.userChip && els.userName && els.userAvatar) {
      els.userChip.hidden = auth.status !== "authenticated";
      els.userName.textContent = displayLabel;
      els.userAvatar.textContent = displayLabel ? displayLabel.charAt(0).toUpperCase() : "U";
    }
    if (els.authOpenBtn) {
      els.authOpenBtn.hidden = auth.status !== "guest";
    }
    if (els.logoutBtn) {
      els.logoutBtn.hidden = auth.status !== "authenticated";
    }

    if (els.sortSelect) els.sortSelect.value = app.state.sortBy;
    if (els.storageWarning) els.storageWarning.hidden = !app.state.storageError;
    if (els.storageWarningText) els.storageWarningText.textContent = app.state.storageErrorText;
    renderTheme(app.state.theme);
  }

  function refresh() {
    renderAuth();
    renderHeader();
    if (app.state.auth.status !== "unauthenticated") {
      var visibleNotes = app.model.getVisibleNotes();
      renderNotes(visibleNotes);
      renderEmptyState(visibleNotes.length === 0);
    }
  }

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.hidden = true;
    }, 2400);
  }

  app.view = {
    els: els,
    renderAuth: renderAuth,
    renderNotes: renderNotes,
    renderEmptyState: renderEmptyState,
    renderForm: renderForm,
    renderTheme: renderTheme,
    showFormError: showFormError,
    showToast: showToast,
    refresh: refresh
  };
})(window.NotesApp = window.NotesApp || {});
