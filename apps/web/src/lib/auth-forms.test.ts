import { describe, expect, test } from "bun:test";
import {
  authErrorMessage,
  readSignIn,
  readSignUp,
  safeRedirect,
  validateSignIn,
  validateSignUp,
} from "./auth-forms";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

describe("formularios de cuenta", () => {
  test("readSignUp recorta el nombre y normaliza el email, sin tocar la contraseña", () => {
    expect(
      readSignUp(form({ name: "  Rosa  ", email: " Rosa@Example.INVALID ", password: " clave " })),
    ).toEqual({ name: "Rosa", email: "rosa@example.invalid", password: " clave " });
    expect(readSignIn(form({}))).toEqual({ email: "", password: "" });
  });

  test("validateSignUp acepta datos válidos", () => {
    expect(
      validateSignUp({ name: "Rosa", email: "rosa@example.invalid", password: "12345678" }),
    ).toEqual({});
  });

  test("validateSignUp señala cada campo inválido", () => {
    expect(validateSignUp({ name: "", email: "", password: "" })).toEqual({
      name: "Enter your name.",
      email: "Enter your email.",
      password: "Use at least 8 characters.",
    });
    expect(
      validateSignUp({ name: "x".repeat(121), email: "rosa@", password: "x".repeat(129) }),
    ).toEqual({
      name: "Use at most 120 characters.",
      email: "Enter a valid email address.",
      password: "Use at most 128 characters.",
    });
  });

  test("validateSignIn no impone longitud a la contraseña (la decide el servidor)", () => {
    expect(validateSignIn({ email: "rosa@example.invalid", password: "x" })).toEqual({});
    expect(validateSignIn({ email: "no-email", password: "" })).toEqual({
      email: "Enter a valid email address.",
      password: "Enter your password.",
    });
  });

  test("el mensaje de email no disponible no confirma que la cuenta exista", () => {
    const message = authErrorMessage("email_unavailable");
    expect(message).not.toMatch(/already (exists|registered|taken)/i);
  });
});

describe("safeRedirect", () => {
  test("acepta rutas internas", () => {
    for (const p of ["/account", "/crafts/abc", "/crafts?x=1"]) expect(safeRedirect(p)).toBe(p);
  });

  test("rechaza destinos externos o raros y usa /account", () => {
    for (const p of [
      undefined,
      42,
      "",
      "account",
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "/api/auth/sign-out",
      "/api",
      "/account\nSet-Cookie: x",
    ])
      expect(safeRedirect(p)).toBe("/account");
  });
});
