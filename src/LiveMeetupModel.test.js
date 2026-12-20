import { describe, test, expect, vi, afterEach } from "vitest";
import { meetupPhase, participantStatus, participants, canCheckIn, canFinish, canCancel, canStartTrip, tripDisruption } from "./LiveMeetupModel";
import { upcomingMeetups, pastMeetups, pendingInvites, nextMeetup, sharedPositions, cancelledMeetups } from "./utilities";
import { reputationChange } from "./reputation";
import { model } from "./BtbModel";

const meetup = { liveEnabled: true, startTime: 1000, answers: { me: "join" }, progress: {}, reports: [], delays: {} };

afterEach(function realTimeCB() {
  vi.useRealTimers();
});

describe("live meetups", function liveMeetupsCB() {
  test("stays active after the start until the host finishes", function staysActiveCB() {
    expect(meetupPhase(meetup, 500)).toBe("planned");
    expect(meetupPhase(meetup, 2000)).toBe("live");
    expect(upcomingMeetups([meetup], 2000, "me")).toHaveLength(1);
    expect(pastMeetups([meetup], 2000, "me")).toHaveLength(0);
    expect(reputationChange(meetup, 2000, "me")).toBe(0);
    expect(meetupPhase({ ...meetup, finishedAt: 1500 }, 2000)).toBe("finished");
  });

  test("keeps historical meetups in results", function historicalCB() {
    expect(meetupPhase({ ...meetup, liveEnabled: undefined }, 2000)).toBe("finished");
  });

  test("does not claim arrival from an elapsed ETA", function elapsedEtaCB() {
    const shared = { ...meetup, progress: { me: { eta: 1500, updatedAt: 1000 } } };
    expect(participantStatus(shared, "me", 2000)).toBe("Awaiting check-in");
    expect(participantStatus(shared, "me", 200000)).toBe("ETA out of date");
    shared.progress.me.arrivedAt = 2000;
    expect(participantStatus(shared, "me", 200000)).toBe("Arrived");
  });
});

test("check-in updates only the current participant and only the host can finish", function ownCheckInCB() {
  vi.useFakeTimers({ now: 2000 });
  const other = { eta: 3000, updatedAt: 1000, arrivedAt: null };
  const state = { ...model, now: 2000, profile: { uid: "me" }, meetups: [{ ...meetup, id: "test", host: "other", members: ["me", "other"], progress: { other } }] };
  state.checkIn("test");
  expect(state.meetups[0].progress.me.arrivedAt).toBeTypeOf("number");
  expect(state.meetups[0].progress.other).toEqual(other);
  state.finishMeetup("test");
  expect(state.meetups[0].finishedAt).toBeUndefined();
  state.profile = { uid: "other" };
  state.finishMeetup("test");
  expect(state.meetups[0].finishedAt).toBeTypeOf("number");
});

test("a new next meetup stops the started trip, so its ETA is not shared any more", function stoppedTripCB() {
  const state = { ...model, startedTripMeetupId: "test", liveTrip: { meetupId: "test" } };
  state.resetRoute();
  expect(state.startedTripMeetupId).toBeNull();
  expect(state.liveTrip).toBeNull();
});

