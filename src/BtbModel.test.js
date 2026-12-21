import { describe, test, expect, vi, afterEach } from "vitest";
import { model } from "./BtbModel";
import { isValidMeetupDraft, meetupDraftProblems, toDateInput } from "./utilities";

const DAY = 24 * 60 * 60 * 1000;
const START = Date.parse("2026-01-01T10:00:00Z");

afterEach(function realTimeCB() {
  vi.useRealTimers();
});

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

test("a draft that isn't ready says what is missing and creates nothing", function missingCB() {
  const state = { ...model, profile: { uid: "me", username: "Melvin" }, friends: [], meetups: [] };
  state.newMeetup = { ...draft, title: " ", place: "", coord: null, date: "2020-01-01" };
  expect(state.createMeetup()).toBe(false);
  expect(state.meetups).toEqual([]);
  expect(state.newMeetup.showProblems).toBe(true);
  expect(Object.keys(meetupDraftProblems(state.newMeetup, state.now))).toEqual(["title", "place", "time"]);

  // a typed place has no position until it is chosen, and a tapped position has no name
  expect(meetupDraftProblems({ ...draft, coord: null }, Date.now()).place).toContain("exact location");
  expect(meetupDraftProblems({ ...draft, place: "" }, Date.now()).place).toContain("name");

  state.newMeetup = { ...draft, showProblems: true };
  expect(state.createMeetup()).toBe(true);
  expect(state.meetups).toHaveLength(1);
  expect(state.newMeetup.showProblems).toBe(false);
});

test("creation retains selected rules and resets draft defaults", function creationCB() {
  const state = { ...model, profile: { uid: "me", username: "Melvin" }, friends: [], meetups: [], newMeetup: { ...draft } };
  state.createMeetup();
  expect(state.meetups[0].graceMinutes).toBe(5);
  expect(state.meetups[0].slExcuse).toBe(false);
  expect(state.newMeetup.graceMinutes).toBe(0);
  expect(state.newMeetup.slExcuse).toBe(true);
});

test("the saved SL delay is at most an hour and locked after the check-in or the start", function lockedDelayCB() {
  vi.useFakeTimers({ now: START - 60000 });
  const meetup = {
    id: "m",
    liveEnabled: true,
    startTime: START,
    answers: { me: "join" },
    delays: { me: 8 },
    progress: {},
    reports: [],
  };
  const state = {
    ...model,
    now: START - 60000,
    profile: { uid: "me" },
    meetups: [meetup],
    plannedMeetupId: "m",
    nextTripPromiseState: { data: [{ delay: 0 }] },
  };
  state.checkIn("m");
  state.saveNextTripDelay();
  expect(state.meetups[0].delays.me).toBe(8);

  state.meetups = [meetup];
  state.nextTripPromiseState = { data: [{ delay: 75 }] };
  state.saveNextTripDelay();
  expect(state.meetups[0].delays.me).toBe(60); // an hour is the most that is excused

  state.meetups = [meetup];
  vi.setSystemTime(START);
  state.saveNextTripDelay();
  expect(state.meetups[0].delays.me).toBe(8);
});

test("answers and check-ins use the exact time, not the latest tick", function exactTimeCB() {
  vi.useFakeTimers({ now: START });
  const meetup = { id: "m", liveEnabled: true, startTime: START, answers: {}, delays: {}, progress: {} };
  const state = { ...model, now: START - 20000, profile: { uid: "me" }, meetups: [meetup] };
  state.answerInvite("m", "join");
  expect(state.meetups[0].answers.me).toBeUndefined();
  expect(state.now).toBe(START);

  const threeHours = 3 * 60 * 60 * 1000;
  state.meetups = [{ ...meetup, answers: { me: "join" } }];
  vi.setSystemTime(START + threeHours + 1);
  state.checkIn("m");
  expect(state.meetups[0].progress.me).toBeUndefined();
  vi.setSystemTime(START + threeHours);
  state.checkIn("m");
  expect(state.meetups[0].progress.me.arrivedAt).toBe(START + threeHours);
});

test("no trip is planned to a meetup I have checked in to", function arrivedCB() {
  vi.useFakeTimers({ now: START });
  const meetup = {
    id: "m", liveEnabled: true, startTime: START, coord: [59, 18], answers: { me: "join" }, progress: { me: { arrivedAt: START } },
  };
  const state = {
    ...model, now: START, profile: { uid: "me" }, meetups: [meetup], homeStop: { id: "stop" }, nextTripPromiseState: { data: [{}] },
  };
  state.planNextTrip();
  expect(state.nextTripPromiseState.promise).toBeNull();
});

