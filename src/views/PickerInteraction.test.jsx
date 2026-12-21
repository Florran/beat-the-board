// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DatePickerView } from "./DatePickerView";
import { TimePickerView } from "./TimePickerView";

let root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom has dialog elements but no modal API.
  HTMLDialogElement.prototype.showModal = function showModal() { this.open = true; };
  HTMLDialogElement.prototype.close = function close() { this.open = false; };
  root = createRoot(document.body);
});
afterEach(() => {
  act(() => root.unmount());
  delete HTMLDialogElement.prototype.showModal;
  delete HTMLDialogElement.prototype.close;
  vi.unstubAllGlobals();
});

function click(selector) {
  act(() => document.querySelector(selector).click());
}

test("calendar discards cancelled changes, then saves a selected day across New Year", () => {
  const change = vi.fn();
  act(() => root.render(<DatePickerView date="2028-12-31" today="2028-12-31" onDateChange={change} />));
  click(".meetupDate");
  click('[aria-label="Next month"]');
  click('[value="2029-01-02"]');
  click(".btn.light");
  expect(change).not.toHaveBeenCalled();
  click(".meetupDate");
  expect(document.querySelector("input:checked").value).toBe("2028-12-31");
  click('[aria-label="Next month"]');
  click('[value="2029-01-01"]');
  click('[type="submit"]');
  expect(change).toHaveBeenCalledWith("2029-01-01");
  expect(document.querySelector("dialog").open).toBe(false);
});

test("time arrows wrap and announce, Cancel resets, invalid times cannot be saved", () => {
  const change = vi.fn();
  act(() => root.render(<TimePickerView time="23:59" onTimeChange={change} />));
  click(".meetupTime");
  click('[aria-label="Increase hours"]');
  click('[aria-label="Increase minutes"]');
  expect(document.querySelector('[role="status"]').textContent).toBe("00:00");
  click(".btn.light");
  click(".meetupTime");
  const { hours, minutes } = document.querySelector("form").elements;
  expect(hours.value + ":" + minutes.value).toBe("23:59");
  hours.value = "24";
  minutes.value = "60";
  click('[type="submit"]');
  expect(change).not.toHaveBeenCalled();
  expect(document.querySelector("dialog").open).toBe(true);
  hours.value = "7";
  minutes.value = "5";
  click('[type="submit"]');
  expect(change).toHaveBeenCalledWith("07:05");
});
