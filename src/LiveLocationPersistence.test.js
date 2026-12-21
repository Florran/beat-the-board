import { observable, reaction, runInAction } from "mobx";
import { model as btbModel } from "./BtbModel";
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

function makeStorage(values) {
  return {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
}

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

test("auto-share writes GPS without an SL trip at the start and removes it on Stop", async () => {
  vi.clearAllMocks();
  const state = observable({
    ...btbModel, user: { uid: "me" }, profile: { uid: "me" }, ready: true,
    now: 99, historyReady: true, myLocation: [59, 18],
    meetups: [{ id: "m", startTime: 100, liveEnabled: true, answers: { me: "join" } }],
  });
  connectLiveLocationToPersistence(state, reaction);
  state.setAutoShareLocation(true);
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(mocks.setDoc).not.toHaveBeenCalled();
  runInAction(() => { state.now = 100; });
  await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledWith(
    "meetups/m/live/me", expect.objectContaining({ coord: [59, 18], eta: null })
  ));
  state.stopSharing();
  await vi.waitFor(() => expect(mocks.deleteDoc).toHaveBeenCalledWith("meetups/m/live/me"));
});

test("Stop before GPS returns deletes the previous session's position and retries on failure", async () => {
  vi.clearAllMocks();
  const state = observable({
    ...btbModel, user: { uid: "me" }, profile: { uid: "me" }, ready: true,
    now: 100, historyReady: true, myLocation: null,
    meetups: [{ id: "m", startTime: 100, liveEnabled: true, answers: { me: "join" } }],
  });
  connectLiveLocationToPersistence(state, reaction);
  state.setAutoShareLocation(true);
  await new Promise(resolve => setTimeout(resolve, 0));
  mocks.deleteDoc.mockRejectedValueOnce(new Error("offline"));
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  state.stopSharing();
  await vi.waitFor(() => expect(state.syncErrors.positions).toContain("Retrying"));
  expect(mocks.deleteDoc).toHaveBeenCalledWith("meetups/m/live/me");
  runInAction(() => { state.now++; });
  await vi.waitFor(() => expect(state.syncErrors.positions).toBeNull());
  expect(mocks.deleteDoc).toHaveBeenCalledTimes(2);
  expect(mocks.setDoc).not.toHaveBeenCalled();
});