test("a friend removed while the form was open is not invited", function removedFriendCB() {
  const friends = [{ uid: "a", username: "Anna" }];
  const state = { ...model, profile: { uid: "me", username: "Melvin" }, friends, meetups: [], newMeetup: { ...draft, invited: ["a", "gone"] } };
  state.createMeetup();
  expect(state.meetups[0].members).toEqual(["me", "a"]);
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
  vi.useFakeTimers({ now: START });
  const meetup = { id: "m", liveEnabled: true, startTime: START, answers: { me: "join" }, delays: {}, progress: {} };
  const state = {
    ...model,
    now: START,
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

test("errors from different sources don't clear each other", function clearErrorCB() {
  const state = { ...model };
  state.setSyncError("meetups", "disconnected");
  state.setSyncError("reputation", "could not save");
  state.clearSyncError("meetups");
  expect(state.syncErrors.meetups).toBeNull();
  expect(state.syncErrors.reputation).toBe("could not save");
});

test("checking in ends the trip, so nothing more is shared", function checkInEndsTripCB() {
  vi.useFakeTimers({ now: START });
  const meetup = { id: "m", liveEnabled: true, startTime: START, answers: { me: "join" }, delays: {}, progress: {} };
  const state = {
    ...model,
    now: START,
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

test("a late answer from SL does not give its delay to the following meetup", function followingMeetupCB() {
  vi.useFakeTimers({ now: START });
  const following = { id: "next", liveEnabled: true, startTime: START + 60000, answers: { me: "join" }, delays: {}, progress: {} };
  const state = {
    ...model, profile: { uid: "me" }, meetups: [following], plannedMeetupId: "first", nextTripPromiseState: { data: [{ delay: 17 }] },
  };
  state.saveNextTripDelay();
  expect(state.meetups[0].delays.me).toBeUndefined();
});

test("the check-in sends an SL delay that could not be saved again", function delayAgainCB() {
  vi.useFakeTimers({ now: START });
  const meetup = { id: "m", liveEnabled: true, startTime: START + 60000, answers: { me: "join" }, delays: {}, progress: {} };
  const state = {
    ...model, profile: { uid: "me" }, meetups: [meetup], plannedMeetupId: "m", nextTripPromiseState: { data: [{ delay: 15 }] },
  };
  state.saveNextTripDelay();
  state.meetups = [meetup]; // Firestore rejected the save
  state.checkIn("m");
  expect(state.meetups[0].delays.me).toBe(15);
});

describe("meetup chat", function meetupChatCB() {
  function chatModel() {
    const state = { ...model, profile: { uid: "me" }, currentMeetupId: "m", openChatIds: ["m"], syncErrors: { ...model.syncErrors } };
    state.meetups = [{ id: "m", startTime: Date.now() + DAY, members: ["me", "anna"], answers: { me: "join" }, names: {} }];
    return state;
  }

  test("a typed message is sent and the field is emptied", function typedCB() {
    const state = chatModel();
    state.setFeedText("  hej  ");
    state.sendFeedPost();
    expect(state.feedPostRequest).toMatchObject({ meetupId: "m", uid: "me", text: "hej" });
    expect(state.feedText).toBe("");
  });

  test("a quick message keeps what is typed, and the same one twice is sent twice", function quickCB() {
    const state = chatModel();
    state.setFeedText("half written");
    state.sendFeedPost("On my way");
    const first = state.feedPostRequest;
    state.sendFeedPost("On my way");
    expect(state.feedPostRequest).not.toBe(first);
    expect(state.feedText).toBe("half written");
  });

  test("nothing is sent when the text is empty or the chat is closed", function notSentCB() {
    const state = chatModel();
    state.sendFeedPost();
    state.sendFeedPost("   ");
    expect(state.feedPostRequest).toBe(null);
    state.meetups = [{ ...state.meetups[0], startTime: Date.now() - 2 * DAY }];
    state.sendFeedPost("late");
    expect(state.feedPostRequest).toBe(null);
  });

  function textCB(request) {
    return request.text;
  }

  test("every failed message is kept, also when I write or open something else", function failedCB() {
    const state = chatModel();
    state.sendFeedPost("one");
    const one = state.feedPostRequest;
    state.sendFeedPost("two");
    const two = state.feedPostRequest;
    state.setFeedText("three");
    state.feedPostFailed(one);
    state.setCurrentMeetupId("other");
    state.feedPostFailed(two);
    expect(state.failedFeedPosts.map(textCB)).toEqual(["one", "two"]);
    expect(state.feedText).toBe("");
  });

  test("a failed message can be sent again or removed", function retryCB() {
    const state = chatModel();
    state.sendFeedPost("one");
    state.feedPostFailed(state.feedPostRequest);
    state.sendFeedPost("two");
    state.feedPostFailed(state.feedPostRequest);

    const [one, two] = state.failedFeedPosts;
    state.retryFeedPost(one.id);
    expect(state.feedPostRequest).toMatchObject({ meetupId: "m", uid: "me", text: "one" });
    expect(state.failedFeedPosts).toEqual([two]);
    state.removeFailedFeedPost(two.id);
    expect(state.failedFeedPosts).toEqual([]);
  });

  test("a failed message stays when the chat has closed", function closedRetryCB() {
    const state = chatModel();
    state.sendFeedPost("one");
    const request = state.feedPostRequest;
    state.feedPostFailed(request);
    state.meetups = [{ ...state.meetups[0], startTime: Date.now() - 2 * DAY }];
    state.retryFeedPost(request.id);
    expect(state.feedPostRequest).toBe(request);
    expect(state.failedFeedPosts).toEqual([request]);
  });

  test("the text is cut at the limit and logging out clears the chat", function resetCB() {
    const state = chatModel();
    state.setFeedText("a".repeat(300));
    expect(state.feedText).toHaveLength(280);
    state.setMeetupFeed([{ id: "p" }], true);
    state.resetUserData();
    expect(state.openChatIds).toEqual([]);
    expect(state.meetupFeed).toEqual([]);
    expect(state.meetupFeedLoaded).toBe(false);
    expect(state.feedText).toBe("");
  });
});