describe("time limits", function timeLimitsCB() {
  const MINUTE = 60 * 1000;
  const START = 600 * MINUTE;
  const arrived = { arrivedAt: START };

  function makeMeetup(overrides) {
    return { ...meetup, startTime: START, host: "host", members: ["host", "me"], answers: { host: "join", me: "join" }, ...overrides };
  }

  test("check-in opens 30 minutes before the start", function checkInCB() {
    expect(canCheckIn(makeMeetup({}), "me", START - 30 * MINUTE - 1)).toBe(false);
    expect(canCheckIn(makeMeetup({}), "me", START - 30 * MINUTE)).toBe(true);
    expect(canCheckIn(makeMeetup({ progress: { me: arrived } }), "me", START)).toBe(false);
  });

  test("a trip can be started from 2 hours before the start", function startTripCB() {
    expect(canStartTrip(makeMeetup({}), "me", START - 120 * MINUTE - 1)).toBe(false);
    expect(canStartTrip(makeMeetup({}), "me", START - 120 * MINUTE)).toBe(true);
    expect(canStartTrip(makeMeetup({ progress: { me: arrived } }), "me", START)).toBe(false);
  });

  test("the host can finish after the grace period, or when everyone is here", function finishCB() {
    const waiting = makeMeetup({ graceMinutes: 5 });
    expect(canFinish(waiting, "host", START + 5 * MINUTE)).toBe(false);
    expect(canFinish(waiting, "host", START + 5 * MINUTE + 1)).toBe(true);
    expect(canFinish(waiting, "me", START + 6 * MINUTE)).toBe(false);

    const everyoneHere = makeMeetup({ graceMinutes: 5, progress: { host: arrived, me: arrived } });
    expect(canFinish(everyoneHere, "host", START)).toBe(true);
    expect(canFinish(everyoneHere, "host", START - 1)).toBe(false);
  });

  test("starting a trip early does not make the meetup live", function earlyTripCB() {
    expect(meetupPhase(makeMeetup({ progress: { me: { eta: START } } }), START - 60 * MINUTE)).toBe("planned");
  });

  test("a meetup the host never finishes is over after 3 hours", function autoFinishCB() {
    expect(meetupPhase(makeMeetup({}), START + 180 * MINUTE)).toBe("live");
    expect(meetupPhase(makeMeetup({}), START + 180 * MINUTE + 1)).toBe("finished");
  });

  test("after checking in, the following meetup is next", function overlappingCB() {
    const first = makeMeetup({ id: "first" });
    const second = makeMeetup({ id: "second", startTime: START + 60 * MINUTE });
    const now = START + 30 * MINUTE;
    expect(nextMeetup([second, first], now, "me").id).toBe("first");
    expect(nextMeetup([second, { ...first, progress: { me: arrived } }], now, "me").id).toBe("second");
    expect(nextMeetup([{ ...first, progress: { me: arrived } }], now, "me").id).toBe("first");
  });

  test("an invite can't be answered after the start", function oldInviteCB() {
    const invite = makeMeetup({ id: "test", answers: { host: "join" } });
    expect(pendingInvites([invite], START - 1, "me")).toHaveLength(1);
    expect(pendingInvites([invite], START, "me")).toHaveLength(0);

    vi.useFakeTimers({ now: START });
    const state = { ...model, now: START, profile: { uid: "me" }, meetups: [invite] };
    state.answerInvite("test", "join");
    expect(state.meetups[0].answers.me).toBeUndefined();
  });
});

test("only members who joined are listed as participants", function participantsCB() {
  const invited = { ...meetup, members: ["me", "other"], names: { me: "Melvin", other: "Anna" } };
  expect(participants(invited, 500)).toEqual([{ uid: "me", name: "Melvin", progress: undefined, status: "Not sharing ETA" }]);
});

test("positions older than 10 minutes or from someone who left are not shown", function oldPositionsCB() {
  const minute = 60 * 1000;
  const entries = [
    { uid: "me", updatedAt: 10 * minute, eta: null },
    { uid: "other", updatedAt: 11 * minute, eta: 5 * minute },
    { uid: "gone", updatedAt: 20 * minute, eta: null },
  ];
  const named = { startTime: 2 * minute, names: { other: "Anna", gone: "Erik" }, answers: { me: "join", other: "join", gone: "cant" } };
  expect(sharedPositions(entries, named, "me", 20 * minute)).toEqual([{ ...entries[1], username: "Anna", late: 3 }]);
});

