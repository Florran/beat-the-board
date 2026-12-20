import { test, expect, vi, beforeEach } from "vitest";
import { observable, reaction } from "mobx";
import { connectMeetupFeedToPersistence } from "./MeetupFeedPersistence";
import { model } from "./BtbModel";

const mocks = vi.hoisted(() => ({ onSnapshot: vi.fn(), setDoc: vi.fn(), unsubscribe: vi.fn() }));

vi.mock("./FirestorePersistence", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  collection: function collectionCB(db, ...path) { return path.join("/"); },
  doc: function docCB(feed) { return feed + "/new"; },
  query: function queryCB(feed) { return feed; },
  orderBy: vi.fn(),
  limitToLast: vi.fn(),
  serverTimestamp: function serverTimestampCB() { return "SERVER_TIME"; },
  onSnapshot: mocks.onSnapshot,
  setDoc: mocks.setDoc,
}));

const meetup = { id: "m", startTime: Date.now() + 60 * 60 * 1000, members: ["me", "anna"], answers: { me: "join" }, names: {} };

beforeEach(function resetCB() {
  vi.resetAllMocks();
  mocks.onSnapshot.mockReturnValue(mocks.unsubscribe);
  mocks.setDoc.mockResolvedValue();
  vi.spyOn(console, "error").mockImplementation(function quietCB() {});
});

function setup() {
  const state = observable({ ...model });
  connectMeetupFeedToPersistence(state, reaction);
  state.setUser({ uid: "me" });
  state.setProfile({ uid: "me", username: "Fredrik" });
  state.setOpenChatIds(["m", "other"]);
  state.setPersistedMeetups([meetup], true);
  state.setReady(true);
  return state;
}

function snapshot(docs, fromCache) {
  function toDocCB(post) {
    return {
      id: post.id,
      data: function dataCB() { return { from: post.from, text: post.text, createdAt: { toMillis: function millisCB() { return 5; } } }; },
      metadata: { hasPendingWrites: post.pending === true },
    };
  }
  return { docs: docs.map(toDocCB), metadata: { fromCache } };
}

test("no listener without an open meetup, and one for the meetup that is opened", function listenerCB() {
  const state = setup();
  expect(mocks.onSnapshot).not.toHaveBeenCalled();
  state.setCurrentMeetupId("m");
  expect(mocks.onSnapshot).toHaveBeenCalledTimes(1);
  expect(mocks.onSnapshot.mock.calls[0][0]).toBe("meetups/m/feed");
});

test("posts are read with their pending state, broken ones are skipped", function readCB() {
  const state = setup();
  state.setCurrentMeetupId("m");
  const gotFeedACB = mocks.onSnapshot.mock.calls[0][2];
  gotFeedACB(snapshot([{ id: "a", from: "anna", text: "hej" }, { id: "b", from: "me", text: "på väg", pending: true }, { id: "c", from: 7, text: "x" }], false));
  expect(state.meetupFeed).toEqual([
    { id: "a", from: "anna", text: "hej", createdAt: 5, pending: false },
    { id: "b", from: "me", text: "på väg", createdAt: 5, pending: true },
  ]);
  expect(state.meetupFeedLoaded).toBe(true);
});

test("an empty answer from the cache is not shown as an empty chat", function cacheCB() {
  const state = setup();
  state.setCurrentMeetupId("m");
  mocks.onSnapshot.mock.calls[0][2](snapshot([], true));
  expect(state.meetupFeedLoaded).toBe(false);
});

test("changing meetup or logging out stops the old listener and empties the chat", function stopCB() {
  const state = setup();
  state.setCurrentMeetupId("m");
  mocks.onSnapshot.mock.calls[0][2](snapshot([{ id: "a", from: "anna", text: "hej" }], false));
  state.setCurrentMeetupId(null);
  expect(mocks.unsubscribe).toHaveBeenCalledTimes(1);
  expect(state.meetupFeed).toEqual([]);
});

test("a broken listener shows an error, which is cleared for the next meetup", function listenErrorCB() {
  const state = setup();
  state.setCurrentMeetupId("m");
  mocks.onSnapshot.mock.calls[0][3](new Error("denied"));
  expect(state.syncErrors.feedListener).toContain("disconnected");
  state.setCurrentMeetupId("other");
  expect(state.syncErrors.feedListener).toBe(null);
});

test("a message is posted in my name with the server's time", function postCB() {
  const state = setup();
  state.setCurrentMeetupId("m");
  state.sendFeedPost("On my way");
  expect(mocks.setDoc).toHaveBeenCalledWith("meetups/m/feed/new", { from: "me", text: "On my way", createdAt: "SERVER_TIME" });
});

test("a refused message shows an error for the same user, not for the next one", async function refusedCB() {
  const state = setup();
  state.setCurrentMeetupId("m");
  mocks.setDoc.mockRejectedValueOnce(new Error("denied"));
  state.sendFeedPost("hej");
  state.setCurrentMeetupId("other");
  await new Promise(function waitCB(resolve) { setTimeout(resolve); });
  expect(state.failedFeedPosts).toMatchObject([{ meetupId: "m", text: "hej" }]);

  state.setCurrentMeetupId("m");
  mocks.setDoc.mockRejectedValueOnce(new Error("denied"));
  state.sendFeedPost("At the entrance");
  state.setUser({ uid: "someone else" });
  state.resetUserData();
  await new Promise(function waitCB(resolve) { setTimeout(resolve); });
  expect(state.failedFeedPosts).toEqual([]);
});

test("a new meetup's chat waits until the meetup is saved, and starts once", function unsavedCB() {
  const state = setup();
  state.setOpenChatIds([]);
  state.setCurrentMeetupId("m");
  state.sendFeedPost("too early");
  expect(mocks.onSnapshot).not.toHaveBeenCalled();
  expect(mocks.setDoc).not.toHaveBeenCalled();

  state.setOpenChatIds(["m"]);
  state.setOpenChatIds(["m"]);
  expect(mocks.onSnapshot).toHaveBeenCalledTimes(1);
});

test("when the listener breaks, nothing is left as sending and nothing more is sent", function brokenListenerCB() {
  const state = setup();
  state.setCurrentMeetupId("m");
  const [, , gotFeedACB, listenErrorACB] = mocks.onSnapshot.mock.calls[0];
  gotFeedACB(snapshot([{ id: "a", from: "anna", text: "hej" }, { id: "b", from: "me", text: "on the way", pending: true }], false));
  listenErrorACB(new Error("denied"));
  expect(state.meetupFeed).toMatchObject([{ id: "a" }]);

  const failed = { id: 1, meetupId: "m", uid: "me", text: "on the way" };
  state.feedPostFailed(failed);
  state.setFeedText("draft");
  state.sendFeedPost();
  state.retryFeedPost(1);
  expect(mocks.setDoc).not.toHaveBeenCalled();
  expect(state.feedText).toBe("draft");
  expect(state.failedFeedPosts).toEqual([failed]);
});
