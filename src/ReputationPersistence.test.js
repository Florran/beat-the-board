import { test, expect, vi } from "vitest";
import { connectReputationToPersistence } from "./ReputationPersistence";
import { model } from "./BtbModel";

const mocks = vi.hoisted(() => ({ setDoc: vi.fn(() => Promise.resolve()), listeners: [] }));

vi.mock("firebase/firestore", () => ({
  doc: (db, collection, uid) => collection + "/" + uid,
  setDoc: mocks.setDoc,
  onSnapshot: (ref, callback) => {
    const stop = vi.fn();
    mocks.listeners.push({ ref, callback, stop });
    return stop;
  },
}));

vi.mock("./FirestorePersistence", () => ({ db: {}, PROFILES: "profiles" }));

function setup() {
  mocks.listeners.length = 0;
  mocks.setDoc.mockClear();
  const state = {
    ...model,
    user: { uid: "me" },
    ready: true,
    now: 2000,
    friends: [
      { uid: "a", username: "Anton", rep: null },
      { uid: "b", username: "Anton", rep: null },
    ],
  };
  const watchers = [];
  connectReputationToPersistence(state, (read, effect) => watchers.push({ read, effect }));
  return { state, watchers };
}

test("does not publish zero before meetups have loaded and merges the real score", async function notLoadedCB() {
  const { state, watchers } = setup();
  const watcher = watchers[0];
  watcher.effect(watcher.read());
  expect(mocks.setDoc).not.toHaveBeenCalled();
  state.meetupsLoaded = true;
  state.meetups = [{ startTime: 1000, answers: { me: "join", a: "join" }, reports: [], delays: {} }];
  watcher.effect(watcher.read());
  expect(mocks.setDoc).toHaveBeenCalledWith("profiles/me", { rep: 1 }, { merge: true });
});

test("updates the right UID and cleans up removed friends and logout listeners", function listenersCB() {
  const { state, watchers } = setup();
  const watcher = watchers[1];
  watcher.effect(watcher.read());
  const [a, b] = mocks.listeners;
  a.callback({ data: () => ({ rep: -2 }) });
  expect(state.friends.map(friend => friend.rep)).toEqual([-2, null]);
  state.friends = state.friends.filter(friend => friend.uid !== "a");
  watcher.effect(watcher.read());
  expect(a.stop).toHaveBeenCalledOnce();
  a.callback({ data: () => ({ rep: 99 }) });
  expect(state.friends).toHaveLength(1);
  state.user = null;
  watcher.effect(watcher.read());
  expect(b.stop).toHaveBeenCalledOnce();
  b.callback({ data: () => ({ rep: 99 }) });
  expect(state.friends[0].rep).toBeNull();
});

test("an unchanged reputation is written once, but again after a failed write", async function unchangedCB() {
  const { state, watchers } = setup();
  const watcher = watchers[0];
  function run(loaded) {
    state.meetupsLoaded = loaded;
    watcher.effect(watcher.read());
  }
  mocks.setDoc.mockRejectedValueOnce(new Error("offline"));
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  run(true);
  await new Promise(resolve => setTimeout(resolve));
  expect(state.syncErrors.reputation).toContain("reputation");
  run(false);
  run(true);
  expect(mocks.setDoc).toHaveBeenCalledTimes(2);
  run(false);
  run(true);
  expect(mocks.setDoc).toHaveBeenCalledTimes(2);
});

test("a late save error is not shown to the next user", async function lateErrorCB() {
  const { state, watchers } = setup();
  state.meetupsLoaded = true;
  mocks.setDoc.mockRejectedValueOnce(new Error("denied"));
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  watchers[0].effect(watchers[0].read());
  state.user = { uid: "other" };
  await new Promise(resolve => setTimeout(resolve));
  expect(state.syncErrors.reputation).toBeNull();
});

test("a late save does not clear the next user's error", async function lateSaveCB() {
  const { state, watchers } = setup();
  state.meetupsLoaded = true;
  watchers[0].effect(watchers[0].read());
  state.user = { uid: "other" };
  state.setSyncError("reputation", "failed");
  await new Promise(resolve => setTimeout(resolve));
  expect(state.syncErrors.reputation).toBe("failed");
});
