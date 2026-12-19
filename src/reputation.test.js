import { describe, test, expect } from "vitest";
import { reputationChange, totalReputation } from "./reputation.js";

// A fixed "now" so the tests give the same result every time they run
const NOW = 1_000_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

// The user whose reputation we calculate in every test
const ME = "du";

// Builds a meetup that already happened, with no reports and no SL delay.
// Each test only overrides the properties it cares about.
function makeMeetup(overrides) {
  return { startTime: NOW - DAY, answers: { [ME]: "join" }, reports: [], delays: {}, ...overrides };
}

// Builds a report: `from` says that `about` was late
function report(from, about) {
  return { from, about };
}

describe("reputationChange", function reputationChangeTestsCB() {
  test("meetup that hasn't happened yet gives 0", function futureMeetupCB() {
    const meetup = makeMeetup({ startTime: NOW + DAY });
    expect(reputationChange(meetup, NOW, ME)).toBe(0);
  });

  test("on time (nobody reported) gives +1", function onTimeCB() {
    const meetup = makeMeetup({});
    expect(reputationChange(meetup, NOW, ME)).toBe(1);
  });

  test("rep turned off gives 0 even if reported late", function repOffCB() {
    const meetup = makeMeetup({ repOn: false, reports: [report("Moa", ME)] });
    expect(reputationChange(meetup, NOW, ME)).toBe(0);
  });

  test("rep turned off gives 0 even if on time", function repOffOnTimeCB() {
    const meetup = makeMeetup({ repOn: false });
    expect(reputationChange(meetup, NOW, ME)).toBe(0);
  });

  test("reported late gives -1", function reportedLateCB() {
    const meetup = makeMeetup({ reports: [report("Moa", ME)] });
    expect(reputationChange(meetup, NOW, ME)).toBe(-1);
  });

  test("several reports still give -1", function severalReportsCB() {
    const meetup = makeMeetup({ reports: [report("Moa", ME), report("Erik", ME)] });
    expect(reputationChange(meetup, NOW, ME)).toBe(-1);
  });

  test("reports about someone else don't count", function otherUserReportedCB() {
    const meetup = makeMeetup({ reports: [report("Moa", "Erik")] });
    expect(reputationChange(meetup, NOW, ME)).toBe(1);
  });

  test("reported late but SL was delayed gives 0", function slExcuseCB() {
    const meetup = makeMeetup({ reports: [report("Erik", ME)], delays: { [ME]: 8 } });
    expect(reputationChange(meetup, NOW, ME)).toBe(0);
  });

  test("someone else's SL delay doesn't excuse me", function otherUserDelayedCB() {
    const meetup = makeMeetup({ reports: [report("Moa", ME)], delays: { Erik: 8 } });
    expect(reputationChange(meetup, NOW, ME)).toBe(-1);
  });

  test("SL delayed but nobody reported still gives +1", function slDelayOnTimeCB() {
    const meetup = makeMeetup({ delays: { [ME]: 8 } });
    expect(reputationChange(meetup, NOW, ME)).toBe(1);
  });
});

describe("totalReputation", function totalReputationTestsCB() {
  test("no meetups gives 0", function emptyListCB() {
    expect(totalReputation([], NOW, ME)).toBe(0);
  });

  test("adds up reputation from joined meetups", function sumJoinedCB() {
    const meetups = [
      makeMeetup({}),                                                 // on time   -> +1
      makeMeetup({ reports: [report("Moa", "Erik")] }),               // not me    -> +1
      makeMeetup({ reports: [report("Moa", ME)] }),                   // late      -> -1
      makeMeetup({ reports: [report("Erik", ME)], delays: { [ME]: 8 } }), // SL excuse -> 0
      makeMeetup({ startTime: NOW + DAY }),                           // future    -> 0
    ];
    expect(totalReputation(meetups, NOW, ME)).toBe(1);
  });

  test("meetups not joined don't count", function notJoinedCB() {
    const meetups = [
      makeMeetup({ answers: { [ME]: "maybe" } }),
      makeMeetup({ answers: { [ME]: "cant" }, reports: [report("Moa", ME)] }),
      makeMeetup({ answers: {} }),
    ];
    expect(totalReputation(meetups, NOW, ME)).toBe(0);
  });
});

describe("meetup rules", function meetupRulesCB() {
  test("check-in at the grace boundary counts as on time despite a report", function boundaryCB() {
    const meetup = makeMeetup({ graceMinutes: 5, progress: { [ME]: { arrivedAt: NOW - DAY + 300000 } }, reports: [report("Moa", ME)] });
    expect(reputationChange(meetup, NOW, ME)).toBe(1);
  });
  test("check-in after the grace boundary is late without a report", function lateCheckInCB() {
    const meetup = makeMeetup({ graceMinutes: 5, progress: { [ME]: { arrivedAt: NOW - DAY + 300001 } } });
    expect(reputationChange(meetup, NOW, ME)).toBe(-1);
  });
  test("SL excuse can be disabled", function disabledExcuseCB() {
    const meetup = makeMeetup({ slExcuse: false, reports: [report("Moa", ME)], delays: { [ME]: 8 } });
    expect(reputationChange(meetup, NOW, ME)).toBe(-1);
  });
  test("late check-in is excused by SL when enabled", function excusedCheckInCB() {
    const meetup = makeMeetup({ slExcuse: true, progress: { [ME]: { arrivedAt: NOW - DAY + 600000 } }, delays: { [ME]: 8 } });
    expect(reputationChange(meetup, NOW, ME)).toBe(0);
  });
});
