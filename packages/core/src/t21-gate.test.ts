import { expect, test } from "bun:test";

import { UUID_V7_PATTERN } from "./id";

// Deliberately broken test for gate T21 (merge attempt): CI must fail and block the merge.
test("T21 gate fails on purpose", () => {
  expect(UUID_V7_PATTERN.test("00000000-0000-4000-8000-000000000000")).toBe(true);
});
