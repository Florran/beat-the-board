import { test, expect } from "vitest";
import { isCoord, isReadableUser, isReadableMeetup, repairedMeetup } from "./RemoteDataPersistence";

const meetup = {
  title: "Fika", place: "KTH", host: "a", startTime: 1000, members: ["a", "b"],
  names: { a: "Anna", b: "Bo" }, answers: { a: "join" }, reports: [], delays: {}, coord: [59, 18], icon: "coffee",
};

test("a meetup with the wrong types is left out", function brokenMeetupCB() {
  expect(isReadableMeetup(meetup)).toBe(true);
  for (const broken of [{ title: { x: 1 } }, { names: undefined }, { startTime: "soon" }, { members: "b" }, { members: ["a", { toString: 1 }] }, { answers: null }]) {
    expect(isReadableMeetup({ ...meetup, ...broken })).toBe(false);
  }
});

test("missing names and broken coordinates are repaired", function repairCB() {
  expect(repairedMeetup(meetup)).toEqual(meetup);
  const repaired = repairedMeetup({ ...meetup, names: { a: "Anna", b: { x: 1 } }, coord: ["59", 18], icon: { toString: 1 } });
  expect(repaired.names).toEqual({ a: "Anna", b: "Unknown" });
  expect(repaired.coord).toBeNull();
  expect(repaired.icon).toBe("calendar-days");
});

test("users need a name that can be shown", function brokenUserCB() {
  expect(isReadableUser({ username: "Anna" })).toBe(true);
  expect(isReadableUser({ username: { x: 1 } })).toBe(false);
  expect(isReadableUser({ username: "Anna", friendCode: {} })).toBe(false);
  expect(isReadableUser(null)).toBe(false);
});

test("a position needs two real numbers on the map", function coordCB() {
  expect(isCoord([59, 18])).toBe(true);
  expect(isCoord([NaN, 18])).toBe(false);
  expect(isCoord([59])).toBe(false);
  expect(isCoord([100, 200])).toBe(false);
});
