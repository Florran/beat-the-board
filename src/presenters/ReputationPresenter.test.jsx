import { test, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Reputation } from "./ReputationPresenter";
import { model } from "../BtbModel";

test("unknown history is different from confirmed zero, even across sign-ins", function historyCB() {
  const state = { ...model, profile: { uid: "me" }, syncErrors: {} };
  function card() {
    return renderToStaticMarkup(<Reputation model={state} />);
  }

  state.setPersistedMeetups([], false);
  expect(card()).toContain("Loading reputation");
  expect(card()).not.toContain("Fresh start");
  state.syncErrors.meetupsListener = "Disconnected";
  expect(card()).toContain("Reputation unavailable");

  state.syncErrors.meetupsListener = null;
  state.setPersistedMeetups([], true);
  expect(card()).toContain("Fresh start");
  state.setPersistedMeetups([], false);
  expect(card()).toContain("Fresh start");

  state.resetUserData();
  state.profile = { uid: "other" };
  expect(card()).toContain("Loading reputation");
});
