import { useSignUpWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { Link } from "react-router-dom";
import { useState } from "react";
import { api } from "../../convex/_generated/api";

export function SignUp() {
  const { signUp, pending } = useSignUpWithUsernamePassword(api.auth);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="auth-card">
      <h1>Sign up</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          const result = await signUp({ username, password });
          if (result.status === "complete") {
            return;
          }
          switch (result.userError.error) {
            case "USERNAME_TAKEN":
              setError("That username is already taken.");
              break;
            case "USERNAME_TOO_SHORT":
              setError(
                `Username must be at least ${result.userError.minimumLength} characters.`,
              );
              break;
            case "USERNAME_TOO_LONG":
              setError(
                `Username must be at most ${result.userError.maximumLength} characters.`,
              );
              break;
            case "USERNAME_HAS_SURROUNDING_WHITESPACE":
              setError("Username can't start or end with whitespace.");
              break;
            case "USERNAME_HAS_INVALID_CHARACTERS":
              setError("Username contains characters that aren't allowed.");
              break;
            case "PASSWORD_TOO_SHORT":
              setError(
                `Password must be at least ${result.userError.minimumLength} characters.`,
              );
              break;
            case "PASSWORD_TOO_LONG":
              setError(
                `Password must be at most ${result.userError.maximumLength} characters.`,
              );
              break;
            case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
              setError("Password can't start or end with whitespace.");
              break;
            case "PASSWORD_TOO_COMMON":
              setError(
                "This password is one of the most commonly used passwords. Please choose a different one.",
              );
              break;
            default:
              console.error("Sign-up failed:", result.userError);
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
            autoComplete="new-password"
            minLength={DEFAULT_MIN_PASSWORD_LENGTH}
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
          {pending ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
