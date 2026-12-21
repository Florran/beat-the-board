import { expect, test, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { model } from "../BtbModel";
import { Sharing } from "./SharingPresenter";
import { Route } from "./RoutePresenter";
import { Meetup } from "./MeetupPresenter";

vi.mock("../views/MapView", () => ({ MapView: () => null }));

test("a manual trip keeps its destination and Stop visible while viewing another map", () => {
  const state = {
    ...model, profile: { uid: "me" }, now: 100, historyReady: true, autoShareLocation: true,
    startedTripMeetupId: "a", currentPath: "/meetup", currentMeetupId: "b", myLocation: [59, 18],
    meetups: ["a", "b"].map(id => ({
      id, title: "Meetup " + id, coord: [59, 18], startTime: 500, liveEnabled: true, answers: { me: "join" },
    })),
  };
  const markup = renderToStaticMarkup(<Sharing model={state} meetupId="b" />);
  expect(markup).toContain("Meetup a");
  expect(markup).toContain("Stop");
  expect(markup).not.toContain("Meetup b");
  state.stopSharing();
  expect(state.sharingMeetupId()).toBeNull();
});

test("Route shows stale or failed SL updates instead of promising a current ETA", () => {
  const trip = { departure: 100, legs: [{ kind: "walk", from: { time: 100 }, to: { time: 200 } }] };
  const state = {
    ...model, profile: { uid: "me" }, now: 150000, startedTripMeetupId: "a",
    nextTripPromiseState: { data: [trip] },
    meetups: [{
      id: "a", startTime: 300000, liveEnabled: true, answers: { me: "join" },
      progress: { me: { updatedAt: 100, eta: 290000 } },
    }],
  };
  function render() {
    return renderToStaticMarkup(<Route model={state} />);
  }
  expect(render()).toContain("No current ETA");
  expect(render()).not.toContain("Your ETA is being shared");
  state.meetups[0].progress.me.updatedAt = state.now;
  expect(render()).toContain("Your ETA is being shared");
  state.liveEtaError = "SL refresh failed";
  expect(render()).toContain("SL refresh failed");
  expect(render()).not.toContain("Your ETA is being shared");
});

test("a started trip and its SL error show on its own meetup, not on the next one", () => {
  const trip = { departure: 100, legs: [{ kind: "ride", line: "17", from: { name: "Old", time: 100 }, to: { name: "Goal", time: 200 } }] };
  const state = {
    ...model, profile: { uid: "me" }, now: 100, historyReady: true, currentPath: "/meetup", currentMeetupId: "later",
    startedTripMeetupId: "later", liveTrip: { meetupId: "later", uid: "me", trip }, liveEtaError: "SL refresh failed",
    plannedMeetupId: "early", nextTripPromiseState: { data: [] },
    meetups: ["early", "later"].map((id, i) => ({
      id, title: id, host: "me", members: ["me"], names: { me: "Me" }, startTime: 300000 * (i + 1), liveEnabled: true,
      answers: { me: "join" }, delays: {}, progress: {}, reports: [],
    })),
  };
  const later = renderToStaticMarkup(<Meetup model={state} />);
  expect(later).toContain("SL refresh failed");
  expect(later).toContain("Your trip");
  expect(later).not.toContain("See route"); // the route page is for the next meetup
  expect(renderToStaticMarkup(<Route model={state} />)).not.toContain("SL refresh failed");
  state.currentMeetupId = "early";
  expect(renderToStaticMarkup(<Meetup model={state} />)).not.toContain("SL refresh failed");
});
