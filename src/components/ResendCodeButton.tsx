import { useEffect, useState } from "react";

export function ResendCodeButton({
  onResend,
}: {
  onResend: () => Promise<void>;
}) {
  const [seconds, setSeconds] = useState(0);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(
      () => setSeconds((current) => current - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [seconds]);

  async function resend() {
    if (seconds > 0) return;
    setStatus(null);
    try {
      await onResend();
      setSeconds(30);
      setStatus("A new code was sent.");
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Couldn't resend the code.",
      );
    }
  }

  return (
    <div className="resend-row">
      <button
        type="button"
        className="link-button"
        onClick={() => void resend()}
        disabled={seconds > 0}
      >
        {seconds > 0 ? `Resend in ${seconds}s` : "Resend code"}
      </button>
      {status ? (
        <p className="status" role="status">
          {status}
        </p>
      ) : null}
    </div>
  );
}
