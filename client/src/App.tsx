import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { useAuth } from "@/hooks/useAuth";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import Profile from "@/pages/Profile";
import AdjustTraining from "@/pages/AdjustTraining";
import EditProgram from "@/pages/EditProgram";
import ProgramGenerating from "@/pages/ProgramGenerating";
import Gyms from "@/pages/Gyms";
import Alternatives from "@/pages/Alternatives";
import WorkoutDetail from "@/pages/WorkoutDetail";
import Onboarding from "@/pages/Onboarding";
import Warmup from "@/pages/Warmup";
import ActiveSession from "@/pages/ActiveSession";
import SessionComplete from "@/pages/SessionComplete";
import SessionDetails from "@/pages/SessionDetails";
import Progress from "@/pages/Progress";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-6">
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border border-primary/20 animate-pulse">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-foreground font-semibold">RepCompanion</p>
            <p className="text-muted-foreground text-sm">Laddar...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/dev-onboarding" component={Onboarding} />
      {!isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/profile" component={Profile} />
          <Route path="/adjust-training" component={AdjustTraining} />
          <Route path="/edit-program/:id" component={EditProgram} />
          <Route path="/generating-program" component={ProgramGenerating} />
          <Route path="/gyms" component={Gyms} />
          <Route path="/alternatives" component={Alternatives} />
          <Route path="/workout/:id" component={WorkoutDetail} />
          <Route path="/warmup" component={Warmup} />
          <Route path="/session/start" component={ActiveSession} />
          <Route path="/session/active" component={ActiveSession} />
          <Route path="/session/complete" component={SessionComplete} />
          <Route path="/session/:sessionId" component={SessionDetails} />
          <Route path="/progress" component={Progress} />
          <Route path="/onboarding" component={Onboarding} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
