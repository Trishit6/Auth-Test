import { ClerkProvider, useAuth } from "@clerk/react";
import type { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { useNavigate } from "react-router-dom";
import App from "./App";

interface RootProps {
  client: ConvexReactClient;
  publishableKey: string;
}

/**
 * Clerk's path routing (used by <SignIn>/<SignUp>) must navigate through React
 * Router, otherwise post-sign-in redirects change the URL without updating
 * <Routes>. Hence BrowserRouter -> ClerkProvider -> ConvexProviderWithClerk.
 */
export function Root({ client, publishableKey }: RootProps) {
  const navigate = useNavigate();

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
    >
      <ConvexProviderWithClerk client={client} useAuth={useAuth}>
        <App />
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}
