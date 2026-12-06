import { describe, test, expect } from "vitest";
import { honorChange } from "./honor.js";

// A fixed "now" so the tests give the same result every time they run
const NOW = 1_000_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

// Builds a meetup that already happened, with no reports and no SL delay.
// Each test only overrides the properties it cares about.
function makeMeetup(overrides) {
  return { startTime: NOW - DAY, reports: [], slDelayed: false, ...overrides };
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
