// The page with the saved answers may talk to no other host, also not in a frame, such as a player of YouTube.
import { expect, test } from "vitest";
import { RULE } from "./saved-answers/plugin.js";

test.each(["connect-src", "img-src", "frame-src"])("%s knows no other host", (part) => {
  const [, ...sources] = RULE.split("; ")
    .find((one) => one.startsWith(part))
    .split(" ");
  expect(sources).toContain("'self'");
  expect(sources.filter((one) => /^(\*|https?:)/.test(one))).toEqual([]);
});
