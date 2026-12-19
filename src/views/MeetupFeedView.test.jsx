import { test, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeetupFeedView } from "./MeetupFeedView";

const message = { id: "a", name: "You", text: "On the bus", time: "", pending: true };

function render(props) {
  return renderToStaticMarkup(
    <MeetupFeedView items={[]} failed={[]} quickMessages={[]} text="" saved={true} open={true} loading={false} {...props} />
  );
}

test("a message sent before the chat has loaded is shown instead of the loading", function offlineCB() {
  expect(render({ loading: true })).toContain("loader");
  const html = render({ loading: true, items: [message] });
  expect(html).toContain("On the bus");
  expect(html).toContain("Sending…");
  expect(html).not.toContain("loader");
});

test("a disconnected chat shows the error and no endless loading", function disconnectedCB() {
  const html = render({ loading: true, error: "The chat is disconnected" });
  expect(html).toContain("The chat is disconnected");
  expect(html).not.toContain("loader");
  expect(html).not.toContain("No messages yet");
});

test("the message list is there before the first message", function logCB() {
  const html = render();
  expect(html).toContain("role=\"log\"");
  expect(html).toContain("No messages yet");
});

test("a failed message can be sent again only when the chat can send", function failedCB() {
  const failed = [{ id: 1, text: "Late" }];
  expect(render({ failed, canRetry: true })).toContain("Try again");
  const closed = render({ failed, canRetry: false });
  expect(closed).toContain("Late");
  expect(closed).not.toContain("Try again");
  expect(closed).toContain("Remove");
});

test("there is nothing to write in before the meetup is saved", function unsavedCB() {
  const html = render({ saved: false });
  expect(html).toContain("The chat opens when the meetup is saved");
  expect(html).not.toContain("<form");
});

test("Send is never disabled for real, so it keeps the keyboard focus", function sendFocusCB() {
  expect(render({ canSend: false })).toMatch(/aria-disabled="true"[^>]*>Send/);
  expect(render({ canSend: false })).not.toContain("disabled=\"\"");
});
