import { test, expect, vi } from "vitest";
import { connectLiveLocationToPersistence } from "./LiveLocationPersistence";

const mocks = vi.hoisted(() => ({ setDoc: vi.fn(), deleteDoc: vi.fn(), cleanup: null }));

vi.mock("firebase/firestore", () => ({
  doc: (db, ...path) => path.join("/"),
  collection: vi.fn(),
  onSnapshot: vi.fn(),
  setDoc: mocks.setDoc,
  deleteDoc: mocks.deleteDoc,
}));

vi.mock("./firestoreModel", () => ({
  db: {},
  registerLogoutCleanup: (cleanup) => { mocks.cleanup = cleanup; },
}));

async function setup() {
  vi.clearAllMocks();
  const model = {
    user: { uid: "me" },
    ready: true,
    currentMeetupId: null,
    myLocation: [59, 18],
    now: Date.now(),
    sharing: "meetup",
    sharingMeetupId() { return this.sharing; },
    myEta() { return null; },
    stopTrip() { this.sharing = null; },
    setMeetupSyncError: vi.fn(),
    setMeetupLive: vi.fn(),
  };
  const watchers = [];
  connectLiveLocationToPersistence(model, (read, changed) => watchers.push(changed));
  watchers[1]();
  await new Promise(resolve => setTimeout(resolve, 0));
  return { model, sync: watchers[1] };
}

test("GPS loss deletes the last shared marker", async () => {
  const { model, sync } = await setup();
  expect(mocks.setDoc).toHaveBeenCalledOnce();
  model.myLocation = null;
  sync();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(mocks.deleteDoc).toHaveBeenCalledWith("meetups/meetup/live/me");
});

test("logout cleanup rejects on failed deletion and retains the marker for retry", async () => {
  await setup();
  mocks.deleteDoc.mockRejectedValueOnce(new Error("offline"));
  await expect(mocks.cleanup()).rejects.toThrow("offline");
  await mocks.cleanup();
  expect(mocks.deleteDoc).toHaveBeenCalledTimes(2);
});
