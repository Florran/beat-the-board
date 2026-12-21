// @vitest-environment jsdom
import { act } from "react";
import { observable } from "mobx";
import { createRoot } from "react-dom/client";
import { expect, test, vi } from "vitest";
import { model } from "../BtbModel";
import { toDateInput } from "../utilities";
import { NewMeetup } from "./NewMeetupPresenter";

vi.mock("../views/PlaceMapView", () => ({ PlaceMapView: () => null }));

test("Create explains what is missing and stays on the page until it is fixed", () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  HTMLDialogElement.prototype.showModal = function showModalCB() { this.open = true; }; // missing in jsdom
  const state = observable({ ...model, profile: { uid: "me", username: "Me" } });
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  window.location.hash = "#/new";
  act(() => root.render(<NewMeetup model={state} />));
  const message = container.querySelector(".missingDetails");
  const create = container.querySelector("button[aria-disabled]");
  expect(message.open).toBe(false);
  expect(create.getAttribute("aria-disabled")).toBe("true");

  act(() => create.click());
  expect(message.open).toBe(true);
  expect(message.textContent).toContain("A location");
  expect(message.textContent).toContain("What you're going to do");
  expect(container.querySelector('[aria-label="Location"]').getAttribute("aria-invalid")).toBe("true");
  expect(window.location.hash).toBe("#/new");

  act(() => {
    state.setNewMeetupTitle("Fika");
    state.setNewMeetupDate(toDateInput(Date.now() + 2 * 24 * 60 * 60 * 1000));
  });
  expect(message.textContent).not.toContain("What you");
  act(() => state.chooseNewMeetupPlace({ id: "p", name: "Cafe", coord: [59, 18] }));
  expect(message.querySelectorAll("li")).toHaveLength(0);
  expect(create.getAttribute("aria-disabled")).toBe("false");

  act(() => create.click());
  expect(state.meetups).toHaveLength(1);
  expect(window.location.hash).toBe("#/");
  act(() => root.unmount());
});
