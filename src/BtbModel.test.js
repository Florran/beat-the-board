import { test, expect } from "vitest";
import { model } from "./BtbModel";
import { isValidMeetupDraft, toDateInput } from "./utilities";
import { participantStatus } from "./LiveMeetupModel";

const DAY = 24 * 60 * 60 * 1000;

const draft = {
  title: "Fika",
  place: "Station",
  date: toDateInput(Date.now() + DAY),
  time: "18:00",
  invited: [],
  coord: [59, 18],
  repOn: true,
  graceMinutes: 5,
  slExcuse: false,
};

test("invalid grace periods cannot create a meetup", function validationCB() {
  for (const graceMinutes of [-1, 61, 1.5, "", NaN]) {
    expect(isValidMeetupDraft({ ...draft, graceMinutes }, Date.now())).toBe(false);
  }
  for (const graceMinutes of [0, 5, 60]) {
    expect(isValidMeetupDraft({ ...draft, graceMinutes }, Date.now())).toBe(true);
  }
});

test("creation retains selected rules and resets draft defaults", function creationCB() {
  const state = { ...model, profile: { uid: "me", username: "Melvin" }, friends: [], meetups: [], newMeetup: { ...draft } };
  state.createMeetup();
  expect(state.meetups[0].graceMinutes).toBe(5);
  expect(state.meetups[0].slExcuse).toBe(false);
  expect(state.newMeetup.graceMinutes).toBe(0);
  expect(state.newMeetup.slExcuse).toBe(true);
});

test("live status applies the same grace boundary", function liveGraceCB() {
  const meetup = { startTime: 1000000, graceMinutes: 5, progress: { me: { eta: 1300000, updatedAt: 1000000, delay: 0 } } };
  expect(participantStatus(meetup, "me", 1000000)).toBe("On the way");
  meetup.progress.me.eta++;
  expect(participantStatus(meetup, "me", 1000000)).toBe("Late");
});

test("a new trip cannot change my SL delay after check-in", function lockedDelayCB() {
  const meetup = {
    id: "m",
    liveEnabled: true,
    startTime: 1000,
    answers: { me: "join" },
    delays: { me: 8 },
    progress: {},
    reports: [],
  };
  const state = {
    ...model,
    now: 2000,
    profile: { uid: "me" },
    meetups: [meetup],
    nextTripPromiseState: { data: [{ delay: 0 }] },
  };
  state.checkIn("m");
  state.saveNextTripDelay();
  expect(state.meetups[0].delays.me).toBe(8);

  state.meetups = [meetup];
  state.saveNextTripDelay();
  expect(state.meetups[0].delays.me).toBe(0);
});

test("the draft follows the clock until a time is chosen", function draftTimeCB() {
  const state = { ...model, newMeetup: { ...model.newMeetup, date: "2020-01-01", time: "xx", timeChosen: false } };
  state.refreshNewMeetupDate();
  expect(state.newMeetup.time).toMatch(/^\d\d:\d\d$/);
  expect(state.newMeetup.date).toBe(toDateInput(Date.now()));
  state.setNewMeetupTime("03:07");
  state.refreshNewMeetupDate();
  expect(state.newMeetup.time).toBe("03:07");
});

test("a new answer from SL updates my ETA, and a missing trip shows an error", function refreshCB() {
  function makeTrip(name, arrival) {
    const stop = { name: "T-Centralen", plannedTime: "10:00" };
    return { arrival: arrival, delay: 4, legs: [{ kind: "ride", name: name, from: stop, to: stop }] };
  }
  const meetup = { id: "m", liveEnabled: true, startTime: 5000, answers: { me: "join" }, delays: {}, progress: {} };
  const state = {
    ...model,
    now: 2000,
    profile: { uid: "me" },
    meetups: [meetup],
    liveTrip: { meetupId: "m", uid: "me", trip: makeTrip("17", "2026-01-01T10:20:00Z") },
    liveTripPromiseState: { data: [makeTrip("18", "2026-01-01T10:30:00Z"), makeTrip("17", "2026-01-01T10:24:00Z")] },
  };
  state.updateLiveEta();
  expect(state.meetups[0].progress.me.eta).toBe(Date.parse("2026-01-01T10:24:00Z"));
  expect(state.meetups[0].delays.me).toBe(4);
  expect(state.liveEtaError).toBeNull();

  state.liveTripPromiseState = { data: [makeTrip("18", "2026-01-01T10:30:00Z")] };
  state.updateLiveEta();
  expect(state.liveEtaError).toContain("Could not refresh");
});

test("only the same error is cleared when something works again", function clearErrorCB() {
  const state = { ...model, meetupSyncError: "disconnected" };
  state.clearMeetupSyncError("could not save");
  expect(state.meetupSyncError).toBe("disconnected");
  state.clearMeetupSyncError("disconnected");
  expect(state.meetupSyncError).toBeNull();
});

test("checking in ends the trip, so nothing more is shared", function checkInEndsTripCB() {
  const meetup = { id: "m", liveEnabled: true, startTime: 1000, answers: { me: "join" }, delays: {}, progress: {} };
  const state = {
    ...model,
    now: 2000,
    profile: { uid: "me" },
    meetups: [meetup],
    startedTripMeetupId: "m",
    liveTrip: { meetupId: "m", uid: "me" },
    liveEtaError: "Could not refresh",
  };
  state.checkIn("m");
  expect(state.meetups[0].progress.me.arrivedAt).toBeTypeOf("number");
  expect(state.startedTripMeetupId).toBeNull();
  expect(state.liveTrip).toBeNull();
  expect(state.liveEtaError).toBeNull();
});
