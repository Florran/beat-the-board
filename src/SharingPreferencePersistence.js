// One preference per account in this browser. Never store coordinates here.
export function connectSharingPreference(model, watchFunction) {
  let key = null;
  let stopSaving = null;
  const warning = "Could not save your location choice. Check other tabs and your settings before returning.";
  const channel = window.BroadcastChannel ? new window.BroadcastChannel("btb.location") : null;

  function userACB() {
    return model.ready && model.user ? model.user.uid : null;
  }

  function preferenceACB() {
    return JSON.stringify({ enabled: model.autoShareLocation, stopped: model.stoppedLocationIds });
  }

  function rememberFailure() {
    model.setSyncError("sharingPreference", warning);
    try {
      sessionStorage.setItem(key, JSON.stringify({ failed: true, stopped: model.stoppedLocationIds }));
    } catch {
      // Both stores may be blocked.
    }
  }

  // Each meetup has its own key. Two tabs stopping different meetups cannot
  // overwrite one another, even before either storage event arrives.
  function stopPrefix() {
    return "btb.stop." + JSON.stringify(key) + ".";
  }

  function saveACB(value, previous) {
    if (!key || !userACB()) return;
    const before = JSON.parse(previous);
    const after = JSON.parse(value);
    try {
      if (before.enabled !== after.enabled) localStorage.setItem(key, JSON.stringify({ enabled: after.enabled }));
      for (const id of after.stopped) {
        if (!before.stopped.includes(id)) localStorage.setItem(stopPrefix() + id, "1");
      }
      for (const id of before.stopped) {
        if (!after.stopped.includes(id)) localStorage.setItem(stopPrefix() + id, "0");
      }
      sessionStorage.setItem(key, value);
      model.clearSyncError("sharingPreference");
    } catch {
      rememberFailure();
      channel?.postMessage({ key, stopped: [...model.stoppedLocationIds] });
    }
  }

  function applyPreference(enabled, stopped, stopAll = false) {
    if (stopSaving) stopSaving();
    model.setAutoShareLocation(enabled, stopped, stopAll);
    // the model can stop more meetups than another tab did
    for (const id of model.stoppedLocationIds) {
      if (!stopped.includes(id)) localStorage.setItem(stopPrefix() + id, "1");
    }
    stopSaving = watchFunction(preferenceACB, saveACB);
  }

  function loadACB() {
    if (stopSaving) stopSaving();
    if (!key) return;
    try {
      const backup = sessionStorage.getItem(key);
      if (backup === "off") throw new Error("Unstored location choice");
      const fallback = JSON.parse(backup);
      if (fallback?.failed && Array.isArray(fallback.stopped)) {
        applyPreference(false, fallback.stopped, true);
        model.setSyncError("sharingPreference", warning);
        return;
      }
      const saved = localStorage.getItem(key);
      const value = saved === null ? fallback : JSON.parse(saved);
      // Older versions saved stopped IDs alongside the switch.
      const enabled = value === null || Array.isArray(value) || value?.enabled === true;
      const legacy = Array.isArray(value) ? value : value?.stopped ?? [];
      if (!Array.isArray(legacy) || !legacy.every(id => typeof id === "string")) {
        throw new Error("Invalid location choice");
      }
      const stopped = new Set(legacy);
      const prefix = stopPrefix();
      // Keep old Stop choices when the account switch is later saved on its own.
      if (saved !== null) {
        for (const id of legacy) {
          if (localStorage.getItem(prefix + id) === null) localStorage.setItem(prefix + id, "1");
        }
      }
      for (let i = 0; i < localStorage.length; i++) {
        const name = localStorage.key(i);
        if (!name?.startsWith(prefix)) continue;
        const id = name.slice(prefix.length);
        if (localStorage.getItem(name) === "0") stopped.delete(id);
        else stopped.add(id);
      }
      applyPreference(enabled, [...stopped]);
      sessionStorage.setItem(key, preferenceACB());
      model.clearSyncError("sharingPreference");
    } catch {
      applyPreference(false, model.stoppedLocationIds, true);
      model.setSyncError("sharingPreference", warning);
    }
  }

  function userChangedACB(uid) {
    key = uid ? "btb.autoShare." + uid : null;
    loadACB();
  }

  function storageChangedACB(event) {
    if (!key || event.storageArea === sessionStorage) return;
    if (event.key !== key && event.key !== null && !event.key.startsWith(stopPrefix())) return;
    if (event.newValue === null) {
      // Clearing storage while signed in must never restart sharing.
      applyPreference(false, model.stoppedLocationIds, true);
      saveACB(preferenceACB(), JSON.stringify({ enabled: true, stopped: [] }));
    } else loadACB();
  }

  function failedSaveACB(event) {
    if (!key || event.data?.key !== key || !Array.isArray(event.data.stopped)) return;
    applyPreference(false, [...new Set([...model.stoppedLocationIds, ...event.data.stopped])], true);
    rememberFailure();
  }

  watchFunction(userACB, userChangedACB);
  window.addEventListener("storage", storageChangedACB);
  channel?.addEventListener("message", failedSaveACB);
}
