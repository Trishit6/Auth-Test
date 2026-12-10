import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export function Dashboard() {
  const user = useQuery(api.currentUser.loggedInUser);
  const { signOut } = useAuthActions();

  return (
    <div className="auth-card">
      <h1>Dashboard</h1>
      {user ? (
        <p>
          Signed in as <strong>{user.username}</strong> (created{" "}
          {new Date(user.createdAt).toLocaleString()})
        </p>
      ) : (
        <p className="status">Loading…</p>
      )}
      <button onClick={() => void signOut()}>Sign out</button>
    </div>
  );
}
