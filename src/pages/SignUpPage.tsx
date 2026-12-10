import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useSignUp } from "@clerk/react";
import { useNavigate } from "react-router-dom";
import { ResendCodeButton } from "../components/ResendCodeButton";

export function SignUpPage() {
  const { signUp, errors, fetchStatus } = useSignUp();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Finalize the sign-up once it is complete.
  useEffect(() => {
    if (signUp.status !== "complete") return;
    let done = false;
    const finalize = async () => {
      if (done) return;
      done = true;
      try {
        await signUp.finalize({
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
  }, [signUp, navigate]);

  // The sign-up is waiting for the email verification code.
  const awaitingEmail =
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address") &&
    signUp.missingFields.length === 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { error } = await signUp.password({ emailAddress: email, password });
    if (error) return;
    // Ask Clerk to email a verification code to the supplied address.
    const result = await signUp.verifications.sendEmailCode();
    if (result.error) {
      setFormError(result.error.message);
      return;
    }
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    const { error } = await signUp.verifications.verifyEmailCode({ code });
    if (error) return;
  }

  if (signUp.status === "complete") return null;

  if (awaitingEmail) {
    return (
      <div className="auth-card">
        <h1>Verify your email</h1>
        <p className="status">We sent a code to {email}.</p>
        <form onSubmit={handleVerify}>
          <div className="form-field">
            <label htmlFor="code">Verification code</label>
            <input
              id="code"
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
              const result = await signUp.verifications.sendEmailCode();
              if (result.error) throw result.error;
            }}
          />
        </form>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h1>Create an account</h1>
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
            required
          />
          {errors?.fields.emailAddress && (
            <p className="form-error">{errors.fields.emailAddress.message}</p>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={15}
            required
          />
          {errors?.fields.password && (
            <p className="form-error">{errors.fields.password.message}</p>
          )}
          <p className="form-hint">At least 15 characters.</p>
        </div>
        <button type="submit" disabled={fetchStatus === "fetching"}>
          Continue
        </button>
        {formError && <p className="form-error">{formError}</p>}
      </form>
      <p className="form-links">
        <button
          type="button"
          className="link-button"
          onClick={() => navigate("/login")}
        >
          Back to sign in
        </button>
      </p>
    </div>
  );
}
