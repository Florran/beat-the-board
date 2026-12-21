import { afterEach, expect, test, vi } from "vitest";
import { observable, reaction, runInAction } from "mobx";
import { model } from "./BtbModel";
import { connectSharingPreference } from "./SharingPreferencePersistence";

afterEach(() => vi.unstubAllGlobals());

function setup() {
  const values = new Map();
  vi.stubGlobal("localStorage", {
    get length() { return values.size; },
    key: index => [...values.keys()][index],
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  });
  const tab = new Map();
  vi.stubGlobal("sessionStorage", {
    getItem: key => tab.get(key) ?? null,
    setItem: (key, value) => tab.set(key, value),
    removeItem: key => tab.delete(key),
  });
  vi.stubGlobal("window", new EventTarget());
}

function login(uid) {
  const state = observable({
    ...model, now: 100, historyReady: true,
    meetups: [{ id: "m", startTime: 100, liveEnabled: true, answers: { me: "join", other: "join" } }],
  });
  connectSharingPreference(state, reaction);
  runInAction(() => {
    state.user = { uid };
    state.profile = { uid };
    state.ready = true;
  });
  return state;
}

test("Stop survives a reload and the preference belongs to one account", () => {
  setup();
  const state = login("me");
  expect(state.autoShareLocation).toBe(true);
  expect(state.sharingMeetupId()).toBe("m");
  state.stopSharing();
  const reloaded = login("me");
  expect(reloaded.autoShareLocation).toBe(true);
  expect(reloaded.sharingMeetupId()).toBeNull();
  expect(login("other").sharingMeetupId()).toBe("m");
});

test("turning off the default persists independently of route GPS and other accounts", () => {
  setup();
  login("me").setAutoShareLocation(false);
  const state = login("me");
  expect(state.autoShareLocation).toBe(false);
  state.setUseMyLocation(true);
  expect(state.sharingMeetupId()).toBeNull();
  expect(login("other").autoShareLocation).toBe(true);
  state.setAutoShareLocation(true);
  expect(login("me").sharingMeetupId()).toBe("m");
});

test.each([
  { answers: { me: "maybe" } }, { answers: {} }, { cancelledAt: 99 },
  { finishedAt: 100 }, { progress: { me: { arrivedAt: 100 } } },
])("automatic sharing skips ineligible meetups %j", changes => {
  setup();
  const state = login("me");
  Object.assign(state.meetups[0], changes);
  expect(state.sharingMeetupId()).toBeNull();
});

test("Stop in another tab stops a manual trip even when automatic sharing is off", () => {
  setup();
  const first = login("me");
  const second = login("me");
  for (const state of [first, second]) {
    state.setAutoShareLocation(false);
    runInAction(() => { state.startedTripMeetupId = "m"; });
    expect(state.sharingMeetupId()).toBe("m");
  }
  second.stopSharing();
  const key = "btb.autoShare.me";
  window.dispatchEvent(Object.assign(new Event("storage"), { key, newValue: localStorage.getItem(key) }));
  expect(first.sharingMeetupId()).toBeNull();
  expect(first.startedTripMeetupId).toBeNull();
});

test("clearing browser storage in another tab does not reactivate sharing", () => {
  setup();
  const state = login("me");
  state.stopSharing();
  localStorage.getItem = () => null;
  window.dispatchEvent(Object.assign(new Event("storage"), { key: null, newValue: null }));
  expect(state.autoShareLocation).toBe(false);
  expect(state.sharingMeetupId()).toBeNull();
});

test("failed Stop persistence warns and uses a tab fallback after reload", () => {
  setup();
  const state = login("me");
  localStorage.setItem = () => { throw new Error("quota exceeded"); };
  state.stopSharing();
  expect(state.syncErrors.sharingPreference).toBeTruthy();
  expect(login("me").sharingMeetupId()).toBeNull();
  expect(login("other").sharingMeetupId()).toBe("m");
});

test("Stop survives local storage being cleared in the same tab", () => {
  setup();
  login("me").stopSharing();
  localStorage.getItem = () => null;
  expect(login("me").sharingMeetupId()).toBeNull();
});

test("a failed save broadcast also protects the receiving tab after reload", () => {
  setup();
  const channel = new EventTarget();
  window.BroadcastChannel = class { constructor() { return channel; } };
  const receiver = login("me");
  channel.dispatchEvent(Object.assign(new Event("message"), { data: { key: "btb.autoShare.me", stopped: ["m"] } }));
  expect(receiver.sharingMeetupId()).toBeNull();
  expect(receiver.syncErrors.sharingPreference).toBeTruthy();
  const again = login("me");
  expect(again.sharingMeetupId()).toBeNull();
  again.setAutoShareLocation(true);
  expect(again.sharingMeetupId()).toBeNull();
});

test("concurrent stops on two different maps survive delayed storage events and reload", () => {
  setup();
  const tabs = ["a", "b"].map(id => {
    const state = login("me");
    runInAction(() => {
      state.meetups = ["a", "b"].map(name => ({
        id: name, coord: [59, 18], startTime: 500, liveEnabled: true, answers: { me: "join" },
      }));
      state.setCurrentMeetupId(id);
      state.setCurrentPath("/meetup");
    });
    expect(state.sharingMeetupId()).toBe(id);
    return state;
  });
  tabs[0].stopSharing();
  tabs[1].stopSharing();
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    window.dispatchEvent(Object.assign(new Event("storage"), { key, newValue: localStorage.getItem(key) }));
  }
  for (const tab of tabs) expect(tab.sharingMeetupId()).toBeNull();
  expect([...login("me").stoppedLocationIds].sort()).toEqual(["a", "b"]);
});

test("the old combined preference keeps its Stop choices after toggling the switch", () => {
  setup();
  localStorage.setItem("btb.autoShare.me", JSON.stringify({ enabled: true, stopped: ["m"] }));
  const state = login("me");
  state.setAutoShareLocation(false);
  state.setAutoShareLocation(true);
  expect(login("me").sharingMeetupId()).toBeNull();
});

test("a Stop from another tab also saves the live meetup that would have taken over", () => {
  setup();
  const state = login("me");
  runInAction(() => {
    state.meetups = [
      { id: "live", startTime: 100, liveEnabled: true, answers: { me: "join" } },
      { id: "trip", startTime: 500, liveEnabled: true, answers: { me: "join" } },
    ];
    state.startedTripMeetupId = "trip";
  });
  const key = "btb.stop." + JSON.stringify("btb.autoShare.me") + ".trip";
  localStorage.setItem(key, "1");
  window.dispatchEvent(Object.assign(new Event("storage"), { key, newValue: "1" }));
  expect(state.sharingMeetupId()).toBeNull();
  expect([...login("me").stoppedLocationIds].sort()).toEqual(["live", "trip"]);
});
