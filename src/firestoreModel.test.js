import { test, expect, vi } from "vitest";
import { logout, registerLogoutCleanup } from "./firestoreModel";

const mocks = vi.hoisted(() => ({ signOut: vi.fn(() => Promise.resolve()) }));

vi.mock("firebase/app", () => ({ initializeApp: vi.fn() }));
vi.mock("firebase/firestore", () => ({ getFirestore: vi.fn() }));
vi.mock("firebase/auth", () => ({ getAuth: vi.fn(), signOut: mocks.signOut }));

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
