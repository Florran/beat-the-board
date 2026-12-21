import { afterEach, expect, test, vi } from "vitest";
import { observable, reaction, runInAction } from "mobx";
import { model } from "./BtbModel";
import { connectLocationWatch, scheduleLocationSharing } from "./locationService";

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test("the start timer follows rescheduling and wakes the model exactly at the new start", () => {
  vi.useFakeTimers();
  vi.setSystemTime(1000);
  const state = observable({
    ...model, now: 1000, profile: { uid: "me" }, historyReady: true, autoShareLocation: true,
    meetups: [{ id: "m", startTime: 2000, liveEnabled: true, answers: { me: "join" } }],
  });
  scheduleLocationSharing(state, reaction);
  runInAction(() => { state.meetups[0].startTime = 3000; });
  vi.advanceTimersByTime(1999);
  expect(state.now).toBe(1000);
  expect(state.sharingMeetupId()).toBeNull();
  vi.advanceTimersByTime(1);
  expect(state.sharingMeetupId()).toBe("m");
});

test.each(["/meetup", "/route"])("opening %s requests GPS before start without an SL trip", path => {
  const watchPosition = vi.fn(() => 42);
  const clearWatch = vi.fn();
  vi.stubGlobal("navigator", { geolocation: { watchPosition, clearWatch } });
  const state = observable({
    ...model, now: 1000, profile: { uid: "me" }, historyReady: true, autoShareLocation: true,
    meetups: [{ id: "m", coord: [59, 18], startTime: 2000, liveEnabled: true, answers: { me: "join" } }],
  });
  connectLocationWatch(state, reaction);
  state.setCurrentMeetupId("m");
  expect(watchPosition).not.toHaveBeenCalled();
  state.setCurrentPath(path);
  expect(watchPosition).toHaveBeenCalledOnce();
  expect(state.sharingMeetupId()).toBe("m");
  watchPosition.mock.calls[0][0]({ coords: { latitude: 58, longitude: 15 } });
  expect(state.myLocation).toEqual([58, 15]);
  expect(state.myEta()).toBeNull();
  state.setCurrentPath("/");
  expect(clearWatch).toHaveBeenCalledWith(42);
  expect(state.sharingMeetupId()).toBeNull();
  state.setCurrentPath(path);
  state.stopSharing();
  state.setCurrentPath("/");
  state.setCurrentPath(path);
  expect(watchPosition).toHaveBeenCalledTimes(2);
  expect(state.sharingMeetupId()).toBeNull();
});

test("only the selected joined map shares and an opt-out blocks it", () => {
  const state = observable({
    ...model, now: 1000, profile: { uid: "me" }, historyReady: true, autoShareLocation: true,
    currentPath: "/meetup",
    meetups: ["first", "second", "maybe"].map((id, i) => ({
      id, coord: [59, 18], startTime: 2000 + i, liveEnabled: true, answers: { me: id === "maybe" ? "maybe" : "join" },
    })),
  });
  expect(state.sharingMeetupId()).toBeNull();
  state.setCurrentMeetupId("maybe");
  expect(state.sharingMeetupId()).toBeNull();
  state.setCurrentMeetupId("second");
  expect(state.sharingMeetupId()).toBe("second");
  state.setAutoShareLocation(false);
  expect(state.sharingMeetupId()).toBeNull();
});
