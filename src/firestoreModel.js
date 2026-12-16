import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { firebaseConfig } from "./firebaseConfig";
import { makeProfile } from "./utilities";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export const auth = getAuth(app);

// one document per user: btbUsers/{uid}
const COLLECTION = "btbUsers";

export function connectToPersistence(model, watchFunction) {
  // runs on page load and on every login/logout
  function authStateChangedACB(user) {
    model.setReady(false);
    model.setUser(user);
    model.resetUserData();
    model.setAuthError(null);

    if (!user) return;

    getDoc(doc(db, COLLECTION, user.uid)).then(readModelACB).catch(readErrorACB);
  }

  function readModelACB(snapshot) {
    // ignore old reads, e.g. if someone else logged in meanwhile
    if (!model.user || snapshot.id !== model.user.uid || model.ready) return;

    // new users have no document, so use defaults
    const data = snapshot.data() || {};
    model.setProfile(data.profile || makeProfile(model.user));
    model.setMeetups(data.meetups || []);
    model.setFriends(data.friends || []);
    model.setFriendRequests(data.friendRequests || []);
    model.setSentRequests(data.sentRequests || []);
    model.setBlockedUsers(data.blockedUsers || []);
    model.setCurrentMeetupId(data.currentMeetupId || null);
    model.setHomeStop(data.homeStop || null);

    model.setReady(true); // last, so nothing is saved before everything is read

    // save new users right away so their friend code stays the same
    if (!snapshot.exists() || !data.profile) saveModelACB();
  }

  function readErrorACB(error) {
    // ignore errors from a read that no longer matters, e.g. after logout
    if (!model.user || model.ready) return;
    model.setAuthError(error);
  }

  function saveErrorACB(error) {
    console.error("Could not save to Firestore:", error);
  }

  function checkACB() {
    return [
      model.profile,
      model.meetups,
      model.friends,
      model.friendRequests,
      model.sentRequests,
      model.blockedUsers,
      model.currentMeetupId,
      model.homeStop,
    ];
  }

  function saveModelACB() {
    if (!model.user || !model.ready) return; // don't overwrite data that isn't read yet

    setDoc(
      doc(db, COLLECTION, model.user.uid),
      {
        profile: model.profile,
        meetups: model.meetups,
        friends: model.friends,
        friendRequests: model.friendRequests,
        sentRequests: model.sentRequests,
        blockedUsers: model.blockedUsers,
        currentMeetupId: model.currentMeetupId,
        homeStop: model.homeStop,
      },
      { merge: true }
    ).catch(saveErrorACB);
  }

  onAuthStateChanged(auth, authStateChangedACB);
  watchFunction(checkACB, saveModelACB);
}
