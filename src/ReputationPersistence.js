import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { db, PROFILES } from "./FirestorePersistence";
import { totalReputation } from "./ReputationModel";

const SAVE_ERROR = "Could not publish your reputation. Friends may see an older value.";

export function connectReputationToPersistence(model, watchFunction) {
  const listeners = new Map();
  let owner = null;
  let lastSaved = null; // so the same reputation is not written again after every meetup update

  function uidCB(user) {
    return user.uid;
  }

  function ownReputationACB() {
    if (!model.user || !model.ready || !model.meetupsLoaded) return "";
    return JSON.stringify([model.user.uid, totalReputation(model.meetups, model.now, model.user.uid)]);
  }

  function saveReputationACB(value) {
    if (!model.user) lastSaved = null;
    if (!value || value === lastSaved) return;
    lastSaved = value;
    const [uid, rep] = JSON.parse(value);

    function saveErrorACB(error) {
      console.error("Could not publish reputation:", error);
      if (lastSaved === value) lastSaved = null; // try again next time
      if (model.user?.uid !== uid) return; // someone else has logged in since
      model.setSyncError("reputation", SAVE_ERROR);
    }
    function savedACB() {
      if (model.user?.uid !== uid) return;
      model.clearSyncError("reputation");
    }

    setDoc(doc(db, PROFILES, uid), { rep }, { merge: true }).then(savedACB).catch(saveErrorACB);
  }

  // friends and people who sent me a request, their reputation is read live
  function watchedUsersACB() {
    if (!model.user || !model.ready) return "";
    const uids = [...new Set([...model.friends, ...model.friendRequests].map(uidCB))].sort();
    return JSON.stringify([model.user.uid, uids]);
  }

  function usersChangedACB(value) {
    const [uid, uids] = value ? JSON.parse(value) : [null, []];
    for (const [other, unsubscribe] of listeners) {
      if (uid !== owner || !uids.includes(other)) {
        unsubscribe();
        listeners.delete(other);
      }
    }
    owner = uid;

    for (const other of uids) {
      if (listeners.has(other)) continue;

      function profileACB(snapshot) {
        if (model.user?.uid !== uid || !listeners.has(other)) return;
        const rep = snapshot.data()?.rep;
        model.setFriendReputation(other, Number.isFinite(rep) ? rep : null);
      }
      function readErrorACB(error) {
        console.error("Could not read friend's reputation:", error);
        if (model.user?.uid === uid && listeners.has(other)) model.setFriendReputation(other, null);
      }
      listeners.set(other, onSnapshot(doc(db, PROFILES, other), profileACB, readErrorACB));
    }
  }

  watchFunction(ownReputationACB, saveReputationACB);
  watchFunction(watchedUsersACB, usersChangedACB);
}
