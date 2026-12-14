import { describe, expect, test } from "bun:test";

import { UUID_V7_PATTERN } from "./id";

// Deliberately broken test for gate T21: CI must fail and block the merge.
describe("T21 gate", () => {
  test("fails on purpose", () => {
    expect(UUID_V7_PATTERN.test("not-a-uuid")).toBe(true);
  });
});
