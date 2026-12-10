import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useSignIn } from "@clerk/react";
import { Link, useNavigate } from "react-router-dom";
import { ResendCodeButton } from "../components/ResendCodeButton";

export function SignInPage() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  // Finalize the sign-in once it is complete.
  useEffect(() => {
    if (signIn.status !== "complete") return;
    let done = false;
    const finalize = async () => {
      if (done) return;
      done = true;
      try {
        await signIn.finalize({
          navigate: ({ decorateUrl }) => {
            const url = decorateUrl("/");
            navigate(url);
          },
        });
      } catch {
        // The session was set; navigation happens through the callback.
      }
    };
    finalize();
  }, [signIn, navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { error } = await signIn.password({ emailAddress: email, password });
    if (error) return;
    // On a new device the password sign-in lands on `needs_client_trust`,
    // which triggers an email code for the Device Trust second factor.
    if (signIn.status === "needs_client_trust") {
      await signIn.mfa.sendEmailCode();
    }
  }

  async function handleMfaVerify(e: FormEvent) {
    e.preventDefault();
    const { error } = await signIn.mfa.verifyEmailCode({ code });
    if (error) return;
  }

  if (signIn.status === "complete") return null;

  if (signIn.status === "needs_client_trust") {
    return (
      <motion.div
        className="auth-card"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <h1>Verify your device</h1>
        <p className="status">Enter the code sent to your email.</p>
        <form onSubmit={handleMfaVerify}>
          <div className="form-field">
            <label htmlFor="mfa-code">Verification code</label>
            <input
              id="mfa-code"
              name="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={6}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
            {errors?.fields.code && (
              <p className="form-error">{errors.fields.code.message}</p>
            )}
          </div>
          <button type="submit" disabled={fetchStatus === "fetching"}>
            Verify
          </button>
          <ResendCodeButton
            onResend={async () => {
              const result = await signIn.mfa.sendEmailCode();
              if (result.error) throw result.error;
            }}
          />
        </form>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="auth-card"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <h1>Sign in</h1>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            required
          />
          {errors?.fields.identifier && (
            <p className="form-error">{errors.fields.identifier.message}</p>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
          {errors?.fields.password && (
            <p className="form-error">{errors.fields.password.message}</p>
          )}
        </div>
        <button type="submit" disabled={fetchStatus === "fetching"}>
          Sign in
        </button>
      </form>
      <div className="form-links">
        <Link className="auth-link" to="/forgot-password">
          Forgot password?
        </Link>
        <Link className="auth-link auth-link-secondary" to="/signup">
          Create an account
        </Link>
      </div>
    </motion.div>
  );
}
