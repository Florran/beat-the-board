// @vitest-environment jsdom
import { runInAction } from "mobx";
import { test, expect, vi, beforeEach, afterAll } from "vitest";
import { searchTrips } from "./slService";
import { reactiveModel } from "./mobxReactiveModel";

vi.mock("./FirestorePersistence", () => ({ connectToPersistence: vi.fn() }));
vi.mock("./FriendsPersistence", () => ({ connectFriendsToPersistence: vi.fn() }));
vi.mock("./MeetupsPersistence", () => ({ connectMeetupsToPersistence: vi.fn() }));
vi.mock("./ReputationPersistence", () => ({ connectReputationToPersistence: vi.fn() }));
vi.mock("./LiveLocationPersistence", () => ({ connectLiveLocationToPersistence: vi.fn() }));
vi.mock("./MeetupFeedPersistence", () => ({ connectMeetupFeedToPersistence: vi.fn() }));
vi.mock("./SharingPreferencePersistence", () => ({ connectSharingPreference: vi.fn() }));
vi.mock("./slService", () => ({ searchTrips: vi.fn(), searchPlaces: vi.fn(), placeAt: vi.fn() }));

const MINUTE = 60 * 1000;

function makeTrip(name) {
  const stop = { name, plannedTime: "10:00" };
  return { arrival: new Date(Date.now() + 30 * MINUTE).toISOString(), delay: 0, legs: [{ kind: "ride", name, from: stop, to: stop }] };
}

function makeMeetup(id, minutes) {
  return {
    id, title: id, coord: [59, 18], startTime: Date.now() + minutes * MINUTE, liveEnabled: true,
    host: "me", members: ["me"], answers: { me: "join" }, delays: {}, progress: {}, reports: [],
  };
}

// On the way to "m" from the old home stop, while the map of "other" is open
beforeEach(async function startTripCB() {
  searchTrips.mockReset();
  searchTrips.mockImplementation(async start => [makeTrip("from " + start.id), makeTrip("second from " + start.id)]);
  runInAction(() => reactiveModel.resetUserData()); // on its own, as at a real logout
  runInAction(() => {
    reactiveModel.tick();
    reactiveModel.profile = { uid: "me" };
    reactiveModel.historyReady = true;
    reactiveModel.autoShareLocation = true;
    reactiveModel.meetups = [makeMeetup("m", 60), makeMeetup("other", 90)];
    reactiveModel.chooseHomeStop({ id: "old", name: "Old", coord: [59.1, 18.1] });
    reactiveModel.setCurrentMeetupId("other");
    reactiveModel.setCurrentPath("/meetup");
  });
  await vi.waitFor(() => expect(reactiveModel.nextTripPromiseState.data).toHaveLength(2));
  runInAction(() => {
    reactiveModel.chooseTrip(1);
    reactiveModel.startTrip("m");
  });
  expect(reactiveModel.sharingMeetupId()).toBe("m");
});

afterAll(() => runInAction(() => reactiveModel.resetUserData()));

test("a new home stop keeps the started trip, its ETA and GPS until Stop", async function homeStopCB() {
  const eta = reactiveModel.myEta();
  expect(eta).not.toBeNull();
  runInAction(() => reactiveModel.chooseHomeStop({ id: "new", name: "New", coord: [59.2, 18.2] }));
  await vi.waitFor(() => expect(reactiveModel.nextTripPromiseState.data?.[0].legs[0].name).toBe("from new"));

  expect(reactiveModel.sharingMeetupId()).toBe("m");
  expect(reactiveModel.myEta()).toBe(eta);
  expect(reactiveModel.chosenTrip().legs[0].name).toBe("second from old");
  expect(reactiveModel.startCoord()).toEqual([59.1, 18.1]);
  runInAction(() => reactiveModel.refreshLiveEta());
  expect(searchTrips.mock.lastCall[0]).toEqual({ id: "old" });

  runInAction(() => reactiveModel.stopSharing());
  expect(reactiveModel.sharingMeetupId()).toBeNull();
  expect(reactiveModel.chosenTrip().legs[0].name).toBe("from new");
  expect(reactiveModel.startCoord()).toEqual([59.2, 18.2]);
});

test("a new earlier meetup is planned without stopping the started trip", async function earlierCB() {
  runInAction(() => { reactiveModel.meetups = [makeMeetup("early", 30), ...reactiveModel.meetups]; });
  await vi.waitFor(() => expect(reactiveModel.nextTripPromiseState.data).toHaveLength(2));
  expect(reactiveModel.plannedMeetupId).toBe("early");
  expect(reactiveModel.chosenTrip().legs[0].name).toBe("from old");
  expect(reactiveModel.sharingMeetupId()).toBe("m");
  expect(reactiveModel.myEta()).not.toBeNull();

  // also ends when it isn't the next meetup
  runInAction(() => reactiveModel.cancelMeetup("m"));
  expect(reactiveModel.startedTripMeetupId).toBeNull();
  expect(reactiveModel.liveTrip).toBeNull();
});

