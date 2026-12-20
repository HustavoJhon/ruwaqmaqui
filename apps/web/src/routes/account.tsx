import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { authClient } from "../lib/auth";

export const Route = createFileRoute("/account")({
  // Comprobación propia, no la sesión en caché de la raíz: la sesión pudo caducar o cerrarse en otra pestaña.
  loader: async () => {
    const user = await authClient.getSession();
    if (!user) throw redirect({ to: "/login", search: { redirect: "/account" } });
    return user;
  },
  pendingComponent: () => <p>Loading your account…</p>,
  errorComponent: () => <p role="alert">Your account could not be loaded. Please try again.</p>,
  component: Account,
});

function Account() {
  const user = Route.useLoaderData();
  return (
    <main>
      <h1>Your account</h1>
      <dl className="details">
        <dt>Name</dt>
        <dd>{user.name}</dd>
        <dt>Email</dt>
        <dd>
          {user.email}{" "}
          {user.emailVerified ? (
            <span className="badge">Verified</span>
          ) : (
            <span className="badge badge-muted">Not verified yet</span>
          )}
        </dd>
      </dl>
      <p>
        <Link to="/profile">Your artisan profile →</Link>
      </p>
      {!user.emailVerified && (
        <p className="note">
          Email verification is not available yet. You can create and edit your artisan profile as a
          draft, but it can only be published once your email is verified.
        </p>
      )}
    </main>
  );
}
