import { describe, test, expect } from "vitest";
import { arrivalStatus, arrivalRows, arrivalSummary } from "./LiveArrivalsModel";
import { reputationChange } from "./ReputationModel";

const MIN = 60 * 1000;
const START = new Date(2026, 11, 20, 18, 0).getTime();
const ON_TIME = START + 2 * MIN;
const NOW = START - 10 * MIN;

function meetupWith(progress, overrides) {
  return {
    startTime: START,
    graceMinutes: 2,
    liveEnabled: true,
    host: "anna",
    members: ["me", "anna", "erik", "olle"],
    answers: { me: "join", anna: "join", erik: "join", olle: "cant" },
    names: { me: "Fredrik", anna: "Anna" },
    reports: [],
    delays: { me: 5 },
    progress,
    ...overrides,
  };
}
function sharing(eta, extra) {
  return { eta, delay: 0, updatedAt: NOW, arrivedAt: null, ...extra };
}
function uidCB(row) {
  return row.uid;
}

describe("arrival status", function statusCB() {
  test("on time up to the end of the grace period, then late counted from there", function onTimeCB() {
    expect(arrivalStatus(meetupWith({ erik: sharing(ON_TIME) }), "erik", NOW)).toMatchObject({ key: "onTime", tone: "ok", label: "on time", time: "ETA 18:02" });
    expect(arrivalStatus(meetupWith({ erik: sharing(ON_TIME + 1) }), "erik", NOW)).toMatchObject({ key: "late", label: "about 1 min late" });
  });

  test("SL excuses the saved delay, and late is the same count before and after checking in", function excusedCB() {
    const meetup = meetupWith({ me: sharing(ON_TIME + 5 * MIN, { delay: 5 }) });
    expect(arrivalStatus(meetup, "me", NOW)).toMatchObject({ key: "excused", tone: "info", label: "excused by SL", detail: "SL excuses 5 min" });
    expect(arrivalStatus(meetupWith({ me: sharing(ON_TIME + 7 * MIN) }), "me", NOW)).toMatchObject({ key: "late", label: "about 7 min late" });
    expect(arrivalStatus(meetupWith({ me: sharing(0, { arrivedAt: ON_TIME + 7 * MIN }) }), "me", NOW)).toMatchObject({ key: "arrivedLate", label: "arrived 7 min late" });
  });

  test("no excuse when SL excuses are off, and the delay text says so", function noExcuseCB() {
    const meetup = meetupWith({ me: sharing(ON_TIME + 3 * MIN, { delay: 5 }) }, { slExcuse: false });
    expect(arrivalStatus(meetup, "me", NOW)).toMatchObject({ key: "late", detail: "SL +5 min, not excused here" });
  });

  test("without rep, late is shown but not in red", function noRepCB() {
    expect(arrivalStatus(meetupWith({ me: sharing(ON_TIME + 3 * MIN) }, { repOn: false }), "me", NOW)).toMatchObject({ key: "late", tone: "neutral" });
    const delayed = meetupWith({ me: sharing(ON_TIME, { delay: 5 }) }, { repOn: false, slExcuse: false });
    expect(arrivalStatus(delayed, "me", NOW).detail).toBe("SL +5 min");
  });

  test("a saved delay over 60 min only excuses 60", function capCB() {
    const meetup = meetupWith({ me: sharing(ON_TIME + 61 * MIN, { delay: 90 }) }, { delays: { me: 90 } });
    expect(arrivalStatus(meetup, "me", NOW)).toMatchObject({ key: "late", label: "about 61 min late", detail: "SL excuses 60 min" });
  });

  test("an ETA is out of date after 2 minutes, but an arrival never is", function staleCB() {
    expect(arrivalStatus(meetupWith({ erik: sharing(ON_TIME, { updatedAt: NOW - 2 * MIN }) }), "erik", NOW).key).toBe("onTime");
    expect(arrivalStatus(meetupWith({ erik: sharing(ON_TIME, { updatedAt: NOW - 2 * MIN - 1 }) }), "erik", NOW)).toMatchObject({ key: "stale", detail: "Updated 17:47" });
    expect(arrivalStatus(meetupWith({ erik: sharing(START, { updatedAt: NOW - 60 * MIN, arrivedAt: START }) }), "erik", NOW).key).toBe("arrived");
  });

  test("a passed ETA waits for the check-in, and no ETA means not sharing", function waitingCB() {
    expect(arrivalStatus(meetupWith({ erik: sharing(NOW - 1) }), "erik", NOW).key).toBe("awaiting");
    expect(arrivalStatus(meetupWith({ erik: sharing(NOW - 1, { updatedAt: NOW - 2 * MIN - 1 }) }), "erik", NOW).key).toBe("stale");
    expect(arrivalStatus(meetupWith({}), "erik", NOW)).toMatchObject({ key: "notSharing", time: "" });
  });

  test("once it's too late to check in on time, it says so", function missedCB() {
    expect(arrivalStatus(meetupWith({}), "erik", ON_TIME).key).toBe("notSharing");
    expect(arrivalStatus(meetupWith({}), "erik", ON_TIME + 1)).toMatchObject({ key: "missed", tone: "late", label: "not checked in" });
    expect(arrivalStatus(meetupWith({}), "me", ON_TIME + 5 * MIN).key).toBe("notSharing");
    expect(arrivalStatus(meetupWith({}), "me", ON_TIME + 5 * MIN + 1).key).toBe("missed");
  });

  test("someone still on the way keeps their ETA after the deadline", function lateTravellerCB() {
    const now = ON_TIME + 3 * MIN;
    const eta = ON_TIME + 10 * MIN;
    const fresh = meetupWith({ erik: sharing(eta, { updatedAt: now }) });
    expect(arrivalStatus(fresh, "erik", now)).toMatchObject({ key: "late", tone: "late", label: "about 10 min late", time: "ETA 18:12" });
    expect(arrivalStatus(meetupWith({ erik: sharing(eta) }), "erik", now)).toMatchObject({ key: "stale", time: "ETA 18:12" });
    expect(arrivalStatus(fresh, "erik", eta + 1)).toMatchObject({ key: "missed", label: "not checked in", time: "ETA 18:12" });
  });

  test("old meetups without saved delays or grace still work", function oldMeetupCB() {
    expect(arrivalStatus(meetupWith({ erik: sharing(START + MIN) }, { delays: undefined, graceMinutes: undefined }), "erik", NOW).key).toBe("late");
  });

  test("the pill after check-in always matches the rep you get", function parityCB() {
    const expected = { arrived: 1, arrivedExcused: 0, arrivedLate: -1 };
    const cases = [
      [ON_TIME, {}], [ON_TIME + 1, {}], [ON_TIME + 5 * MIN, {}], [ON_TIME + 5 * MIN + 1, {}],
      [ON_TIME + 60 * MIN, { delays: { me: 90 } }], [ON_TIME + 60 * MIN + 1, { delays: { me: 90 } }],
      [ON_TIME + 3 * MIN, { slExcuse: false }],
    ];
    for (const [arrivedAt, overrides] of cases) {
      const meetup = meetupWith({ me: sharing(arrivedAt, { arrivedAt }) }, { ...overrides, finishedAt: START + 3 * 60 * MIN });
      const status = arrivalStatus(meetup, "me", START + 4 * 60 * MIN);
      expect(reputationChange(meetup, START + 4 * 60 * MIN, "me")).toBe(expected[status.key]);
    }
  });
});

