import { useClerk, useUser } from "@clerk/react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";

export function Dashboard() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const viewer = useQuery(api.users.viewer);
  const storeUser = useMutation(api.users.store);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Keep the Convex `users` row in sync with the Clerk profile. The mutation
  // upserts by tokenIdentifier, so StrictMode's double-invoke is harmless.
  useEffect(() => {
    let cancelled = false;
    storeUser().catch((error: unknown) => {
      console.error("Failed to sync user to Convex:", error);
      if (!cancelled) {
        setSyncError("Couldn't sync your profile to Convex (see the console).");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [storeUser]);

  const name =
    user?.fullName ??
    user?.username ??
    user?.primaryEmailAddress?.emailAddress ??
    "there";
  const email = user?.primaryEmailAddress?.emailAddress;

  return (
    <div className="auth-card">
      <h1>Dashboard</h1>
      <p>
        Signed in as <strong>{name}</strong>
      </p>
      {email && email !== name ? <p className="status">{email}</p> : null}
      {syncError ? (
        <p role="alert" className="error">
          <strong>{syncError}</strong>
        </p>
      ) : null}
      {viewer ? (
        <p className="status">
          Convex profile created{" "}
          {new Date(viewer.createdAt).toLocaleString()}
        </p>
      ) : (
        <p className="status">Syncing profile with Convex…</p>
      )}
      {viewer?.welcomeEmailSentAt ? (
        <p className="status">
          Welcome email sent{" "}
          {new Date(viewer.welcomeEmailSentAt).toLocaleString()}
        </p>
      ) : null}
      <button onClick={() => void signOut({ redirectUrl: "/login" })}>
        Sign out
      </button>
    </div>
  );
}
