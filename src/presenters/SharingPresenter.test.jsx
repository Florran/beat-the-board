import { expect, test, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { model } from "../BtbModel";
import { Sharing } from "./SharingPresenter";
import { Route } from "./RoutePresenter";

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
