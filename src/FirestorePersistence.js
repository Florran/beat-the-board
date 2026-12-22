import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc, collection, query, where, limit, getDocs, deleteField, arrayUnion, arrayRemove } from "firebase/firestore";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { firebaseConfig } from "./firebaseConfig";
import { makeProfile } from "./utilities";
import { isReadableUser } from "./RemoteDataPersistence";

const COLLECTION = "btbUsers"; // private, only the owner can read it
export const PROFILES = "profiles"; // public, every signed in user can read it

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

const auth = getAuth(app);

export function connectToPersistence(model, watchFunction) {
  // runs on page load and on every login/logout
  function authStateChangedACB(user) {
    model.setReady(false);
    model.setUser(user);
    model.resetUserData();
    model.setAuthError(null);

    if (!user) return;

    Promise.all([
      getDoc(doc(db, COLLECTION, user.uid)),
      getDoc(doc(db, PROFILES, user.uid)),
    ]).then(readModelACB).catch(readErrorACB);
  }

  function readModelACB(snapshots) {
    const userSnapshot = snapshots[0];
    const profileSnapshot = snapshots[1];

    // ignore old reads, e.g. if someone else logged in meanwhile
    if (!model.user || userSnapshot.id !== model.user.uid || model.ready) return;

    // new users have no document, so use defaults
    const data = userSnapshot.data() || {};
    const profile = profileSnapshot.data() || data.profile;
    model.setProfile({ ...makeProfile(model.user), ...profile, uid: model.user.uid });
    model.setBlockedUsers(data.blockedUsers || []);
    model.setCurrentMeetupId(data.currentMeetupId || null);
    model.setHomeStop(data.homeStop || null);
    model.setTripStarts(data.tripStarts || {}, data.defaultStart);
    model.setDelayFloor(data.delayFloor || null);
    model.setReplan(data.replan || null);

    model.setReady(true); // last, so nothing is saved before everything is read

    // save new users right away so their friend code stays the same
    if (!profileSnapshot.data()?.friendCode) saveProfileACB();
  }

  function profileACB() {
    return model.profile;
  }

  function saveProfileACB() {
    if (!model.user || !model.ready || !model.profile) return;

    setDoc(doc(db, PROFILES, model.user.uid), {
      username: model.profile.username,
      usernameLower: model.profile.username.toLowerCase(), // queries are case sensitive
      friendCode: model.profile.friendCode,
    }, { merge: true }).catch(saveErrorACB);
  }

  function readErrorACB(error) {
    // ignore errors from a read that no longer matters, e.g. after logout
    if (!model.user || model.ready) return;
    console.error("Could not read from Firestore:", error);
    model.setAuthError(new Error("Could not load your data. Check your internet connection and reload the page."));
  }

  function saveErrorACB(error) {
    console.error("Could not save to Firestore:", error);
  }

  function checkACB() {
    return [
      model.blockedUsers,
      model.currentMeetupId,
      model.homeStop,
    ];
  }

  // Only what changed is written, so another open tab or device can't be overwritten with old values
  function saveModelACB([blocked, meetupId, homeStop], [oldBlocked, oldMeetupId, oldHomeStop]) {
    if (!model.user || !model.ready) return; // don't overwrite data that isn't read yet

    const fields = {};
    if (blocked !== oldBlocked) fields.blockedUsers = blockedChange(blocked, oldBlocked);
    if (meetupId !== oldMeetupId) fields.currentMeetupId = meetupId;
    if (homeStop !== oldHomeStop) fields.homeStop = homeStop;
    setDoc(doc(db, COLLECTION, model.user.uid), fields, { merge: true }).catch(saveErrorACB);
  }

  // Someone is either blocked or unblocked, so people blocked in another tab stay blocked
  function blockedChange(blocked, oldBlocked) {
    function isNewCB(user) {
      return !oldBlocked.includes(user);
    }
    function isRemovedCB(user) {
      return !blocked.includes(user);
    }
    const added = blocked.filter(isNewCB);
    return added.length > 0 ? arrayUnion(...added) : arrayRemove(...oldBlocked.filter(isRemovedCB));
  }

  let delayToSave = null;

  // A hidden tab doesn't refresh SL, so its old delay must not replace a newer one from another tab
  function tripStartsACB() {
    const delay = model.delayToKeep();
    if (!document.hidden) delayToSave = delay;
    return [model.tripStarts, model.defaultStart, delayToSave, model.replan];
  }

  // Only what changed is written, so another open tab or device can't erase a start it doesn't know about
  function saveTripStartsACB([starts, defaultStart, floor, replan], [previous, oldDefault, oldFloor, oldReplan]) {
    if (!model.user || !model.ready) return;

    function isChangedCB(meetupId) {
      return starts[meetupId] !== previous[meetupId];
    }
    function toChangeCB(meetupId) {
      return [meetupId, starts[meetupId] || deleteField()];
    }
    const changes = Object.keys({ ...previous, ...starts }).filter(isChangedCB).map(toChangeCB);
    const fields = {};
    if (defaultStart !== oldDefault) fields.defaultStart = defaultStart;
    if (floor?.meetupId !== oldFloor?.meetupId || floor?.minutes !== oldFloor?.minutes) fields.delayFloor = floor || deleteField();
    // one for another meetup is ignored when it is read, and it can come from another tab
    if (replan && replan.at !== oldReplan?.at) fields.replan = replan;
    if (changes.length) fields.tripStarts = Object.fromEntries(changes);
    if (Object.keys(fields).length) setDoc(doc(db, COLLECTION, model.user.uid), fields, { merge: true }).catch(saveErrorACB);
  }

  function signInAttemptACB() {
    return model.signInAttempt;
  }

  // The reaction runs during the click, which the browser requires to allow a popup
  function signInACB() {
    signInWithPopup(auth, new GoogleAuthProvider()).catch(signInErrorACB);
  }

  function signInErrorACB(error) {
    // closing the popup is a choice and not an error
    if (error.code === "auth/popup-closed-by-user" || error.code === "auth/cancelled-popup-request") return;
    console.error("Could not sign in:", error);
    const text = error.code === "auth/popup-blocked"
      ? "The browser blocked the sign in window. Allow popups for this page and try again."
      : "Could not sign in. Check your internet connection and try again.";
    model.setAuthError(new Error(text));
  }

  function signingOutACB() {
    return model.signingOut;
  }

  function signOutErrorACB(error) {
    console.error("Could not sign out:", error);
    model.setSignOutError(error);
  }

  function signingOutChangedACB(signingOut) {
    if (signingOut) logout().catch(signOutErrorACB);
  }

  let searchTimer = null;

  function friendSearchTextACB() {
    return model.friendSearchText;
  }

  // waits until the user pauses typing before searching
  function friendSearchChangedACB() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(searchUsersACB, 300);
  }

  function searchTextNow() {
    return model.friendSearchText.trim().replace("@", "");
  }

  function searchUsersACB() {
    const text = searchTextNow();
    if (!model.user || text.length < 2) {
      model.setFoundUsers([]);
      return;
    }

    const profiles = collection(db, PROFILES);
    const lower = text.toLowerCase();
    // "starts with" in Firestore is a range from the text up to the text followed by the highest character
    const byName = query(profiles, where("usernameLower", ">=", lower), where("usernameLower", "<=", lower + ""), limit(5));
    const byCode = query(profiles, where("friendCode", "==", text.toUpperCase()));

    Promise.all([getDocs(byName), getDocs(byCode)]).then(gotUsersACB).catch(searchErrorACB);

    function gotUsersACB(results) {
      if (searchTextNow() !== text) return; // the user kept typing, a newer search is on its way
      if (results[0].metadata.fromCache || results[1].metadata.fromCache) { // offline, so nothing was really searched
        model.setFriendSearchFailed();
        return;
      }

      function toProfileCB(snapshot) {
        return { ...snapshot.data(), uid: snapshot.id };
      }
      function notMeCB(user) {
        return user.uid !== model.user.uid;
      }
      function firstWithUidCB(user, index, users) {
        function sameUidCB(other) {
          return other.uid === user.uid;
        }
        return users.findIndex(sameUidCB) === index;
      }

      const users = [...results[0].docs, ...results[1].docs].map(toProfileCB);
      model.setFoundUsers(users.filter(isReadableUser).filter(notMeCB).filter(firstWithUidCB));
    }

    function searchErrorACB(error) {
      console.error("Could not search users:", error);
      if (searchTextNow() === text) model.setFriendSearchFailed();
    }
  }

  onAuthStateChanged(auth, authStateChangedACB);
  watchFunction(signInAttemptACB, signInACB);
  watchFunction(signingOutACB, signingOutChangedACB);
  watchFunction(checkACB, saveModelACB);
  watchFunction(tripStartsACB, saveTripStartsACB);
  watchFunction(profileACB, saveProfileACB);
  watchFunction(friendSearchTextACB, friendSearchChangedACB);
}

// the shared position has to be removed while the user still is signed in
let logoutCleanup = async function noCleanupACB() {};

export function registerLogoutCleanup(cleanup) {
  logoutCleanup = cleanup;
}

// Offline the cleanup never finishes, so it gets 3 seconds before the user is signed out anyway.
// A position that is left behind is hidden for the others after 10 minutes
export async function logout() {
  function timeoutCB(resolve) {
    setTimeout(resolve, 3000);
  }
  function cleanupErrorACB(error) {
    console.error("Could not remove the shared position:", error);
  }

  await Promise.race([logoutCleanup().catch(cleanupErrorACB), new Promise(timeoutCB)]);
  await signOut(auth);
}
