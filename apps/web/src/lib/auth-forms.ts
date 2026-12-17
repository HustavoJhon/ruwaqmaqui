// Validación de los formularios de cuenta antes de enviarlos. Repite las reglas que aplica Better Auth en el
// servidor (contraseña de 8 a 128 caracteres), que sigue siendo quien decide: esto solo da un aviso inmediato.
import type { AuthErrorCode } from "./auth";

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const NAME_MAX = 120;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

function emailError(email: string): string | undefined {
  if (!email) return "Enter your email.";
  if (!EMAIL.test(email)) return "Enter a valid email address.";
  return undefined;
}

export function readSignUp(form: FormData): SignUpInput {
  return {
    name: String(form.get("name") ?? "").trim(),
    email: String(form.get("email") ?? "")
      .trim()
      .toLowerCase(),
    password: String(form.get("password") ?? ""),
  };
}

export function readSignIn(form: FormData): SignInInput {
  return {
    email: String(form.get("email") ?? "")
      .trim()
      .toLowerCase(),
    password: String(form.get("password") ?? ""),
  };
}

export function validateSignUp(input: SignUpInput): FieldErrors<keyof SignUpInput> {
  const errors: FieldErrors<keyof SignUpInput> = {};
  if (!input.name) errors.name = "Enter your name.";
  else if (input.name.length > NAME_MAX) errors.name = `Use at most ${NAME_MAX} characters.`;
  const email = emailError(input.email);
  if (email) errors.email = email;
  if (input.password.length < PASSWORD_MIN)
    errors.password = `Use at least ${PASSWORD_MIN} characters.`;
  else if (input.password.length > PASSWORD_MAX)
    errors.password = `Use at most ${PASSWORD_MAX} characters.`;
  return errors;
}

export function validateSignIn(input: SignInInput): FieldErrors<keyof SignInInput> {
  const errors: FieldErrors<keyof SignInInput> = {};
  const email = emailError(input.email);
  if (email) errors.email = email;
  if (!input.password) errors.password = "Enter your password.";
  return errors;
}

const MESSAGES: Record<AuthErrorCode, string> = {
  invalid_credentials: "Incorrect email or password.",
  // No confirma si el email ya tiene cuenta (EPIC-02, US-02.1.1).
  email_unavailable:
    "We couldn't create an account with this email. If you already have one, sign in instead.",
  invalid_input: "Check the details you entered and try again.",
  rate_limited: "Too many attempts. Wait a moment and try again.",
  unavailable: "Something went wrong on our side. Please try again.",
};

export const authErrorMessage = (code: AuthErrorCode) => MESSAGES[code];

/**
 * Destino tras iniciar sesión. Solo rutas internas de la web: evita una redirección abierta con
 * `?redirect=https://…` o `//otro-sitio`.
 */
export function safeRedirect(value: unknown, fallback = "/account"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.startsWith("/api/") || value === "/api") return fallback;
  if ([...value].some((ch) => ch.charCodeAt(0) < 0x20)) return fallback;
  return value;
}
