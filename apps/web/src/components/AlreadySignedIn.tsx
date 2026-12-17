import { Link } from "@tanstack/react-router";

export function AlreadySignedIn({ name }: { name: string }) {
  return (
    <main>
      <h1>You're signed in</h1>
      <p>
        You're signed in as {name}. <Link to="/account">Go to your account</Link>
      </p>
    </main>
  );
}
