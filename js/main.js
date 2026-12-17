(function (app) {
  "use strict";

  var prefs = app.storage.loadPrefs();
  app.state.sortBy = prefs.sortBy;
  app.state.theme = prefs.theme;

  app.controller.initController();
  app.view.renderForm(null);
  app.view.refresh();

  if (app.supabase && typeof app.supabase.restoreSession === "function") {
    app.supabase
      .restoreSession()
      .then(function (session) {
        if (session && session.user) {
          return app.controller.loadCloudWorkspace(session);
        }
        if (app.storage.loadMode() === "guest") {
          app.controller.enterGuestWorkspace();
        }
      })
      .catch(function () {
        if (app.storage.loadMode() === "guest") {
          app.controller.enterGuestWorkspace();
        }
      });
  } else if (app.storage.loadMode() === "guest") {
    app.controller.enterGuestWorkspace();
  }
})(window.NotesApp = window.NotesApp || {});
