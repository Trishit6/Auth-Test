import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Dashboard } from "./routes/Dashboard";
import { LogIn } from "./routes/LogIn";
import { SignUp } from "./routes/SignUp";

export default function App() {
  return (
    <main className="app">
      <Routes>
        {/* Root immediately redirects to login; once signed in the
            dashboard redirects back here, which then shows Dashboard */}
        <Route
          path="/"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/login"
          element={
            <RequireNoAuth>
              <LogIn />
            </RequireNoAuth>
          }
        />
        <Route
          path="/signup"
          element={
            <RequireNoAuth>
              <SignUp />
            </RequireNoAuth>
          }
        />
        {/* Catch-all: any unknown path goes to login */}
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

function RequireAuth({ children }: { children: React.ReactNode }) {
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

function RequireNoAuth({ children }: { children: React.ReactNode }) {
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