describe("cancelling and leaving", function exitCB() {
  const planned = { ...meetup, id: "m", host: "me", members: ["me", "you"], answers: { me: "join", you: "join" } };

  function stateFor(uid, now) {
    vi.useFakeTimers({ now });
    return { ...model, profile: { uid }, meetups: [planned], meetupToExit: "m" };
  }

  test("only the host can cancel, and only before the start", function whoAndWhenCB() {
    expect(canCancel(planned, "me", 999)).toBe(true);
    expect(canCancel(planned, "you", 999)).toBe(false);
    expect(canCancel(planned, "me", 1000)).toBe(false);

    for (const state of [stateFor("you", 999), stateFor("me", 1000)]) {
      state.cancelMeetup("m");
      expect(state.meetups[0].cancelledAt).toBeUndefined();
    }
  });

  test("a cancelled meetup is announced until its start and then past, gives no rep and can't be changed", function cancelledCB() {
    const state = stateFor("me", 900);
    state.cancelMeetup("m");
    const [cancelled] = state.meetups;

    expect(state.meetupToExit).toBeNull();
    expect(meetupPhase(cancelled, 5000)).toBe("cancelled");
    expect(upcomingMeetups([cancelled], 900, "me")).toHaveLength(0);
    expect(cancelledMeetups([cancelled], 900, "you")).toHaveLength(1);
    expect(cancelledMeetups([{ ...cancelled, answers: { you: "cant" } }], 900, "you")).toHaveLength(0);
    expect(pastMeetups([cancelled], 900, "me")).toHaveLength(0);
    expect(cancelledMeetups([cancelled], 1000, "me")).toHaveLength(0);
    expect(pastMeetups([cancelled], 1000, "me")).toHaveLength(1);
    expect(pendingInvites([{ ...cancelled, answers: {} }], 900, "me")).toHaveLength(0);
    expect(canCheckIn(cancelled, "me", 900)).toBe(false);
    expect(canFinish(cancelled, "me", 5000)).toBe(false);
    expect(reputationChange(cancelled, 5000, "me")).toBe(0);

    state.answerInvite("m", "cant");
    expect(state.meetups[0].answers.me).toBe("join");
  });

  test("a guest can leave before the start and join again with the code", function leaveCB() {
    const state = stateFor("you", 900);
    state.leaveMeetup("m");
    expect(state.meetups[0].answers).toEqual({ me: "join", you: "cant" });
    expect(upcomingMeetups(state.meetups, 900, "you")).toHaveLength(0);
    expect(reputationChange({ ...state.meetups[0], finishedAt: 2000 }, 5000, "me")).toBe(0);

    state.meetups = [{ ...state.meetups[0], id: "M" }];
    state.setJoinCodeText("m");
    state.joinMeetup();
    expect(state.joinCode).toBe("M"); // the persistence joins and says when it is saved
  });

  test("the message about leaving is only shown while it is true", function leaveMessageCB() {
    const state = stateFor("you", 900);
    state.leaveMeetup("m");
    expect(state.leaveMessage()).toMatchObject({ type: "success", text: expect.stringContaining("You left") });
    state.setUnsentMeetupIds(["m"]);
    expect(state.leaveMessage()).toMatchObject({ type: "pending", text: expect.stringContaining("Not sent yet") });

    const [left] = state.meetups;
    state.meetups = [{ ...left, cancelledAt: 950 }];
    expect(state.leaveMessage()).toBeNull();
    state.meetups = [planned]; // Firestore refused the answer
    expect(state.leaveMessage()).toBeNull();
    state.meetups = [left];
    state.answerInvite("m", "join");
    expect(state.leaveMessage()).toBeNull();
  });

  test("the code of a cancelled or joined meetup gives an error", function wrongCodeCB() {
    const state = stateFor("you", 900);
    for (const [changes, text] of [[{}, "already in"], [{ cancelledAt: 800 }, "cancelled"]]) {
      state.meetups = [{ ...planned, id: "M", ...changes }];
      state.joinCodeText = "m";
      state.joinMeetup();
      expect(state.joinMessage.text).toContain(text);
      expect(state.joinCode).toBeNull();
    }
  });

  test("the host can't leave, and nobody can after the start", function cantLeaveCB() {
    for (const [uid, now] of [["me", 900], ["you", 1000]]) {
      const state = stateFor(uid, now);
      state.leaveMeetup("m");
      expect(state.meetups[0].answers[uid]).toBe("join");
    }
  });
});

