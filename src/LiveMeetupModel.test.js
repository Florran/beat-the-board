import { describe, test, expect } from "vitest";
import { meetupPhase, participantStatus } from "./LiveMeetupModel";
import { upcomingMeetups, pastMeetups } from "./utilities";
import { reputationChange } from "./reputation";
import { model } from "./BtbModel";

const meetup = { liveEnabled: true, startTime: 1000, answers: { me: "join" }, progress: {}, reports: [], delays: {} };

describe("live meetups", () => {
  test("stays active after the start until the host finishes", () => {
    expect(meetupPhase(meetup, 500)).toBe("planned");
    expect(meetupPhase(meetup, 2000)).toBe("live");
    expect(upcomingMeetups([meetup], 2000, "me")).toHaveLength(1);
    expect(pastMeetups([meetup], 2000, "me")).toHaveLength(0);
    expect(reputationChange(meetup, 2000, "me")).toBe(0);
    expect(meetupPhase({ ...meetup, finishedAt: 1500 }, 2000)).toBe("finished");
  });

  test("keeps historical meetups in results", () => {
    expect(meetupPhase({ ...meetup, liveEnabled: undefined }, 2000)).toBe("finished");
  });

  test("does not claim arrival from an elapsed ETA", () => {
    const shared = { ...meetup, progress: { me: { eta: 1500, updatedAt: 1000 } } };
    expect(participantStatus(shared, "me", 2000)).toBe("Awaiting check-in");
    expect(participantStatus(shared, "me", 200000)).toBe("ETA out of date");
    shared.progress.me.arrivedAt = 2000;
    expect(participantStatus(shared, "me", 200000)).toBe("Arrived");
  });
});

test("check-in updates only the current participant and only the host can finish", () => {
  const other = { eta: 3000, updatedAt: 1000, arrivedAt: null };
  const state = { ...model, now: 2000, profile: { uid: "me" }, meetups: [{ ...meetup, id: "test", host: "other", progress: { other } }] };
  state.checkIn("test");
  expect(state.meetups[0].progress.me.arrivedAt).toBeTypeOf("number");
  expect(state.meetups[0].progress.other).toEqual(other);
  state.finishMeetup("test");
  expect(state.meetups[0].finishedAt).toBeUndefined();
  state.profile = { uid: "other" };
  state.finishMeetup("test");
  expect(state.meetups[0].finishedAt).toBeTypeOf("number");
});

test("a new next meetup stops the started trip, so its ETA is not shared any more", () => {
  const state = { ...model, startedTripMeetupId: "test", liveTrip: { meetupId: "test" } };
  state.resetRoute();
  expect(state.startedTripMeetupId).toBeNull();
  expect(state.liveTrip).toBeNull();
});
