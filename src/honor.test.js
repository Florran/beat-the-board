import { describe, test, expect } from "vitest";
import { honorChange, totalHonor } from "./honor.js";

// A fixed "now" so the tests give the same result every time they run
const NOW = 1_000_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

// Builds a meetup that already happened, with no reports and no SL delay.
// Each test only overrides the properties it cares about.
function makeMeetup(overrides) {
  return { startTime: NOW - DAY, myAnswer: "join", reports: [], slDelayed: false, ...overrides };
}

describe("honorChange", function honorChangeTestsCB() {
  test("meetup that hasn't happened yet gives 0", function futureMeetupCB() {
    const meetup = makeMeetup({ startTime: NOW + DAY });
    expect(honorChange(meetup, NOW)).toBe(0);
  });

  test("on time (nobody reported) gives +1", function onTimeCB() {
    const meetup = makeMeetup({});
    expect(honorChange(meetup, NOW)).toBe(1);
  });

  test("reported late gives -1", function reportedLateCB() {
    const meetup = makeMeetup({ reports: ["Moa"] });
    expect(honorChange(meetup, NOW)).toBe(-1);
  });

  test("several reports still give -1", function severalReportsCB() {
    const meetup = makeMeetup({ reports: ["Moa", "Erik"] });
    expect(honorChange(meetup, NOW)).toBe(-1);
  });

  test("reported late but SL was delayed gives 0", function slExcuseCB() {
    const meetup = makeMeetup({ reports: ["Erik"], slDelayed: true });
    expect(honorChange(meetup, NOW)).toBe(0);
  });

  test("SL delayed but nobody reported still gives +1", function slDelayOnTimeCB() {
    const meetup = makeMeetup({ slDelayed: true });
    expect(honorChange(meetup, NOW)).toBe(1);
  });
});

describe("totalHonor", function totalHonorTestsCB() {
  test("no meetups gives 0", function emptyListCB() {
    expect(totalHonor([], NOW)).toBe(0);
  });

  test("adds up honor from joined meetups", function sumJoinedCB() {
    const meetups = [
      makeMeetup({}),                                    // on time  -> +1
      makeMeetup({}),                                    // on time  -> +1
      makeMeetup({ reports: ["Moa"] }),                  // late     -> -1
      makeMeetup({ reports: ["Erik"], slDelayed: true }), // SL excuse -> 0
      makeMeetup({ startTime: NOW + DAY }),              // future   -> 0
    ];
    expect(totalHonor(meetups, NOW)).toBe(1);
  });

  test("meetups not joined don't count", function notJoinedCB() {
    const meetups = [
      makeMeetup({ myAnswer: "maybe" }),
      makeMeetup({ myAnswer: "cant", reports: ["Moa"] }),
      makeMeetup({ myAnswer: null }),
    ];
    expect(totalHonor(meetups, NOW)).toBe(0);
  });
});
