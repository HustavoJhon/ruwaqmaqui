import { describe, expect, test } from "bun:test";
import { createSessionAccountResolver } from "./session";

describe("createSessionAccountResolver", () => {
  test("sin sesión: null; con sesión: solo id y emailVerified", async () => {
    const seen: (string | null)[] = [];
    const resolve = createSessionAccountResolver(async (headers) => {
      seen.push(headers.get("cookie"));
      return headers.get("cookie")
        ? { user: { id: "u1", emailVerified: true, email: "x@example.invalid" } as never }
        : null;
    });
    expect(await resolve(new Request("http://x/"))).toBeNull();
    const account = await resolve(new Request("http://x/", { headers: { cookie: "s=1" } }));
    expect(account).toEqual({ id: "u1", emailVerified: true });
    expect(seen).toEqual([null, "s=1"]);
  });

  test("emailVerified solo es true si la sesión lo dice expresamente", async () => {
    const resolve = createSessionAccountResolver(async () => ({
      user: { id: "u1", emailVerified: "true" as never },
    }));
    expect((await resolve(new Request("http://x/")))?.emailVerified).toBe(false);
  });
});
