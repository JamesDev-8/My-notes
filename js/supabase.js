(function (app) {
  "use strict";

  var SUPABASE_URL = "https://lduepuybqwokiwdmithl.supabase.co";
  var SUPABASE_KEY = "sb_publishable_pcURZyuB3Uqh2TzBCYgNwg_DchkC8C5";
  var SESSION_KEY = "notes-app-auth-session";

  function readStoredSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && parsed.access_token ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  function writeStoredSession(session) {
    try {
      if (!session) {
        localStorage.removeItem(SESSION_KEY);
      } else {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      }
    } catch (err) {
      console.error("Could not persist auth session:", err);
    }
  }

  function normalizeSession(payload) {
    if (!payload || !payload.access_token) return null;
    var expiresAt = payload.expires_at
      ? Number(payload.expires_at)
      : Math.floor(Date.now() / 1000) + Number(payload.expires_in || 3600);
    return {
      access_token: payload.access_token,
      refresh_token: payload.refresh_token || "",
      expires_at: expiresAt,
      user: payload.user || null
    };
  }

  function extractErrorMessage(body, fallback) {
    if (!body) return fallback;
    if (typeof body === "string") return body;
    return (
      body.msg ||
      body.error_description ||
      body.message ||
      body.error ||
      fallback
    );
  }

  function requestJson(path, options) {
    var opts = options || {};
    var headers = Object.assign(
      {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json"
      },
      opts.headers || {}
    );

    return fetch(SUPABASE_URL + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        if (text) {
          try {
            data = JSON.parse(text);
          } catch (e) {
            data = text;
          }
        }
        if (!res.ok) {
          var err = new Error(extractErrorMessage(data, "Request failed (" + res.status + ")"));
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }

  function refreshSession(current) {
    if (!current || !current.refresh_token) {
      writeStoredSession(null);
      return Promise.resolve(null);
    }
    return requestJson("/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      body: { refresh_token: current.refresh_token }
    })
      .then(function (data) {
        var next = normalizeSession(data);
        writeStoredSession(next);
        return next;
      })
      .catch(function () {
        writeStoredSession(null);
        return null;
      });
  }

  function getValidSession() {
    var session = readStoredSession();
    if (!session) return Promise.resolve(null);
    var nowSec = Math.floor(Date.now() / 1000);
    if (session.expires_at && session.expires_at - 60 <= nowSec) {
      return refreshSession(session);
    }
    return Promise.resolve(session);
  }

  function parseHashSession() {
    if (typeof window === "undefined" || !window.location || !window.location.hash) {
      return null;
    }
    var hash = window.location.hash.replace(/^#/, "");
    if (!hash || hash.indexOf("access_token=") === -1) return null;
    var params = new URLSearchParams(hash);
    var accessToken = params.get("access_token");
    if (!accessToken) return null;
    var session = normalizeSession({
      access_token: accessToken,
      refresh_token: params.get("refresh_token") || "",
      expires_in: Number(params.get("expires_in") || 3600)
    });
    if (window.history && typeof window.history.replaceState === "function") {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    return session;
  }

  function fetchUser(accessToken) {
    return requestJson("/auth/v1/user", {
      headers: { Authorization: "Bearer " + accessToken }
    });
  }

  function restoreSession() {
    var hashSession = parseHashSession();
    if (hashSession) {
      return fetchUser(hashSession.access_token)
        .then(function (user) {
          hashSession.user = user;
          writeStoredSession(hashSession);
          return hashSession;
        })
        .catch(function () {
          writeStoredSession(null);
          return null;
        });
    }

    return getValidSession().then(function (session) {
      if (!session) return null;
      if (session.user && session.user.id) return session;
      return fetchUser(session.access_token)
        .then(function (user) {
          session.user = user;
          writeStoredSession(session);
          return session;
        })
        .catch(function () {
          writeStoredSession(null);
          return null;
        });
    });
  }

  function signIn(email, password) {
    return requestJson("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: email, password: password }
    }).then(function (data) {
      var session = normalizeSession(data);
      writeStoredSession(session);
      return { session: session, user: session ? session.user : null };
    });
  }

  function signUp(email, password, displayName) {
    return requestJson("/auth/v1/signup", {
      method: "POST",
      body: {
        email: email,
        password: password,
        data: { display_name: displayName || "" }
      }
    }).then(function (data) {
      var session = normalizeSession(data);
      if (session) {
        writeStoredSession(session);
      }
      return {
        session: session,
        user: (session && session.user) || data.user || (data.id ? data : null),
        needsConfirmation: !session
      };
    });
  }

  function signOut() {
    var session = readStoredSession();
    writeStoredSession(null);
    if (!session || !session.access_token) {
      return Promise.resolve();
    }
    return requestJson("/auth/v1/logout", {
      method: "POST",
      headers: { Authorization: "Bearer " + session.access_token }
    }).catch(function () {
      return null;
    });
  }

  function authedRequest(path, options) {
    return getValidSession().then(function (session) {
      if (!session) {
        var unauthErr = new Error("Your session expired. Please sign in again.");
        unauthErr.status = 401;
        throw unauthErr;
      }
      var opts = Object.assign({}, options);
      opts.headers = Object.assign({}, opts.headers, {
        Authorization: "Bearer " + session.access_token
      });

      return requestJson(path, opts).catch(function (err) {
        if (err && err.status === 401) {
          return refreshSession(session).then(function (refreshed) {
            if (!refreshed) throw err;
            opts.headers.Authorization = "Bearer " + refreshed.access_token;
            return requestJson(path, opts);
          });
        }
        throw err;
      });
    });
  }

  function mapDbNoteToApp(row) {
    return {
      id: row.id,
      title: row.title || "",
      content: row.content || "",
      pinned: Boolean(row.pinned),
      order: typeof row.sort_order === "number" ? row.sort_order : 0,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function fetchNotes() {
    return authedRequest("/rest/v1/notes?select=*&order=pinned.desc,created_at.desc").then(
      function (rows) {
        return Array.isArray(rows) ? rows.map(mapDbNoteToApp) : [];
      }
    );
  }

  function insertNote(note) {
    return authedRequest("/rest/v1/notes", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: {
        id: note.id,
        title: note.title,
        content: note.content,
        pinned: Boolean(note.pinned),
        sort_order: typeof note.order === "number" ? note.order : 0
      }
    }).then(function (rows) {
      return Array.isArray(rows) && rows[0] ? mapDbNoteToApp(rows[0]) : note;
    });
  }

  function updateNote(id, fields) {
    var payload = {};
    if (fields.title !== undefined) payload.title = fields.title;
    if (fields.content !== undefined) payload.content = fields.content;
    if (fields.pinned !== undefined) payload.pinned = Boolean(fields.pinned);
    if (fields.order !== undefined) payload.sort_order = fields.order;

    return authedRequest("/rest/v1/notes?id=eq." + encodeURIComponent(id), {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: payload
    }).then(function (rows) {
      return Array.isArray(rows) && rows[0] ? mapDbNoteToApp(rows[0]) : null;
    });
  }

  function deleteNote(id) {
    return authedRequest("/rest/v1/notes?id=eq." + encodeURIComponent(id), {
      method: "DELETE"
    });
  }

  function updateNoteOrders(orderPairs) {
    return Promise.all(
      orderPairs.map(function (pair) {
        return authedRequest("/rest/v1/notes?id=eq." + encodeURIComponent(pair.id), {
          method: "PATCH",
          body: { sort_order: pair.order }
        });
      })
    );
  }

  function fetchProfile(userId) {
    return authedRequest(
      "/rest/v1/users?id=eq." + encodeURIComponent(userId) + "&select=id,email,display_name"
    ).then(function (rows) {
      return Array.isArray(rows) && rows[0] ? rows[0] : null;
    });
  }

  function fetchPreferences(userId) {
    return authedRequest(
      "/rest/v1/user_preferences?user_id=eq." + encodeURIComponent(userId) + "&select=sort_by,theme"
    ).then(function (rows) {
      if (!Array.isArray(rows) || !rows[0]) return null;
      return {
        sortBy: rows[0].sort_by || "newest",
        theme: rows[0].theme || "light"
      };
    });
  }

  function upsertPreferences(userId, prefs) {
    return authedRequest("/rest/v1/user_preferences?on_conflict=user_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: {
        user_id: userId,
        sort_by: prefs.sortBy,
        theme: prefs.theme
      }
    });
  }

  app.supabase = {
    SESSION_KEY: SESSION_KEY,
    restoreSession: restoreSession,
    signIn: signIn,
    signUp: signUp,
    signOut: signOut,
    fetchProfile: fetchProfile,
    fetchPreferences: fetchPreferences,
    upsertPreferences: upsertPreferences,
    fetchNotes: fetchNotes,
    insertNote: insertNote,
    updateNote: updateNote,
    deleteNote: deleteNote,
    updateNoteOrders: updateNoteOrders
  };
})(window.NotesApp = window.NotesApp || {});
