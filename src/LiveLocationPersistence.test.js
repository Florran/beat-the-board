import { test, expect, vi } from "vitest";
import { connectLiveLocationToPersistence } from "./LiveLocationPersistence";

const mocks = vi.hoisted(() => ({ setDoc: vi.fn(), deleteDoc: vi.fn(), onSnapshot: vi.fn(), cleanup: null }));

vi.mock("firebase/firestore", () => ({
  doc: (db, ...path) => path.join("/"),
  collection: vi.fn(),
  onSnapshot: mocks.onSnapshot,
  setDoc: mocks.setDoc,
  deleteDoc: mocks.deleteDoc,
}));

vi.mock("./FirestorePersistence", () => ({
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
    setSyncError: vi.fn(),
    clearSyncError: vi.fn(),
    setMeetupLive: vi.fn(),
  };
  const watchers = [];
  const readers = [];
  connectLiveLocationToPersistence(model, (read, changed) => {
    readers.push(read);
    watchers.push(changed);
  });
  const syncACB = watchers.at(-1);
  syncACB();
  await new Promise(resolve => setTimeout(resolve, 0));
  return { model, sync: syncACB, changeUser: watchers[0], openMeetup: readers[1], openMeetupChanged: watchers[1] };
}

test("GPS loss deletes the last shared marker", async function gpsLossCB() {
  const { model, sync } = await setup();
  expect(mocks.setDoc).toHaveBeenCalledOnce();
  model.myLocation = null;
  sync();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(mocks.deleteDoc).toHaveBeenCalledWith("meetups/meetup/live/me");
});

test("logout cleanup rejects on failed deletion and retains the marker for retry", async function logoutCleanupCB() {
  await setup();
  mocks.deleteDoc.mockRejectedValueOnce(new Error("offline"));
  await expect(mocks.cleanup()).rejects.toThrow("offline");
  await mocks.cleanup();
  expect(mocks.deleteDoc).toHaveBeenCalledTimes(2);
});

test("a write that never finishes offline does not block the next user", async function offlineWriteCB() {
  const { model, sync, changeUser } = await setup();
  mocks.setDoc.mockReturnValueOnce(new Promise(() => {}));
  model.myLocation = [60, 18];
  sync();
  await new Promise(resolve => setTimeout(resolve, 0));

  model.user = { uid: "next" };
  changeUser();
  sync();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(mocks.setDoc).toHaveBeenLastCalledWith("meetups/meetup/live/next", expect.anything());
  expect(mocks.deleteDoc).not.toHaveBeenCalled();
});

test("a write that fails after logout is not shown to the next user", async function lateErrorCB() {
  const { model, sync, changeUser } = await setup();
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  let reject = null;
  mocks.setDoc.mockReturnValueOnce(new Promise((_, rejectCB) => { reject = rejectCB; }));
  model.myLocation = [60, 18];
  sync();
  await new Promise(resolve => setTimeout(resolve, 0));

  model.user = { uid: "next" };
  changeUser();
  reject(new Error("denied"));
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(model.setSyncError).not.toHaveBeenCalled();
});

test("the next user's position is not written to the old user's meetup", async function switchWhileDeletingCB() {
  const { model, sync, changeUser } = await setup();
  let resolve = null;
  mocks.deleteDoc.mockReturnValueOnce(new Promise(resolveCB => { resolve = resolveCB; }));
  model.sharing = "second";
  sync();
  await new Promise(resolveCB => setTimeout(resolveCB, 0));

  model.user = { uid: "next" };
  changeUser();
  resolve();
  await new Promise(resolveCB => setTimeout(resolveCB, 0));
  expect(mocks.setDoc).toHaveBeenCalledOnce(); // only the first position of the old user
});

test("positions are only read by someone who is going to a meetup that isn't over", async function goingCB() {
  const { model, openMeetup } = await setup();
  const meetup = { id: "m", startTime: Date.now() + 60000, answers: { me: "join" } };
  model.currentMeetupId = "m";
  model.findMeetup = () => meetup;
  expect(openMeetup()).toBe("m");
  meetup.answers.me = "cant";
  expect(openMeetup()).toBeNull();
  meetup.answers.me = "join";
  meetup.cancelledAt = 5;
  expect(openMeetup()).toBeNull();
});

test("a refused listener tries again and shows an error from the second time", async function retryCB() {
  const { model, openMeetupChanged } = await setup();
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  openMeetupChanged("m");
  mocks.onSnapshot.mock.calls[0][2](new Error("denied"));
  expect(model.setSyncError).not.toHaveBeenCalled();

  vi.advanceTimersByTime(5000);
  expect(mocks.onSnapshot).toHaveBeenCalledTimes(2);
  mocks.onSnapshot.mock.calls[1][2](new Error("denied"));
  expect(model.setSyncError).toHaveBeenCalledOnce();

  openMeetupChanged(null);
  vi.advanceTimersByTime(60000);
  expect(mocks.onSnapshot).toHaveBeenCalledTimes(2);
  vi.useRealTimers();
});
