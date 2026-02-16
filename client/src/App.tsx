import React, { Suspense, lazy, useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ScoutCommandPalette } from "@/components/scout/ScoutCommandPalette";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import NotFound from "@/pages/not-found";
import { Loader2 } from "lucide-react";
import { PrivyProvider } from "@privy-io/react-auth";

const Dashboard = lazy(() => import("@/pages/portfolio"));
const Terminal = lazy(() => import("@/pages/terminal"));
const Vaults = lazy(() => import("@/pages/vaults"));
const Markets = lazy(() => import("@/pages/markets"));
const Scout = lazy(() => import("@/pages/scout"));
const Analysis = lazy(() => import("@/pages/research"));
const Simulations = lazy(() => import("@/pages/simulations"));
const History = lazy(() => import("@/pages/history"));
const Status = lazy(() => import("@/pages/status"));
const AuthPage = lazy(() => import("@/pages/auth"));

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
    </div>
  );
}

function Router() {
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
        <Route path="/auth" component={AuthPage} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function AppWithPrivy({ appId }: { appId: string }) {
  return (
    <PrivyProvider
      appId={appId}
      config={{
        loginMethods: ["wallet", "email"],
        appearance: {
          theme: "dark",
          accentColor: "#8B5CF6",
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
          <Router />
          <ScoutCommandPalette />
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
          <Router />
          <ScoutCommandPalette />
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