describe("arrival rows", function rowsCB() {
  test("only people going, arrived first, then by ETA, then not sharing", function orderCB() {
    const meetup = meetupWith({ me: sharing(ON_TIME), anna: sharing(0, { arrivedAt: START - MIN }), olle: sharing(0, { arrivedAt: START }) });
    const rows = arrivalRows(meetup, "me", NOW);
    expect(rows.map(uidCB)).toEqual(["anna", "me", "erik"]);
    expect(rows[0]).toMatchObject({ name: "Anna", isHost: true, isMe: false });
    expect(rows[1].isMe).toBe(true);
    expect(rows[2].name).toBe("Someone");
  });

  test("people who haven't started keep the meetup's order, and missing lists don't crash", function stableCB() {
    expect(arrivalRows(meetupWith({}), "me", NOW).map(uidCB)).toEqual(["me", "anna", "erik"]);
    expect(arrivalRows(meetupWith({}, { members: undefined, answers: undefined }), "me", NOW)).toEqual([]);
  });
});

describe("arrival summary", function summaryCB() {
  test("counts the same people as the list", function countCB() {
    expect(arrivalSummary(arrivalRows(meetupWith({}), "me", NOW), "planned")).toMatchObject({ text: "0/3 arrived", caption: "Getting ready" });
    const all = { me: sharing(0, { arrivedAt: START }), anna: sharing(0, { arrivedAt: START }), erik: sharing(0, { arrivedAt: START + 30 * MIN }) };
    expect(arrivalSummary(arrivalRows(meetupWith(all), "me", NOW), "live")).toMatchObject({ arrived: 3, total: 3, text: "3/3 arrived", caption: "Live now" });
    expect(arrivalSummary([], "live").text).toBe("Nobody's going yet");
  });
});

test("a recent GPS update is shown independently of an old SL estimate", () => {
  const meetup = meetupWith({ me: sharing(START, { updatedAt: NOW - 5 * MIN }) });
  const positions = [{ uid: "me", updatedAt: NOW }, { uid: "anna", updatedAt: NOW - 6 * MIN }];
  const rows = arrivalRows(meetup, "me", NOW, positions);
  expect(rows[0]).toMatchObject({ label: "Live location", time: "GPS 17:50", detail: "No current ETA" });
  expect(rows[1].label).toBe("not sharing ETA");
  expect(arrivalRows(meetup, "me", NOW)[0].label).toBe("ETA out of date");
});

test("GPS remains visible after the grace period without reviving an expired ETA", () => {
  const now = ON_TIME + MIN;
  const meetup = meetupWith({ erik: sharing(START, { updatedAt: NOW }) });
  const rows = arrivalRows(meetup, "me", now, ["anna", "erik"].map(uid => ({ uid, updatedAt: now })));
  for (const row of rows.filter(person => !person.isMe)) {
    expect(row).toMatchObject({ key: "missed", label: "not checked in", time: "", gps: "GPS 18:03" });
  }
});
