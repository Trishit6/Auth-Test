import { SignIn, SignUp } from "@clerk/react";
import { AuthLoading, Authenticated, Unauthenticated } from "convex/react";
import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Dashboard } from "./routes/Dashboard";

export default function App() {
  return (
    <main className="app">
      <Routes>
        <Route
          path="/"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/login/*"
          element={
            <RequireNoAuth>
              <SignIn
                routing="path"
                path="/login"
                signUpUrl="/signup"
                fallbackRedirectUrl="/"
              />
            </RequireNoAuth>
          }
        />
        <Route
          path="/signup/*"
          element={
            <RequireNoAuth>
              <SignUp
                routing="path"
                path="/signup"
                signInUrl="/login"
                fallbackRedirectUrl="/"
              />
            </RequireNoAuth>
          }
        />
        {/* Clerk owns any remaining /login or /signup subpaths (MFA, SSO…). */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </main>
  );
}

function Spinner() {
  return (
    <div className="auth-card loading-card">
      <span className="spinner" aria-label="Loading…" />
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  return (
    <>
      <AuthLoading>
        <Spinner />
      </AuthLoading>
      <Unauthenticated>
        <Navigate to="/login" replace />
      </Unauthenticated>
      <Authenticated>{children}</Authenticated>
    </>
  );
}

function RequireNoAuth({ children }: { children: ReactNode }) {
  return (
    <>
      <AuthLoading>
        <Spinner />
      </AuthLoading>
      <Authenticated>
        <Navigate to="/" replace />
      </Authenticated>
      <Unauthenticated>{children}</Unauthenticated>
    </>
  );
}
