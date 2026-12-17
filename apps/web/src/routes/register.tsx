import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { AlreadySignedIn } from "../components/AlreadySignedIn";
import { Field } from "../components/Field";
import { authClient } from "../lib/auth";
import {
  authErrorMessage,
  type FieldErrors,
  PASSWORD_MIN,
  readSignUp,
  type SignUpInput,
  validateSignUp,
} from "../lib/auth-forms";
import { useSessionUser } from "../lib/session";

export const Route = createFileRoute("/register")({
  component: Register,
});

function Register() {
  const user = useSessionUser();
  const router = useRouter();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<FieldErrors<keyof SignUpInput>>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);

  if (user) return <AlreadySignedIn name={user.name} />;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = readSignUp(new FormData(event.currentTarget));
    const fieldErrors = validateSignUp(input);
    setErrors(fieldErrors);
    setFormError(undefined);
    if (Object.keys(fieldErrors).length > 0) return;

    setPending(true);
    const result = await authClient.signUp(input);
    if (!result.ok) {
      setPending(false);
      setFormError(authErrorMessage(result.error));
      return;
    }
    await router.invalidate();
    await navigate({ to: "/account" });
  }

  return (
    <main>
      <h1>Create your account</h1>
      <form className="form" onSubmit={onSubmit} noValidate>
        {formError && (
          <p role="alert" className="form-error">
            {formError}
          </p>
        )}
        <Field name="name" label="Name" autoComplete="name" required error={errors.name} />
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
          autoComplete="new-password"
          required
          hint={`At least ${PASSWORD_MIN} characters.`}
          error={errors.password}
        />
        <button type="submit" disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </main>
  );
}