test("a failed removal is retried after reload for the same account only", async () => {
  vi.clearAllMocks();
  const values = new Map();
  vi.stubGlobal("window", { localStorage: makeStorage(values) });
  function login(uid) {
    const state = observable({
      ...btbModel, user: { uid }, profile: { uid }, now: 100, historyReady: true,
      meetups: [{ id: "m", startTime: 100, liveEnabled: true, answers: { me: "join" } }],
    });
    connectLiveLocationToPersistence(state, reaction);
    state.setReady(true);
    return state;
  }
  try {
    const state = login("me");
    state.setAutoShareLocation(true);
    await new Promise(resolve => setTimeout(resolve, 0));
    mocks.deleteDoc.mockRejectedValueOnce(new Error("offline"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    state.stopSharing();
    await vi.waitFor(() => expect(state.syncErrors.positions).toContain("Retrying"));
    login("other");
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mocks.deleteDoc).toHaveBeenCalledOnce();
    login("me");
    await vi.waitFor(() => expect(mocks.deleteDoc).toHaveBeenCalledTimes(2));
    expect(mocks.deleteDoc).toHaveBeenLastCalledWith("meetups/m/live/me");
    expect(values.size).toBe(0);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("switching maps while offline keeps both removals across reload", async () => {
  vi.clearAllMocks();
  const values = new Map();
  vi.stubGlobal("window", { localStorage: makeStorage(values) });
  try {
    const state = observable({
      ...btbModel, user: { uid: "me" }, profile: { uid: "me" }, now: 100, ready: true,
      historyReady: true, autoShareLocation: true, currentPath: "/meetup", myLocation: [59, 18],
      meetups: ["a", "b"].map(id => ({
        id, coord: [59, 18], startTime: 500, liveEnabled: true, answers: { me: "join" },
      })),
    });
    connectLiveLocationToPersistence(state, reaction);
    state.setCurrentMeetupId("a");
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledWith(
      "meetups/a/live/me", expect.objectContaining({ coord: [59, 18], eta: null })
    ));
    mocks.deleteDoc.mockReturnValueOnce(new Promise(() => {}));
    state.setCurrentMeetupId("b");
    await vi.waitFor(() => expect(mocks.deleteDoc).toHaveBeenCalledOnce());
    state.stopSharing();
    expect(state.syncErrors.positions).toContain("Removing");
    const reloaded = observable({ ...btbModel, user: { uid: "me" }, profile: { uid: "me" } });
    connectLiveLocationToPersistence(reloaded, reaction);
    reloaded.setReady(true);
    await vi.waitFor(() => expect(values.size).toBe(0));
    expect(mocks.deleteDoc.mock.calls.slice(1)).toEqual([["meetups/a/live/me"], ["meetups/b/live/me"]]);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("late logout cleanup cannot remove the next account's marker", async () => {
  const { model, sync, changeUser } = await setup();
  let resolveWrite;
  mocks.setDoc.mockReturnValueOnce(new Promise(resolve => { resolveWrite = resolve; }));
  model.myLocation = [60, 18];
  sync();
  await new Promise(resolve => setTimeout(resolve, 0));
  const logout = mocks.cleanup();
  model.user = { uid: "other" };
  changeUser();
  model.sharing = "second";
  sync();
  await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenLastCalledWith("meetups/second/live/other", expect.anything()));
  resolveWrite();
  await logout;
  expect(mocks.deleteDoc).not.toHaveBeenCalled();
});

test("one rejected deletion does not block the rest or the new GPS write", async () => {
  vi.clearAllMocks();
  const values = new Map([["btb.removePosition.me", '["a","b"]']]);
  vi.stubGlobal("window", { localStorage: makeStorage(values) });
  try {
    mocks.deleteDoc.mockRejectedValueOnce(new Error("denied"));
    const state = observable({
      ...btbModel, user: { uid: "me" }, profile: { uid: "me" }, now: 100, ready: true,
      historyReady: true, myLocation: [59, 18],
      meetups: [{ id: "c", startTime: 100, liveEnabled: true, answers: { me: "join" } }],
    });
    connectLiveLocationToPersistence(state, reaction);
    state.setAutoShareLocation(true);
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledWith("meetups/c/live/me", expect.anything()));
    expect(mocks.deleteDoc).toHaveBeenCalledWith("meetups/b/live/me");
    expect(state.syncErrors.positions).toContain("Retrying");
    expect([...values.keys()]).toEqual(['btb.removePosition."me".a']);
    runInAction(() => { state.now++; });
    await vi.waitFor(() => expect(values.size).toBe(0));
    expect(state.syncErrors.positions).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});

test("leaving one of two open maps keeps the other tab's active GPS marker", async () => {
  vi.clearAllMocks();
  const held = new Set();
  const locks = {
    async request(name, options, callback) {
      if (options.ifAvailable) return callback(held.size ? null : { name });
      const lock = { name };
      held.add(lock);
      try { await callback(lock); } finally { held.delete(lock); }
    },
  };
  vi.stubGlobal("window", { navigator: { locks } });
  function openMap() {
    const state = observable({
      ...btbModel, user: { uid: "me" }, profile: { uid: "me" }, now: 100, ready: true,
      currentMeetupId: "m", historyReady: true, autoShareLocation: true, myLocation: [59, 18],
      meetups: [{ id: "m", coord: [59, 18], startTime: 500, liveEnabled: true, answers: { me: "join" } }],
    });
    connectLiveLocationToPersistence(state, reaction);
    state.setCurrentPath("/meetup");
    return state;
  }
  try {
    const a = openMap();
    const b = openMap();
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledTimes(2));
    b.setCurrentPath("/");
    await vi.waitFor(() => expect(b.syncErrors.positions).toBeNull());
    expect(mocks.deleteDoc).not.toHaveBeenCalled();
    a.setCurrentPath("/");
    await vi.waitFor(() => expect(mocks.deleteDoc).toHaveBeenCalledOnce());
  } finally {
    vi.unstubAllGlobals();
  }
});

test("a removal saved by another tab is kept and retried after reload", async () => {
  const values = new Map([["btb.removePosition.me", "single"]]);
  vi.stubGlobal("window", { localStorage: makeStorage(values) });
  try {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const a = await setup();
    await vi.waitFor(() => expect(values.size).toBe(0)); // the older format is still retried
    expect(mocks.deleteDoc).toHaveBeenCalledWith("meetups/single/live/me");
    const b = await setup();

    // both tabs stop before any of the deletions finishes
    mocks.deleteDoc.mockReturnValueOnce(new Promise(() => {})).mockReturnValueOnce(new Promise(() => {}));
    a.sync({ meetupId: null, uid: "me" }, { meetupId: "a", uid: "me" });
    b.sync({ meetupId: null, uid: "me" }, { meetupId: "b", uid: "me" });
    expect([...values.keys()].sort()).toEqual(['btb.removePosition."me".a', 'btb.removePosition."me".b']);
    await vi.waitFor(() => expect(mocks.deleteDoc.mock.calls.length).toBeGreaterThanOrEqual(2));

    await setup();
    await vi.waitFor(() => expect(values.size).toBe(0));
    expect(mocks.deleteDoc).toHaveBeenCalledWith("meetups/a/live/me");
    expect(mocks.deleteDoc).toHaveBeenCalledWith("meetups/b/live/me");
  } finally {
    vi.unstubAllGlobals();
  }
});

test("a tab that starts sharing during another tab's deletion publishes its marker again", async () => {
  vi.clearAllMocks();
  const held = new Set();
  const locks = {
    async request(name, options, callback) {
      if (options.ifAvailable) return callback(held.size ? null : { name });
      const lock = { name };
      held.add(lock);
      try { await callback(lock); } finally { held.delete(lock); }
    },
  };
  const channels = [];
  class FakeChannel {
    constructor() { channels.push(this); }
    addEventListener(type, listener) { this.listener = listener; }
    postMessage(data) {
      for (const channel of channels) if (channel !== this) channel.listener({ data });
    }
  }
  vi.stubGlobal("window", { navigator: { locks }, BroadcastChannel: FakeChannel });
  function openTab(path) {
    const state = observable({
      ...btbModel, user: { uid: "me" }, profile: { uid: "me" }, now: 100, ready: true,
      currentMeetupId: "m", historyReady: true, autoShareLocation: true, myLocation: [59, 18],
      meetups: [{ id: "m", coord: [59, 18], startTime: 500, liveEnabled: true, answers: { me: "join" } }],
    });
    connectLiveLocationToPersistence(state, reaction);
    state.setCurrentPath(path);
    return state;
  }
  try {
    const a = openTab("/meetup");
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledOnce());
    let finishDelete;
    mocks.deleteDoc.mockReturnValueOnce(new Promise(resolve => { finishDelete = resolve; }));
    a.setCurrentPath("/");
    await vi.waitFor(() => expect(mocks.deleteDoc).toHaveBeenCalledOnce());

    openTab("/meetup");
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledTimes(2));
    finishDelete();
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledTimes(3));
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mocks.setDoc).toHaveBeenCalledTimes(3);
    expect(mocks.deleteDoc).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});

// Tabs of the same browser, with or without support for locks
function stubTabs(withLocks) {
  vi.clearAllMocks();
  const values = new Map();
  const held = new Set();
  const locks = {
    async request(name, options, callback) {
      if (options.ifAvailable) return callback(held.size ? null : { name });
      const lock = { name };
      held.add(lock);
      try { await callback(lock); } finally { held.delete(lock); }
    },
  };
  const channels = [];
  class FakeChannel {
    constructor() { channels.push(this); }
    addEventListener(type, listener) { this.listener = listener; }
    postMessage(data) {
      for (const channel of channels) if (channel !== this) channel.listener({ data });
    }
  }
  vi.stubGlobal("window", { navigator: withLocks ? { locks } : {}, BroadcastChannel: FakeChannel, localStorage: makeStorage(values) });
  return values;
}

function openTab(path) {
  const state = observable({
    ...btbModel, user: { uid: "me" }, profile: { uid: "me" }, now: 100, ready: true,
    currentMeetupId: "m", historyReady: true, autoShareLocation: true, myLocation: [59, 18],
    meetups: [{ id: "m", coord: [59, 18], startTime: 500, liveEnabled: true, answers: { me: "join" } }],
  });
  connectLiveLocationToPersistence(state, reaction);
  state.setCurrentPath(path);
  return { state, cleanup: mocks.cleanup };
}

// Which was sent last to Firestore, the position or its removal
function lastIsRemoval() {
  return mocks.deleteDoc.mock.invocationCallOrder.at(-1) > mocks.setDoc.mock.invocationCallOrder.at(-1);
}

function settle() {
  return new Promise(resolve => setTimeout(resolve, 20));
}

test.each([
  ["with locks", true, "/meetup"], ["without locks", false, "/meetup"], ["from a tab that isn't sharing", true, "/"],
])("signing out removes the marker that another tab shares, %s", async (name, withLocks, path) => {
  const values = stubTabs(withLocks);
  try {
    const other = openTab("/meetup");
    const { state, cleanup } = openTab(path);
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledTimes(path === "/meetup" ? 2 : 1));
    await settle();
    state.signOut();
    await cleanup();
    runInAction(() => { other.state.myLocation = [60, 18]; });
    await settle();
    expect(mocks.deleteDoc).toHaveBeenCalledWith("meetups/m/live/me");
    expect(lastIsRemoval()).toBe(true);
    expect(values.size).toBe(0);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("another tab shares again if signing out failed", async () => {
  stubTabs(true);
  const start = Date.now();
  const clock = vi.spyOn(Date, "now").mockReturnValue(start);
  try {
    const other = openTab("/meetup");
    const { cleanup } = openTab("/");
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledOnce());
    await cleanup();
    await settle();
    expect(lastIsRemoval()).toBe(true);
    clock.mockReturnValue(start + 31000);
    runInAction(() => { other.state.now++; });
    await vi.waitFor(() => expect(lastIsRemoval()).toBe(false));
  } finally {
    clock.mockRestore();
    vi.unstubAllGlobals();
  }
});

test("a marker removed while its write is on the way is written again", async () => {
  stubTabs(true);
  try {
    const a = openTab("/meetup");
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledOnce());
    let finishDelete, finishWrite;
    mocks.deleteDoc.mockReturnValueOnce(new Promise(resolve => { finishDelete = resolve; }));
    a.state.setCurrentPath("/");
    await vi.waitFor(() => expect(mocks.deleteDoc).toHaveBeenCalledOnce());
    mocks.setDoc.mockReturnValueOnce(new Promise(resolve => { finishWrite = resolve; }));
    openTab("/meetup");
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledTimes(2));
    finishDelete();
    await settle();
    finishWrite();
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledTimes(3));
    await settle();
    expect(mocks.setDoc).toHaveBeenCalledTimes(3);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("signing out waits until another tab has removed its marker", async () => {
  stubTabs(true);
  try {
    openTab("/meetup");
    const { state, cleanup } = openTab("/");
    await vi.waitFor(() => expect(mocks.setDoc).toHaveBeenCalledOnce());
    await settle();
    let finishDelete;
    mocks.deleteDoc.mockReturnValueOnce(new Promise(resolve => { finishDelete = resolve; }));
    const doneCB = vi.fn();
    state.signOut();
    const done = cleanup().then(doneCB);
    await new Promise(resolve => setTimeout(resolve, 300));
    expect(mocks.deleteDoc).toHaveBeenCalled();
    expect(doneCB).not.toHaveBeenCalled();
    finishDelete();
    await done;
    expect(doneCB).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
