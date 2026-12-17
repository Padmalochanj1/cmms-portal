// Keeps the user signed in when the portal is opened as an installed app (PWA), on desktop or phone.
// In a normal browser tab nothing changes: the sign-in ends when the tab is closed.
// Must be the first script on every page (it restores the session before any other script reads it).
(() => {
  const standalone = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: window-controls-overlay)").matches || navigator.standalone === true;
  if (!standalone) return;
  const K = "pmpxKeep", ss = sessionStorage, ls = localStorage;
  const alive = t => { try { const o = JSON.parse(atob(String(t).split(".")[0].replace(/-/g, "+").replace(/_/g, "/"))); return o.exp > Date.now() + 6e4; } catch (_) { return false; } };
  const save = () => {
    try {
      if (ss.cmmsToken && ss.cmmsRole !== "superadmin" && alive(ss.cmmsToken)) {
        const o = {}; for (let i = 0; i < ss.length; i++) { const k = ss.key(i); if (/^cmms/.test(k)) o[k] = ss.getItem(k); }
        ls.setItem(K, JSON.stringify(o));
      } else ls.removeItem(K);
    } catch (_) {}
  };
  try {
    if (!ss.cmmsToken) {
      const o = JSON.parse(ls.getItem(K) || "null");
      if (o && alive(o.cmmsToken) && o.cmmsRole !== "superadmin") { for (const k in o) if (/^cmms/.test(k)) ss.setItem(k, o[k]); }
      else ls.removeItem(K);
    }
  } catch (_) {}
  const clr = Storage.prototype.clear;           // Sign out and "Session expired" call sessionStorage.clear(): forget the saved sign-in at once
  Storage.prototype.clear = function () { clr.call(this); if (this === ss) try { ls.removeItem(K); } catch (_) {} };
  addEventListener("pagehide", save); addEventListener("visibilitychange", save); addEventListener("pageshow", save);
  setInterval(save, 2000); save();
})();
