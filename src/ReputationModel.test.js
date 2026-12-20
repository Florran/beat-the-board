import { describe, test, expect } from "vitest";
import { meetupResults, reputationChange, totalReputation, onTimeStreak, titleProgress, punctualityStats } from "./ReputationModel";

// A fixed "now" so the tests give the same result every time they run
const NOW = 1_000_000_000_000;
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

// The user whose reputation we calculate in every test
const ME = "du";

// Builds a meetup that already happened, with no reports and no SL delay.
// Each test only overrides the properties it cares about.
function makeMeetup(overrides) {
  return { startTime: NOW - DAY, answers: { [ME]: "join", Moa: "join" }, reports: [], delays: {}, ...overrides };
}

// A live meetup that started a day ago and was finished an hour later, where Moa checked in on time.
// arrivedAfter is in minutes, null for no check-in
function makeLiveMeetup(arrivedAfter, overrides) {
  const start = NOW - DAY;
  const progress = { Moa: { arrivedAt: start } };
  if (arrivedAfter !== null) progress[ME] = { arrivedAt: start + arrivedAfter * MINUTE };
  return makeMeetup({ liveEnabled: true, finishedAt: start + 60 * MINUTE, progress, ...overrides });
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

describe("onTimeStreak", function onTimeStreakTestsCB() {
  const late = { reports: [report("Moa", ME)] };

  function daysAgo(days, overrides) {
    return makeMeetup({ startTime: NOW - days * DAY, ...overrides });
  }

  test("no meetups gives 0", function emptyStreakCB() {
    expect(onTimeStreak([], NOW, ME)).toBe(0);
  });

  test("counts back from the latest meetup to the last late one, in any list order", function untilLateCB() {
    const meetups = [daysAgo(4), daysAgo(1), daysAgo(3, late), daysAgo(2)];
    expect(onTimeStreak(meetups, NOW, ME)).toBe(2);
  });

  test("being late to the latest meetup resets it", function resetCB() {
    expect(onTimeStreak([daysAgo(2), daysAgo(1, late)], NOW, ME)).toBe(0);
  });

  test("excused, casual and unjoined meetups don't break it", function neutralCB() {
    const meetups = [
      daysAgo(5),
      daysAgo(4, { ...late, delays: { [ME]: 8 } }),
      daysAgo(3, { ...late, repOn: false }),
      daysAgo(2, { ...late, answers: { [ME]: "cant", Moa: "join" } }),
      daysAgo(1),
      daysAgo(-1),
    ];
    expect(onTimeStreak(meetups, NOW, ME)).toBe(2);
  });
});

describe("titleProgress", function titleProgressTestsCB() {
  test("a new user gets a fresh start", function newUserCB() {
    expect(titleProgress(0)).toEqual({ title: "Fresh start", next: "Regular", repLeft: 5, progress: 0 });
  });

  test("negative reputation has its own titles and a way back up", function negativeCB() {
    expect(titleProgress(-1)).toEqual({ title: "Running late", next: "Fresh start", repLeft: 1, progress: 0.8 });
    expect(titleProgress(-5)).toMatchObject({ title: "Running late", progress: 0 });
    expect(titleProgress(-6)).toMatchObject({ title: "Missed the train", next: "Running late", repLeft: 1 });
    expect(titleProgress(-16)).toMatchObject({ title: "Ghost", next: "Missed the train", repLeft: 1 });
  });

  test("nobody falls below the lowest title", function lowestCB() {
    expect(titleProgress(-70)).toEqual({ title: "Ghost", next: "Missed the train", repLeft: 55, progress: 0 });
  });

  test("a title is earned at its limit and the bar starts over", function limitCB() {
    expect(titleProgress(4)).toMatchObject({ title: "Fresh start", repLeft: 1, progress: 0.8 });
    expect(titleProgress(5)).toMatchObject({ title: "Regular", next: "Reliable", repLeft: 10, progress: 0 });
  });

  test("shows how far it is to Clockwork", function clockworkCB() {
    expect(titleProgress(92)).toEqual({ title: "On the dot", next: "Clockwork", repLeft: 8, progress: 0.8 });
  });

  test("the bar stays full after the last title", function lastTitleCB() {
    expect(titleProgress(120)).toEqual({ title: "Clockwork", next: null, repLeft: 0, progress: 1 });
  });
});

describe("punctualityStats", function punctualityStatsTestsCB() {
  test("has no percentage before the first counted meetup", function noMeetupsCB() {
    expect(punctualityStats([], NOW, ME)).toEqual({ onTimePercent: null, minutesEarly: 0 });
    expect(punctualityStats([makeLiveMeetup(-10, { repOn: false })], NOW, ME)).toEqual({ onTimePercent: null, minutesEarly: 0 });
  });

  test("counts on time, late and excused meetups", function percentCB() {
    const excused = makeLiveMeetup(8, { delays: { [ME]: 8 } });
    const meetups = [makeLiveMeetup(-10), makeLiveMeetup(0), makeLiveMeetup(20), excused];
    expect(punctualityStats(meetups, NOW, ME).onTimePercent).toBe(67);
  });

  test("adds up minutes before the start, being late takes nothing away", function earlyCB() {
    const meetups = [makeLiveMeetup(-10), makeLiveMeetup(-5.5), makeLiveMeetup(20), makeMeetup({})];
    expect(punctualityStats(meetups, NOW, ME).minutesEarly).toBe(15);
  });
});

describe("meetup rules", function meetupRulesCB() {
  test("check-in at the grace boundary counts as on time despite a report", function boundaryCB() {
    const meetup = makeLiveMeetup(5, { graceMinutes: 5, reports: [report("Moa", ME)] });
    expect(reputationChange(meetup, NOW, ME)).toBe(1);
  });

  test("check-in after the grace boundary is late without a report", function lateCheckInCB() {
    expect(reputationChange(makeLiveMeetup(5.01, { graceMinutes: 5 }), NOW, ME)).toBe(-1);
  });

  test("SL only excuses as many minutes as it was delayed", function excusedCheckInCB() {
    const rules = { graceMinutes: 5, delays: { [ME]: 8 } };
    expect(reputationChange(makeLiveMeetup(13, rules), NOW, ME)).toBe(0);
    expect(reputationChange(makeLiveMeetup(13.01, rules), NOW, ME)).toBe(-1);
    expect(reputationChange(makeLiveMeetup(45, { delays: { [ME]: 1 } }), NOW, ME)).toBe(-1);
  });

  test("SL excuse can be disabled", function disabledExcuseCB() {
    const rules = { slExcuse: false, delays: { [ME]: 8 } };
    expect(reputationChange(makeLiveMeetup(5, rules), NOW, ME)).toBe(-1);
    expect(reputationChange(makeMeetup({ ...rules, reports: [report("Moa", ME)] }), NOW, ME)).toBe(-1);
  });

  test("no check-in counts as late", function noCheckInCB() {
    expect(reputationChange(makeLiveMeetup(null, {}), NOW, ME)).toBe(-1);
    expect(reputationChange(makeLiveMeetup(null, { finishedAt: undefined, delays: { [ME]: 8 } }), NOW, ME)).toBe(-1);
  });

  test("nobody loses rep when nobody checked in", function nobodyCheckedInCB() {
    const onTheWay = { eta: NOW, updatedAt: NOW, arrivedAt: null };
    expect(reputationChange(makeLiveMeetup(null, { progress: {} }), NOW, ME)).toBe(0);
    expect(reputationChange(makeLiveMeetup(null, { progress: { [ME]: onTheWay } }), NOW, ME)).toBe(0);
    expect(reputationChange(makeLiveMeetup(null, { progress: {}, finishedAt: undefined }), NOW, ME)).toBe(0);
  });

  test("finishing while my SL delay still excuses me gives 0", function finishedEarlyCB() {
    const meetup = makeLiveMeetup(null, { finishedAt: NOW - DAY + 5 * MINUTE, delays: { [ME]: 8 } });
    expect(reputationChange(meetup, NOW, ME)).toBe(0);
  });

  test("the host can't give me -1 by finishing before the grace period is over", function finishedInGraceCB() {
    const start = NOW - DAY;
    expect(reputationChange(makeLiveMeetup(null, { graceMinutes: 5, finishedAt: start }), NOW, ME)).toBe(0);
    expect(reputationChange(makeLiveMeetup(null, { graceMinutes: 5, finishedAt: start + 5 * MINUTE + 1 }), NOW, ME)).toBe(-1);
  });

  test("someone who checked in and then left doesn't count as a check-in", function leftAfterCheckInCB() {
    const meetup = makeLiveMeetup(null, { answers: { [ME]: "join", Erik: "join", Moa: "cant" } });
    expect(reputationChange(meetup, NOW, ME)).toBe(0);
    expect(reputationChange(meetup, NOW, "Erik")).toBe(0);
  });

  test("a meetup nobody else joined gives 0", function aloneCB() {
    expect(reputationChange(makeLiveMeetup(0, { answers: { [ME]: "join", Moa: "cant" } }), NOW, ME)).toBe(0);
  });
});

describe("meetupResults", function resultsCB() {
  const start = NOW - DAY;
  const group = {
    members: ["missing", ME, "Moa", "left", "guest"],
    names: { missing: "Max", [ME]: "Sam", Moa: "Moa", left: "Lee", guest: "Sam" },
    answers: { missing: "join", [ME]: "join", Moa: "join", left: "cant", guest: "join" },
    graceMinutes: 2,
    delays: { [ME]: 6 },
    progress: {
      left: { arrivedAt: start - 10 * MINUTE },
      guest: { arrivedAt: start - MINUTE },
      Moa: { arrivedAt: start + 2 * MINUTE },
      [ME]: { arrivedAt: start + 8 * MINUTE },
    },
  };

  test("ranks joined users by check-in, distinguishes grace and SL, and leaves no-shows unranked", function orderCB() {
    const rows = meetupResults(makeLiveMeetup(null, group), NOW);
    expect(rows).toMatchObject([
      { uid: "guest", place: 1, rep: 1 },
      { uid: "Moa", place: 2, rep: 1, withinGrace: true },
      { uid: ME, place: 3, rep: 0, slExcused: true },
      { uid: "missing", place: null, arrivedAt: null, rep: -1 },
    ]);
  });

  test("ties share a place even when rep is off", function tieCB() {
    const progress = { ...group.progress, Moa: group.progress.guest };
    const rows = meetupResults(makeLiveMeetup(null, { ...group, progress, repOn: false }), NOW);
    expect(rows.map(row => row.place)).toEqual([1, 1, 3, null]);
    expect(rows.every(row => row.rep === 0 && !row.slExcused)).toBe(true);
  });

  test("no check-ins means no places and no SL credits", function emptyCB() {
    const rows = meetupResults(makeLiveMeetup(null, { ...group, progress: {} }), NOW);
    expect(rows.every(row => row.place === null && row.rep === 0 && !row.slExcused)).toBe(true);
  });

  test("older meetups keep report-based scores without inventing arrival times", function reportsCB() {
    const rows = meetupResults(makeMeetup({ ...group, reports: [report(ME, "Moa")] }), NOW);
    expect(rows.every(row => row.place === null && row.arrivedAt === null)).toBe(true);
    expect(rows.find(row => row.uid === "Moa").rep).toBe(-1);
  });
});
