import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { api } from "../../convex/_generated/api";

export function LogIn() {
  const { signIn, pending } = useSignInWithUsernamePassword(api.auth);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="auth-card">
      <h1>Log in</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          const result = await signIn({ username, password });
          if (result.status === "complete") {
            return;
          }
          switch (result.userError.error) {
            case "USER_NOT_FOUND":
              setError("No account exists with that username.");
              break;
            case "INVALID_CREDENTIALS":
              setError("Incorrect username or password.");
              break;
            case "RATE_LIMITED":
              setError(
                `Too many attempts. Try again in ${Math.ceil(
                  result.userError.retryAfterMs / 1000,
                )} seconds.`,
              );
              break;
            default:
              console.error("Sign-in failed:", result.userError);
              setError("Something went wrong. Please try again.");
          }
        }}
      >
        <label htmlFor="username">
          Username
          <input
            id="username"
            name="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
            disabled={pending}
          />
        </label>
        <label htmlFor="password">
          Password
          <input
            id="password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            disabled={pending}
          />
        </label>
        {error ? (
          <p role="alert" className="error">
            <strong>{error}</strong>
          </p>
        ) : null}
        <button type="submit" disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="auth-switch">
        Don't have an account? <Link to="/signup">Sign up</Link>
      </p>
    </div>
  );
}
