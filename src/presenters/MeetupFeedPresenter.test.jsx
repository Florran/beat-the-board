import { test, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeetupFeed } from "./MeetupFeedPresenter";
import { model } from "../BtbModel";

function meetup(id) {
  return { id, startTime: Date.now() + 60 * 60 * 1000, members: ["me"], answers: { me: "join" }, names: {} };
}

function render(changes) {
  const state = {
    ...model, profile: { uid: "me" }, currentMeetupId: "a", openChatIds: ["a", "b"], meetups: [meetup("a"), meetup("b")],
    failedFeedPosts: [{ id: 1, meetupId: "a", uid: "me", text: "Lost message" }], ...changes,
  };
  return renderToStaticMarkup(<MeetupFeed model={state} />);
}

test("a failed message is only shown in the chat it was written in", function ownChatCB() {
  expect(render()).toContain("Lost message");
  expect(render()).toContain("Try again");
  expect(render({ currentMeetupId: "b" })).not.toContain("Lost message");
});

test("someone who has left does not see the chat", function leftCB() {
  expect(render({ meetups: [{ ...meetup("a"), answers: { me: "cant" } }] })).toBe("");
});

test("a disconnected chat offers neither quick messages nor a new try", function disconnectedCB() {
  const html = render({ syncErrors: { ...model.syncErrors, feedListener: "Disconnected" } });
  expect(html).toContain("Lost message");
  expect(html).not.toContain("On my way");
  expect(html).not.toContain("Try again");
});
