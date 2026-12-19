import { test, expect, vi, beforeEach } from "vitest";
import { observable, reaction } from "mobx";
import { connectMeetupsToPersistence } from "./MeetupsPersistence";
import { model } from "./BtbModel";

const mocks = vi.hoisted(() => ({ updateDoc: vi.fn(), onSnapshot: vi.fn() }));

vi.mock("./firestoreModel", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  doc: vi.fn(), getDoc: vi.fn(), setDoc: vi.fn(), updateDoc: mocks.updateDoc, arrayUnion: vi.fn(),
  collection: vi.fn(), query: vi.fn(), where: vi.fn(), onSnapshot: mocks.onSnapshot,
}));

const meetup = {
  id: "m", title: "Fika", place: "KTH", startTime: Date.now(), liveEnabled: true, host: "other", members: ["me"], names: {},
  answers: { me: "join" }, delays: {}, progress: {}, reports: [],
};

beforeEach(function resetCB() {
  vi.resetAllMocks();
  mocks.onSnapshot.mockReturnValue(() => {});
  mocks.updateDoc.mockResolvedValue();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup() {
  const state = observable({ ...model });
  connectMeetupsToPersistence(state, reaction);
  state.setUser({ uid: "me" });
  state.setReady(true);

  // what Firestore sends, also after it has rejected a write
  function remoteACB(changes) {
    const gotMeetupsACB = mocks.onSnapshot.mock.calls[0][2];
    gotMeetupsACB({ docs: [{ id: "m", data: () => ({ ...meetup, ...changes }), metadata: {} }], metadata: {} });
  }
  async function saveACB(changes) {
    remoteACB();
    state.updateMeetup("m", changes);
    await new Promise(resolve => setTimeout(resolve));
  }
  return { state, remote: remoteACB, save: saveACB };
}

test("the chat is open once the server has let me in, and after leaving not until the new answer is saved", function chatOpenCB() {
  const { state } = setup();
  const [, options, gotMeetupsACB] = mocks.onSnapshot.mock.calls[0];
  function isOpenAfter(answer, hasPendingWrites) {
    gotMeetupsACB({ docs: [{ id: "m", data: () => ({ ...meetup, answers: { me: answer } }), metadata: { hasPendingWrites } }], metadata: {} });
    return state.isChatOpen("m");
  }
  expect(options).toEqual({ includeMetadataChanges: true });
  expect(isOpenAfter("join", true)).toBe(false);
  expect(isOpenAfter("join", false)).toBe(true);
  expect(isOpenAfter("maybe", true)).toBe(true);
  expect(isOpenAfter("cant", true)).toBe(false);
  expect(isOpenAfter("join", true)).toBe(false);
  expect(isOpenAfter("join", false)).toBe(true);
});

test("a failed check-in is shown until a check-in is saved", async function failedCheckInCB() {
  const { state, save } = setup();
  mocks.updateDoc.mockRejectedValueOnce(new Error("denied"));
  await save({ progress: { me: { arrivedAt: 1 } } });
  expect(state.syncErrors.meetups).toContain("Could not save");

  await save({ delays: { me: 3 } });
  await save({ progress: { me: { eta: 5, arrivedAt: null } } });
  expect(state.syncErrors.meetups).toContain("Could not save");
  await save({ progress: { me: { arrivedAt: 2 } } });
  expect(state.syncErrors.meetups).toBeNull();
});

test("the error stays until everything that failed is saved", async function severalErrorsCB() {
  const { state, save } = setup();
  mocks.updateDoc.mockRejectedValueOnce(new Error("denied")).mockRejectedValueOnce(new Error("denied"));
  await save({ answers: { me: "maybe" } });
  await save({ delays: { me: 3 } });
  await save({ delays: { me: 4 } });
  expect(state.syncErrors.meetups).toContain("Could not save");
  await save({ answers: { me: "cant" } });
  expect(state.syncErrors.meetups).toBeNull();
});

test("a save that fails after logout is not shown to the next user", async function nextUserCB() {
  const { state, remote } = setup();
  let reject = null;
  mocks.updateDoc.mockReturnValueOnce(new Promise((_, rejectCB) => { reject = rejectCB; }));
  remote();
  state.updateMeetup("m", { progress: { me: { arrivedAt: 1 } } });
  state.setReady(false);
  state.setUser({ uid: "next" });
  state.resetUserData();
  state.setReady(true);
  reject(new Error("denied"));
  await new Promise(resolve => setTimeout(resolve));
  expect(state.syncErrors.meetups).toBeNull();
});

test("a check-in also clears an earlier ETA that could not be saved", async function checkInAfterEtaCB() {
  const { state, save } = setup();
  mocks.updateDoc.mockRejectedValueOnce(new Error("denied"));
  await save({ progress: { me: { eta: 5, arrivedAt: null } }, delays: { me: 3 } });
  expect(state.syncErrors.meetups).toContain("Could not save");
  await save({ progress: { me: { arrivedAt: 1 } } });
  expect(state.syncErrors.meetups).toBeNull();
});

test("a failed ETA no longer matters when the host has finished", async function finishedCB() {
  const { state, remote, save } = setup();
  mocks.updateDoc.mockRejectedValueOnce(new Error("denied"));
  await save({ progress: { me: { eta: 5, arrivedAt: null } } });
  expect(state.syncErrors.meetups).toContain("Could not save");
  remote({ finishedAt: Date.now() });
  expect(state.syncErrors.meetups).toBeNull();
});
