import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ScoutCommandPalette } from "@/components/scout/ScoutCommandPalette";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Terminal from "@/pages/terminal";
import Vaults from "@/pages/vaults";
import Markets from "@/pages/markets";
import Scout from "@/pages/scout";
import Analysis from "@/pages/research";
import Simulations from "@/pages/simulations";
import History from "@/pages/history";
import Status from "@/pages/status";

function Router() {
  return (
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
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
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

export default App;
