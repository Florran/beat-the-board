import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DatePickerView } from "./DatePickerView";

test("February 2028 starts on Tuesday, includes leap day and disables past dates", () => {
  const html = renderToStaticMarkup(<DatePickerView today="2028-02-02" date="2028-02-29" />);
  expect(html).toContain("grid-column-start:2");
  expect(html.match(/type="radio"/g)).toHaveLength(29);
  expect(html).toMatch(/aria-label="2028-02-01"[^>]*disabled/);
  expect(html).toMatch(/aria-label="2028-02-02"[^>]*aria-current="date"/);
  expect(html).toMatch(/aria-label="2028-02-29"[^>]*checked/);
});

test("a Monday starts in the first column and previous months remain available after New Year", () => {
  const html = renderToStaticMarkup(<DatePickerView today="2028-12-31" date="2029-01-01" />);
  expect(html).toContain("grid-column-start:1");
  expect(html).not.toMatch(/aria-label="Previous month"[^>]*disabled/);
});