// The trip to "m" goes on while "early" is the next meetup
async function addEarlier(minutes) {
  runInAction(() => { reactiveModel.meetups = [makeMeetup("early", minutes), ...reactiveModel.meetups]; });
  await vi.waitFor(() => expect(reactiveModel.nextTripPromiseState.data).toHaveLength(2));
}

test.each(["/route", "/", "/you"])("Stop on %s doesn't start sharing with another meetup that is live", async function stopLiveCB(path) {
  await addEarlier(-1);
  runInAction(() => {
    reactiveModel.setCurrentPath(path);
    reactiveModel.stopSharing();
  });
  expect(reactiveModel.sharingMeetupId()).toBeNull();
  runInAction(() => reactiveModel.setCurrentPath("/friends"));
  expect(reactiveModel.sharingMeetupId()).toBeNull();
});

test("Stop with another map open doesn't start sharing with a live meetup when I leave the page", async function stopOtherMapCB() {
  await addEarlier(-1);
  runInAction(() => reactiveModel.stopSharing());
  expect(reactiveModel.sharingMeetupId()).toBeNull();
  runInAction(() => reactiveModel.setCurrentPath("/"));
  expect(reactiveModel.sharingMeetupId()).toBeNull();
});

test("Stop on the route page pauses the next meetup only until it starts", async function stopPlannedCB() {
  await addEarlier(30);
  runInAction(() => {
    reactiveModel.setCurrentPath("/route");
    reactiveModel.stopSharing();
  });
  expect(reactiveModel.sharingMeetupId()).toBeNull();
  expect(reactiveModel.stoppedLocationIds).toEqual(["m"]);
  runInAction(() => {
    reactiveModel.setCurrentPath("/");
    reactiveModel.now += 31 * MINUTE;
  });
  expect(reactiveModel.sharingMeetupId()).toBe("early");
});

test("a paused map shares when its meetup starts, also if the page stays open", async function stayOnPageCB() {
  await addEarlier(30);
  runInAction(() => {
    reactiveModel.setCurrentPath("/route");
    reactiveModel.stopSharing();
  });
  expect(reactiveModel.sharingMeetupId()).toBeNull();
  runInAction(() => { reactiveModel.now += 31 * MINUTE; });
  expect(reactiveModel.sharingMeetupId()).toBe("early");
});

test("Stop from another tab doesn't switch to a live meetup", async function otherTabCB() {
  await addEarlier(-1);
  runInAction(() => reactiveModel.setAutoShareLocation(true, ["m"]));
  expect(reactiveModel.sharingMeetupId()).toBeNull();
  expect(reactiveModel.stoppedLocationIds).toEqual(["m", "early"]);
});

test("the next meetup's options follow my position during a trip to another meetup", async function moveCB() {
  searchTrips.mockImplementation(async start => [makeTrip("from " + (start.coord || start.id)), makeTrip("second")]);
  await addEarlier(30);
  runInAction(() => { reactiveModel.useMyLocation = true; });
  runInAction(() => { reactiveModel.myLocation = [59.3, 18.3]; });
  await vi.waitFor(() => expect(reactiveModel.chosenTrip()?.legs[0].name).toBe("from 59.3,18.3"));
  runInAction(() => { reactiveModel.myLocation = [59.4, 18.3]; });
  await vi.waitFor(() => expect(reactiveModel.chosenTrip()?.legs[0].name).toBe("from 59.4,18.3"));
  expect(reactiveModel.tripTo("m").legs[0].name).toBe("second from old");
});

test("checking in to another meetup keeps the started trip", async function checkInCB() {
  await addEarlier(-1);
  runInAction(() => reactiveModel.checkIn("early"));
  expect(reactiveModel.findMeetup("early").progress.me.arrivedAt).toBeTruthy();
  expect(reactiveModel.sharingMeetupId()).toBe("m");
  expect(reactiveModel.myEta()).not.toBeNull();
  runInAction(() => {
    reactiveModel.now += 61 * MINUTE;
    reactiveModel.meetups = reactiveModel.meetups.map(m => m.id === "m" ? { ...m, startTime: Date.now() - MINUTE } : m);
    reactiveModel.checkIn("m");
  });
  expect(reactiveModel.startedTripMeetupId).toBeNull();
});

