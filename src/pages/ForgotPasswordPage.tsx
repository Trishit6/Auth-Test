import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useSignIn } from "@clerk/react";
import { useNavigate } from "react-router-dom";
import { ResendCodeButton } from "../components/ResendCodeButton";

type Step = "email" | "code" | "new-password";

export function ForgotPasswordPage() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Finalize the sign-in once the reset completes.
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

  async function handleSendCode(e: FormEvent) {
    e.preventDefault();
    const { error } = await signIn.create({ identifier: email });
    if (error) {
      setFormError(error.message);
      return;
    }
    const { error: sendError } = await signIn.resetPasswordEmailCode.sendCode();
    if (sendError) {
      setFormError(sendError.message);
      return;
    }
    setStep("code");
  }

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault();
    const { error } = await signIn.resetPasswordEmailCode.verifyCode({ code });
    if (error) return;
    setStep("new-password");
  }

  async function handleSubmitNewPassword(e: FormEvent) {
    e.preventDefault();
    const { error } = await signIn.resetPasswordEmailCode.submitPassword({
      password,
    });
    if (error) return;
  }

  if (step === "email") {
    return (
      <div className="auth-card">
        <h1>Forgot password?</h1>
        <p className="status">
          Enter your email and we'll send you a password reset code.
        </p>
        <form onSubmit={handleSendCode}>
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
            {errors?.fields.identifier && (
              <p className="form-error">{errors.fields.identifier.message}</p>
            )}
          </div>
          <button type="submit" disabled={fetchStatus === "fetching"}>
            Send reset code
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

  if (step === "code") {
    return (
      <div className="auth-card">
        <h1>Reset your password</h1>
        <p className="status">Enter the code sent to your email.</p>
        <form onSubmit={handleVerifyCode}>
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
            Verify code
          </button>
          <ResendCodeButton
            onResend={async () => {
              const result =
                await signIn.resetPasswordEmailCode.sendCode();
              if (result.error) throw result.error;
            }}
          />
        </form>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h1>Set a new password</h1>
      <form onSubmit={handleSubmitNewPassword}>
        <div className="form-field">
          <label htmlFor="password">New password</label>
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
          <p className="form-hint">At least 15 characters.</p>
          {errors?.fields.password && (
            <p className="form-error">{errors.fields.password.message}</p>
          )}
        </div>
        <button type="submit" disabled={fetchStatus === "fetching"}>
          Set new password
        </button>
      </form>
    </div>
  );
}
