import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Router as WouterRouter, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import DashboardLayout from "./components/DashboardLayout";
import { ThemeProvider } from "./contexts/ThemeContext";
import Dashboard from "./pages/Dashboard";
import RiskCalculator from "./pages/RiskCalculator";
import PositionSizeCalculator from "./pages/PositionSizeCalculator";
import ProfitLossCalculator from "./pages/ProfitLossCalculator";
import TradingJournal from "./pages/TradingJournal";
import MonthlyPerformance from "./pages/MonthlyPerformance";
import StatisticsPanel, { CompoundingTable } from "./pages/StatisticsPanel";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

function Router() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return (
    <DashboardLayout>
      <WouterRouter base={base}>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/risk" component={RiskCalculator} />
        <Route path="/position" component={PositionSizeCalculator} />
        <Route path="/pnl" component={ProfitLossCalculator} />
        <Route path="/journal" component={TradingJournal} />
        <Route path="/monthly" component={MonthlyPerformance} />
        <Route path="/stats" component={StatisticsPanel} />
        <Route path="/compounding" component={CompoundingTable} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
      </WouterRouter>
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
