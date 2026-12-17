(function (app) {
  "use strict";

  function generateId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return String(Date.now()) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function formatDate(isoString) {
    var date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
      return "";
    }
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function formatDateTime(isoString) {
    var date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
      return "";
    }
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function sortNotes(notes, sortBy) {
    var copy = notes.slice();
    copy.sort(function (a, b) {
      if (sortBy === "custom") {
        var orderA = typeof a.order === "number" ? a.order : 0;
        var orderB = typeof b.order === "number" ? b.order : 0;
        return orderA - orderB;
      }
      if (sortBy === "oldest") {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sortBy === "title") {
        var titleA = (a.title || "Untitled").toLowerCase();
        var titleB = (b.title || "Untitled").toLowerCase();
        return titleA.localeCompare(titleB);
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return copy;
  }

  function debounce(fn, ms) {
    var timerId = null;
    return function () {
      var args = arguments;
      var ctx = this;
      clearTimeout(timerId);
      timerId = setTimeout(function () {
        fn.apply(ctx, args);
      }, ms);
    };
  }

  app.utils = {
    generateId: generateId,
    formatDate: formatDate,
    formatDateTime: formatDateTime,
    sortNotes: sortNotes,
    debounce: debounce
  };
})(window.NotesApp = window.NotesApp || {});
