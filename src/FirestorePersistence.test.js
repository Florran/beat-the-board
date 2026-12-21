import { test, expect, vi } from "vitest";
import { observable, reaction } from "mobx";
import { connectToPersistence, logout, registerLogoutCleanup } from "./FirestorePersistence";
import { model } from "./BtbModel";

const mocks = vi.hoisted(() => ({ signOut: vi.fn(() => Promise.resolve()), signInWithPopup: vi.fn(), getDoc: vi.fn(), setDoc: vi.fn(() => Promise.resolve()) }));

vi.mock("firebase/app", () => ({ initializeApp: vi.fn() }));
vi.mock("firebase/firestore", () => ({
  getFirestore: vi.fn(), doc: (db, ...path) => path.join("/"), getDoc: mocks.getDoc, setDoc: mocks.setDoc, deleteField: () => "deleted",
}));
vi.mock("firebase/auth", () => ({
  getAuth: vi.fn(), onAuthStateChanged: vi.fn((auth, changedACB) => { mocks.authChanged = changedACB; }), GoogleAuthProvider: vi.fn(), signInWithPopup: mocks.signInWithPopup, signOut: mocks.signOut,
}));

test("offline, the user is signed out after 3 seconds", async function offlineLogoutCB() {
  vi.useFakeTimers();
  registerLogoutCleanup(() => new Promise(() => {}));
  const done = logout();
  await vi.advanceTimersByTimeAsync(2900);
  expect(mocks.signOut).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(200);
  await done;
  expect(mocks.signOut).toHaveBeenCalledOnce();
  vi.useRealTimers();
});

test("signing in and out can be tried again after an error", async function retryCB() {
  const state = observable({ ...model });
  connectToPersistence(state, reaction);
  vi.spyOn(console, "error").mockImplementationOnce(() => {});

  mocks.signInWithPopup.mockRejectedValue(new Error("popup closed"));
  state.signIn();
  expect(mocks.signInWithPopup).toHaveBeenCalledOnce(); // at once, a popup later than the click is blocked
  await vi.waitFor(() => expect(state.authError.message).toBe("popup closed"));
  state.signIn();
  expect(state.authError).toBeNull();
  expect(mocks.signInWithPopup).toHaveBeenCalledTimes(2);

  mocks.signOut.mockClear();
  registerLogoutCleanup(() => Promise.resolve());
  mocks.signOut.mockRejectedValueOnce(new Error("offline"));
  state.signOut();
  expect(state.signingOut).toBe(true);
  await vi.waitFor(() => expect(state.signOutError.message).toBe("offline"));
  expect(state.signingOut).toBe(false);
  state.signOut();
  await vi.waitFor(() => expect(mocks.signOut).toHaveBeenCalledTimes(2));
});

test("starting locations are private and another change never writes them", async function tripStartsCB() {
  const work = { id: "work", name: "Work" };
  const saved = { over: work, unread: work };
  mocks.getDoc.mockImplementation(async path => ({
    id: "me", data: () => path === "btbUsers/me" ? { tripStarts: saved } : { username: "Me", friendCode: "ABC" },
  }));
  const state = observable({ ...model });
  connectToPersistence(state, reaction);
  mocks.setDoc.mockClear();
  mocks.authChanged({ uid: "me", displayName: "Me" });
  await vi.waitFor(() => expect(state.ready).toBe(true));
  expect(state.tripStarts).toEqual(saved);

  // a tab that doesn't know about a new start must not erase it
  state.setCurrentMeetupId("m");
  expect(mocks.setDoc).toHaveBeenCalledOnce();
  expect(mocks.setDoc.mock.lastCall[1]).not.toHaveProperty("tripStarts");

  // only the changed ones are written, and those of meetups that are over are removed
  state.setPersistedMeetups([{ id: "over", startTime: 1, finishedAt: 2, answers: {} }], true);
  state.setTripStarts({ ...state.neededTripStarts(), fresh: work });
  expect(mocks.setDoc).toHaveBeenCalledTimes(2);
  expect(mocks.setDoc).toHaveBeenLastCalledWith("btbUsers/me", { tripStarts: { over: "deleted", fresh: work } }, { merge: true });
});
