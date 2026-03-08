import React, { Suspense, lazy, useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import NotFound from "@/pages/not-found";
import { Loader2 } from "lucide-react";
import { PrivyProvider, usePrivy } from "@privy-io/react-auth";
import { setAccessTokenProvider } from "@/lib/authed-fetch";

const Dashboard = lazy(() => import("@/pages/portfolio"));
const Terminal = lazy(() => import("@/pages/terminal"));
const Vaults = lazy(() => import("@/pages/vaults"));
const Markets = lazy(() => import("@/pages/markets"));
const Scout = lazy(() => import("@/pages/scout"));
const Analysis = lazy(() => import("@/pages/research"));
const Simulations = lazy(() => import("@/pages/simulations"));
const History = lazy(() => import("@/pages/history"));
const Status = lazy(() => import("@/pages/status"));
const Settings = lazy(() => import("@/pages/settings"));
const ManagerProfile = lazy(() => import("@/pages/manager-profile"));
const LandingPage = lazy(() => import("@/pages/landing"));

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
    </div>
  );
}

function AuthenticatedRouter() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Switch>
        <Route path="/" component={Terminal} />
        <Route path="/markets" component={Markets} /> 
        <Route path="/research" component={Analysis} />
        <Route path="/simulations" component={Simulations} />
        <Route path="/history" component={History} />
        <Route path="/scout" component={Scout} /> 
        <Route path="/vaults" component={Vaults} /> 
        <Route path="/portfolio" component={Dashboard} />
        <Route path="/status" component={Status} />
        <Route path="/settings" component={Settings} />
        <Route path="/manager/:id" component={ManagerProfile} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function EmbedRouter() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Switch>
        <Route path="/embed/markets" component={Markets} />
        <Route path="/embed/scout" component={Scout} />
        <Route component={() => <div />} />
      </Switch>
    </Suspense>
  );
}

function AuthGate() {
  const { ready, authenticated, getAccessToken } = usePrivy();
  const [timedOut, setTimedOut] = useState(false);

  const isEmbed = window.location.pathname.startsWith("/embed/");

  useEffect(() => {
    if (authenticated && getAccessToken) {
      setAccessTokenProvider(getAccessToken);
    }
  }, [authenticated, getAccessToken]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!ready) setTimedOut(true);
    }, 5000);
    return () => clearTimeout(timer);
  }, [ready]);

  if (isEmbed) {
    return <EmbedRouter />;
  }

  if (!ready && !timedOut) {
    return <PageLoader />;
  }

  if (!authenticated) {
    return (
      <Suspense fallback={<PageLoader />}>
        <LandingPage />
      </Suspense>
    );
  }

  return <AuthenticatedRouter />;
}

function AppWithPrivy({ appId }: { appId: string }) {
  return (
    <PrivyProvider
      appId={appId}
      config={{
        loginMethods: ["wallet", "email"],
        appearance: {
          theme: "dark",
          accentColor: "#1D4ED8",
          logo: undefined,
        },
        embeddedWallets: {
          ethereum: {
            createOnLogin: "users-without-wallets",
          },
        },
      }}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <AuthGate />
        </TooltipProvider>
      </QueryClientProvider>
    </PrivyProvider>
  );
}

function App() {
  const [privyAppId, setPrivyAppId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        setPrivyAppId(data.privyAppId || "");
        setLoading(false);
      })
      .catch(() => {
        setPrivyAppId("");
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <PageLoader />;
  }

  if (!privyAppId) {
    return (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Suspense fallback={<PageLoader />}>
            <div className="min-h-screen bg-background flex items-center justify-center p-4" style={{
              background: "linear-gradient(135deg, #0a0a0f 0%, #0d0d18 40%, #0f0a1a 70%, #0a0a0f 100%)",
            }}>
              <div className="text-center">
                <div className="flex items-center justify-center mb-4">
                  <img src="/signal-logo.png" alt="Signal" className="h-32 w-auto" style={{ filter: "invert(1) brightness(2) drop-shadow(0 0 2px rgba(255,255,255,0.3))", objectFit: "contain", margin: "-30px 0" }} />
                </div>
                <p className="text-sm text-white/40 font-mono">Authentication service unavailable. Please try again later.</p>
              </div>
            </div>
          </Suspense>
        </TooltipProvider>
      </QueryClientProvider>
    );
  }

  return (
    <ErrorBoundary>
      <AppWithPrivy appId={privyAppId} />
    </ErrorBoundary>
  );
}

export default App;
