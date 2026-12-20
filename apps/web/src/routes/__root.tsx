import { createRootRoute, Link, Outlet, useNavigate, useRouter } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/router-devtools";
import { useState } from "react";
import { authClient } from "../lib/auth";
import { loadSession, useSessionUser } from "../lib/session";

export const Route = createRootRoute({
  loader: async () => ({ user: await loadSession() }),
  // La sesión no cambia al navegar: solo al iniciar o cerrar sesión, que llaman a router.invalidate().
  staleTime: Infinity,
  component: Root,
});

function Root() {
  return (
    <>
      <Nav />
      <hr />
      <Outlet />
      <TanStackRouterDevtools />
    </>
  );
}

function Nav() {
  const user = useSessionUser();
  const router = useRouter();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    // Primero salir de la página actual: si es protegida (/account), invalidar antes volvería a ejecutar su
    // loader sin sesión y redirigiría al login en lugar de a la portada.
    await navigate({ to: "/" });
    await router.invalidate();
    setSigningOut(false);
  }

  return (
    <nav>
      <Link to="/">Home</Link> | <Link to="/crafts">Crafts</Link> |{" "}
      {user ? (
        <>
          <Link to="/account">Account</Link> |{" "}
          <button type="button" className="link-button" onClick={signOut} disabled={signingOut}>
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </>
      ) : (
        <>
          <Link to="/login">Login</Link> | <Link to="/register">Register</Link>
        </>
      )}
    </nav>
  );
}
