import { test, expect, vi } from "vitest";
import { observable, reaction } from "mobx";
import { connectToPersistence, logout, registerLogoutCleanup } from "./FirestorePersistence";
import { model } from "./BtbModel";

const mocks = vi.hoisted(() => ({ signOut: vi.fn(() => Promise.resolve()), signInWithPopup: vi.fn() }));

vi.mock("firebase/app", () => ({ initializeApp: vi.fn() }));
vi.mock("firebase/firestore", () => ({ getFirestore: vi.fn() }));
vi.mock("firebase/auth", () => ({
  getAuth: vi.fn(), onAuthStateChanged: vi.fn(), GoogleAuthProvider: vi.fn(), signInWithPopup: mocks.signInWithPopup, signOut: mocks.signOut,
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
