// The trip I chose is kept in this browser, so a reload continues it instead of choosing another one.
// It can start at my position, so it never leaves the device and is removed when I sign out
export function connectTripToPersistence(model, watchFunction) {
  let key = null;
  let stopSaving = null;

  function userACB() {
    return model.ready && model.user ? model.user.uid : null;
  }

  function tripACB() {
    return JSON.stringify(model.tripToKeep());
  }

  function saveACB(value) {
    try {
      if (value === "null") localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (error) {
      console.error("Could not save the trip:", error);
    }
  }

  function isLegCB(leg) {
    return !!leg?.from && !!leg.to;
  }

  function readTrip() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      const { legs } = saved.trips[saved.index];
      return saved.start && legs.length > 0 && legs.every(isLegCB) ? saved : null;
    } catch {
      return null;
    }
  }

  function userChangedACB(uid) {
    if (stopSaving) stopSaving();
    stopSaving = null;
    if (key && !uid) saveACB("null");
    key = uid && "btb.trip." + uid;
    if (!uid) return;
    model.setSavedTrip(readTrip());
    stopSaving = watchFunction(tripACB, saveACB);
  }

  watchFunction(userACB, userChangedACB);
}