test("the started trip and its SL error belong to that meetup only", async function tripToCB() {
  await addEarlier(30);
  expect(reactiveModel.tripTo("m").legs[0].name).toBe("second from old");
  expect(reactiveModel.tripTo("early").legs[0].name).toBe("from old");
  expect(reactiveModel.tripTo("other")).toBeNull();

  runInAction(() => reactiveModel.chooseHomeStop({ id: "new", name: "New", coord: [59.2, 18.2] }));
  expect(reactiveModel.startCoord("m")).toEqual([59.1, 18.1]);
  expect(reactiveModel.startCoord("early")).toEqual([59.2, 18.2]);

  runInAction(() => { reactiveModel.liveEtaError = "SL failed"; });
  expect(reactiveModel.liveEtaErrorFor("m")).toBe("SL failed");
  expect(reactiveModel.liveEtaErrorFor("early")).toBeNull();
});

test("the options start from the home stop after a trip where I stopped using my location", async function gpsOffCB() {
  searchTrips.mockImplementation(async start => [makeTrip(start.coord ? "from GPS" : "from " + start.id)]);
  runInAction(() => {
    reactiveModel.stopTrip();
    reactiveModel.useMyLocation = true;
    reactiveModel.myLocation = [59.3, 18.3];
  });
  await vi.waitFor(() => expect(reactiveModel.chosenTrip()?.legs[0].name).toBe("from GPS"));
  runInAction(() => reactiveModel.startTrip("m"));
  runInAction(() => { reactiveModel.useMyLocation = false; });
  expect(reactiveModel.chosenTrip().legs[0].name).toBe("from GPS");
  runInAction(() => reactiveModel.stopSharing());
  await vi.waitFor(() => expect(reactiveModel.chosenTrip()?.legs[0].name).toBe("from old"));

  // the same position as before is a new start again
  runInAction(() => { reactiveModel.useMyLocation = true; });
  runInAction(() => { reactiveModel.myLocation = [59.3, 18.3]; }); // jsdom has no GPS and clears it at first
  await vi.waitFor(() => expect(reactiveModel.chosenTrip()?.legs[0].name).toBe("from GPS"));
});

test("stopping a trip without moving keeps the options and the choice", function sameStartCB() {
  const calls = searchTrips.mock.calls.length;
  runInAction(() => reactiveModel.stopSharing());
  expect(searchTrips.mock.calls.length).toBe(calls);
  expect(reactiveModel.chosenTrip().legs[0].name).toBe("second from old");
});

test("a starting location for a new meetup is preferred over GPS and the home stop, and stays private", async function chosenStartCB() {
  searchTrips.mockImplementation(async start => [makeTrip("from " + (start.coord || start.id))]);
  runInAction(() => {
    reactiveModel.stopTrip();
    reactiveModel.useMyLocation = true;
  });
  runInAction(() => { reactiveModel.myLocation = [59.3, 18.3]; });
  const start = new Date(Date.now() + 10 * MINUTE);
  const pad = n => String(n).padStart(2, "0");
  runInAction(() => {
    reactiveModel.setNewMeetupTitle("Fika");
    reactiveModel.chooseNewMeetupPlace({ id: "p", name: "Cafe", coord: [59, 18] });
    reactiveModel.chooseNewMeetupStart({ id: "work", name: "Work", detail: "Kista", coord: [59.4, 17.9] });
    reactiveModel.setNewMeetupDate(start.getFullYear() + "-" + pad(start.getMonth() + 1) + "-" + pad(start.getDate()));
    reactiveModel.setNewMeetupTime(pad(start.getHours()) + ":" + pad(start.getMinutes()));
    reactiveModel.createMeetup();
  });
  const created = reactiveModel.meetups.at(-1);
  expect(reactiveModel.plannedMeetupId).toBe(created.id);
  await vi.waitFor(() => expect(reactiveModel.chosenTrip()?.legs[0].name).toBe("from work"));
  expect(reactiveModel.startCoord()).toEqual([59.4, 17.9]);
  expect(JSON.stringify(created)).not.toContain("Work");
  expect(reactiveModel.tripStarts).toEqual({ [created.id]: { id: "work", name: "Work", coord: [59.4, 17.9] } });
  expect(reactiveModel.newMeetup.start).toBeNull();

  // moving doesn't change a chosen start, and the other meetups use my location as before
  const calls = searchTrips.mock.calls.length;
  runInAction(() => { reactiveModel.myLocation = [59.5, 18.3]; });
  expect(searchTrips.mock.calls.length).toBe(calls);
  expect(reactiveModel.startCoord("m")).toEqual([59.5, 18.3]);
  runInAction(() => reactiveModel.cancelMeetup(created.id));
  await vi.waitFor(() => expect(reactiveModel.chosenTrip()?.legs[0].name).toBe("from 59.5,18.3"));
});

test("changing the text after choosing a starting location removes the choice", function editStartCB() {
  runInAction(() => {
    reactiveModel.chooseNewMeetupStart({ id: "work", name: "Work" });
    reactiveModel.setNewMeetupStart("Wor");
  });
  expect(reactiveModel.newMeetup.start).toBeNull();
  expect(reactiveModel.newMeetup.startText).toBe("Wor");
});
