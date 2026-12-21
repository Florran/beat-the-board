import { test, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NavView } from "./NavView";

test("the avatar and username are one link to the You page", function profileLinkCB() {
  const html = renderToStaticMarkup(<NavView currentPath="/" username="Melvin" meetups={[]} />);
  const link = html.match(/<a class="row navProfile"[^>]*>.*?<\/a>/)[0];
  expect(link).toContain("href=\"#/you\"");
  expect(link).toContain(">ME<");
  expect(link).toContain(">Melvin<");
});