describe("SL delays on the planned trip", function disruptionCB() {
  const START = new Date(2026, 11, 20, 18, 45).getTime();
  const MIN = 60 * 1000;
  const live = { startTime: START, graceMinutes: 2, liveEnabled: true, answers: { me: "join", anna: "join" } };
  function at(minutes) {
    return new Date(START + minutes * MIN).toISOString();
  }
  function trip(arrivalMinutes, delay, lineDelay) {
    return {
      arrival: at(arrivalMinutes),
      delay,
      legs: [
        { kind: "walk", delay: 0, minutes: 3, from: { time: at(-30) }, to: { time: at(-27) } },
        { kind: "ride", name: "4", mode: "Buss", delay: 0, minutes: 12, from: { time: at(-27) }, to: { time: at(-15) } },
        { kind: "transfer", delay: 0, minutes: 2, from: { time: at(-15) }, to: { time: at(-13) } },
        { kind: "ride", name: "14", mode: "Tunnelbana", delay: lineDelay, minutes: 10, from: { time: at(-12) }, to: { time: at(arrivalMinutes - 2) } },
        { kind: "walk", delay: 0, minutes: 2, from: { time: at(arrivalMinutes - 2) }, to: { time: at(arrivalMinutes) } },
      ],
    };
  }

  test("no delay, no card", function noDelayCB() {
    expect(tripDisruption(trip(-2, 0, 0), live, "me")).toBe(null);
  });

  test("the headline is the delay of the arrival, the badge the most delayed line", function headlineCB() {
    const disruption = tripDisruption(trip(1, 3, 8), live, "me");
    expect(disruption.title).toBe("Arriving ~3 min late");
    expect(disruption.line.name).toBe("14");
    expect(disruption).toMatchObject({ outcome: "onTime", detail: "If you check in when you arrive: on time, within the grace period" });
  });

  test("a late departure that doesn't change the arrival", function lineOnlyCB() {
    expect(tripDisruption(trip(-5, 0, 4), live, "me")).toMatchObject({ title: "Departs ~4 min late", outcome: null, detail: "Your arrival is not affected" });
  });

  test("a transfer at risk shows even without any delay, and no arrival time", function transferCB() {
    const tight = trip(-5, 0, 0);
    tight.legs[1] = { ...tight.legs[1], to: { time: at(-13.5) } };
    expect(tripDisruption(tight, live, "me")).toMatchObject({ title: "Transfer at risk", arrival: null, outcome: null });
    expect(tripDisruption(trip(-5, 0, 0), live, "me")).toBe(null);
  });

  test("each kind of late says why", function reasonsCB() {
    expect(tripDisruption(trip(12, 4, 4), { ...live, delays: { me: 4 } }, "me").detail).toBe("If you check in when you arrive: about 6 min later than SL's delay explains");
    expect(tripDisruption(trip(8, 8, 8), { ...live, slExcuse: false }, "me").detail).toBe("If you check in when you arrive: late, and SL delays aren't excused in this meetup");
    expect(tripDisruption(trip(95, 90, 90), live, "me").detail).toBe("If you check in when you arrive: late. SL excuses at most 60 min");
  });

  test("no verdict when rep doesn't depend on the arrival", function noVerdictCB() {
    expect(tripDisruption(trip(20, 3, 3), { startTime: START }, "me")).toMatchObject({ outcome: null, detail: "If someone reports you late, SL excuses it" });
    expect(tripDisruption(trip(20, 3, 3), { ...live, repOn: false }, "me")).toMatchObject({ outcome: null, detail: "No rep on this meetup" });
    expect(tripDisruption(trip(20, 3, 3), { ...live, answers: { me: "join", anna: "cant" } }, "me")).toMatchObject({ outcome: null, detail: "No rep until someone else joins" });
  });

  test("the excuse is the delay saved on the meetup, which is what rep uses", function savedDelayCB() {
    expect(tripDisruption(trip(8, 8, 8), { ...live, delays: { me: 0 } }, "me").outcome).toBe("late");
    expect(tripDisruption(trip(8, 8, 8), { ...live, delays: { me: 8 } }, "me").outcome).toBe("excused");
  });

  test("a short walk between rides isn't rounded away", function shortWalkCB() {
    const tight = trip(-5, 0, 0);
    const second = 1000;
    tight.legs[1] = { ...tight.legs[1], to: { time: at(-15), plannedTime: at(-15) } };
    tight.legs[2] = { ...tight.legs[2], minutes: 1, from: { time: at(-15), plannedTime: at(-15) }, to: { time: new Date(START - 15 * MIN + 70 * second).toISOString(), plannedTime: new Date(START - 15 * MIN + 70 * second).toISOString() } };
    tight.legs[3] = { ...tight.legs[3], from: { time: new Date(START - 15 * MIN + 65 * second).toISOString() } };
    expect(tripDisruption(tight, live, "me")).toMatchObject({ title: "Transfer at risk" });
  });

  test("a late last ride shows even when SL has no estimate for the walk at the end", function lastWalkCB() {
    const late = trip(-3, 0, 0);
    late.legs[3] = { ...late.legs[3], to: { time: at(1), plannedTime: at(-5) } };
    late.legs[4] = { ...late.legs[4], minutes: 2, from: { time: at(-5), plannedTime: at(-5) }, to: { time: at(-3), plannedTime: at(-3) } };
    expect(tripDisruption(late, { ...live, delays: { me: 0 } }, "me")).toMatchObject({ title: "Arriving ~6 min late", outcome: "late" });
  });

  test("a broken arrival time shows no card", function brokenCB() {
    expect(tripDisruption({ ...trip(5, 5, 5), arrival: "soon" }, live, "me")).toBe(null);
  });

  test("the verdict matches the rep from planning the trip and checking in on arrival", function parityCB() {
    const expected = { onTime: 1, excused: 0, late: -1 };
    for (const slExcuse of [true, false]) {
      for (let delay = 1; delay <= 70; delay += 3) {
        for (let arrivalMinutes = -5; arrivalMinutes <= 80; arrivalMinutes += 1) {
          const planned = trip(arrivalMinutes, delay, delay);
          const state = {
            ...model,
            profile: { uid: "me" },
            now: START - 60 * MIN,
            tick: function keepTimeCB() {},
            meetups: [{ ...live, id: "m", slExcuse, members: ["me", "anna"], reports: [], delays: {}, progress: {}, names: {} }],
            nextTripPromiseState: { data: [planned] },
            chosenTripIndex: 0,
            plannedMeetupId: "m",
            updateMeetup: function updateCB(id, changes) {
              this.meetups = [{ ...this.meetups[0], ...changes }];
            },
          };
          state.saveNextTripDelay();
          const disruption = tripDisruption(planned, state.meetups[0], "me");
          const arrived = { ...state.meetups[0], finishedAt: START + 4 * 60 * MIN, progress: { me: { arrivedAt: START + arrivalMinutes * MIN } } };
          expect(reputationChange(arrived, START + 5 * 60 * MIN, "me")).toBe(expected[disruption.outcome]);
        }
      }
    }
  });
});
