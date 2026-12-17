import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { AlreadySignedIn } from "../components/AlreadySignedIn";
import { Field } from "../components/Field";
import { authClient } from "../lib/auth";
import {
  authErrorMessage,
  type FieldErrors,
  readSignIn,
  safeRedirect,
  type SignInInput,
  validateSignIn,
} from "../lib/auth-forms";
import { useSessionUser } from "../lib/session";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search.redirect === "string" ? { redirect: safeRedirect(search.redirect) } : {},
  component: Login,
});

function Login() {
  const { redirect } = Route.useSearch();
  const user = useSessionUser();
  const router = useRouter();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<FieldErrors<keyof SignInInput>>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);

  if (user) return <AlreadySignedIn name={user.name} />;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = readSignIn(new FormData(event.currentTarget));
    const fieldErrors = validateSignIn(input);
    setErrors(fieldErrors);
    setFormError(undefined);
    if (Object.keys(fieldErrors).length > 0) return;

    setPending(true);
    const result = await authClient.signIn(input);
    if (!result.ok) {
      setPending(false);
      setFormError(authErrorMessage(result.error));
      return;
    }
    await router.invalidate();
    await navigate({ to: safeRedirect(redirect) });
  }

  return (
    <main>
      <h1>Sign in</h1>
      <form className="form" onSubmit={onSubmit} noValidate>
        {formError && (
          <p role="alert" className="form-error">
            {formError}
          </p>
        )}
        <Field
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          error={errors.email}
        />
        <Field
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          error={errors.password}
        />
        <button type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </main>
  );
}
