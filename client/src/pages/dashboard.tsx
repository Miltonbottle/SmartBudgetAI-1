import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import FinancialOverviewCards from "@/components/ui/financial-overview-cards";
import SpendingChart from "@/components/ui/spending-chart";
import BudgetProgress from "@/components/ui/budget-progress";
import TransactionList from "@/components/ui/transaction-list";
import AddTransactionModal from "@/components/ui/add-transaction-modal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Lightbulb, TrendingUp, DollarSign, Target } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";

interface DashboardData {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlySavings: number;
  accounts: any[];
  recentTransactions: any[];
  categories: any[];
  budgets: any[];
  savingsGoals: any[];
}

export default function Dashboard() {
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Initialize user data on first visit
  const initUserMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/init-user");
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
    },
  });

  // Fetch dashboard data
  const { data: dashboardData, isLoading, error } = useQuery<DashboardData>({
    queryKey: ["/api/dashboard/summary"],
    retry: false,
  });

  // Handle unauthorized error
  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

  // Initialize user if no categories exist
  useEffect(() => {
    if (dashboardData && dashboardData.categories.length === 0) {
      initUserMutation.mutate();
    }
  }, [dashboardData]);

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <div className="h-8 bg-muted rounded w-48 mb-2 skeleton"></div>
          <div className="h-4 bg-muted rounded w-96 skeleton"></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-muted rounded-xl skeleton"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="p-6">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Failed to load dashboard data. Please refresh the page.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">Dashboard</h2>
              <p className="text-sm text-muted-foreground hidden sm:block">
                Welcome back! Here's your financial overview
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => setIsAddTransactionOpen(true)}
              className="bg-gradient-to-r from-primary to-accent"
              data-testid="button-add-transaction"
            >
              Add Transaction
            </Button>
          </div>
        </div>
      </header>

      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Financial Overview Cards */}
        <FinancialOverviewCards data={dashboardData} />

        {/* AI Insights Alert Banner */}
        {dashboardData.monthlyExpenses > 0 && (
          <Alert className="bg-gradient-to-r from-warning/20 via-warning/10 to-transparent border-warning/30">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <AlertDescription>
              <strong>Budget Alert:</strong> You've spent ₹{dashboardData.monthlyExpenses.toLocaleString()} this month.
              {dashboardData.monthlyExpenses > dashboardData.monthlyIncome * 0.8 && (
                <span className="text-warning font-medium">
                  {" "}Consider reducing expenses to maintain healthy savings.
                </span>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Charts and Budget Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SpendingChart />
          <BudgetProgress budgets={dashboardData.budgets} categories={dashboardData.categories} />
        </div>

        {/* Recent Transactions & AI Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <TransactionList 
            transactions={dashboardData.recentTransactions} 
            categories={dashboardData.categories}
            accounts={dashboardData.accounts}
          />
          
          {/* AI Insights Card */}
          <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-primary to-accent rounded-lg">
                  <Lightbulb className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">AI Insights</h3>
                  <p className="text-xs text-muted-foreground">Personalized for you</p>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Spending Insight */}
              <div className="p-4 rounded-lg bg-card border">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-primary/10 rounded-lg shrink-0">
                    <TrendingUp className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold mb-1">Monthly Overview</p>
                    <p className="text-xs text-muted-foreground">
                      You've spent <strong className="text-foreground">
                        ₹{dashboardData.monthlyExpenses.toLocaleString()}
                      </strong> this month with a savings rate of{" "}
                      <strong className="text-success">
                        {dashboardData.monthlyIncome > 0 
                          ? Math.round((dashboardData.monthlySavings / dashboardData.monthlyIncome) * 100)
                          : 0}%
                      </strong>
                    </p>
                  </div>
                </div>
              </div>

              {/* Savings Insight */}
              <div className="p-4 rounded-lg bg-card border">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-success/10 rounded-lg shrink-0">
                    <DollarSign className="w-4 h-4 text-success" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold mb-1">Savings Potential</p>
                    <p className="text-xs text-muted-foreground">
                      {dashboardData.monthlySavings > 0 ? (
                        <>Great job! You've saved <strong className="text-success">
                          ₹{dashboardData.monthlySavings.toLocaleString()}
                        </strong> this month.</>
                      ) : (
                        <>Consider reviewing your expenses to improve your savings rate.</>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Account Balance Insight */}
              <div className="p-4 rounded-lg bg-card border">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-accent/10 rounded-lg shrink-0">
                    <Target className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold mb-1">Account Balance</p>
                    <p className="text-xs text-muted-foreground">
                      Your total balance across all accounts is{" "}
                      <strong className="text-foreground">
                        ₹{dashboardData.totalBalance.toLocaleString()}
                      </strong>
                      {dashboardData.accounts.length > 1 && (
                        <> spread across {dashboardData.accounts.length} accounts</>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <Button 
                className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90"
                data-testid="button-view-insights"
              >
                View Full AI Analysis
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Savings Goals */}
        {dashboardData.savingsGoals.length > 0 && (
          <Card className="bg-gradient-to-br from-success/10 to-success/5 border-success/20">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Savings Goals</h3>
                  <p className="text-sm text-muted-foreground">Track your financial targets</p>
                </div>
                <Button variant="outline" size="sm" data-testid="button-manage-goals">
                  Manage Goals
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {dashboardData.savingsGoals.slice(0, 3).map((goal: any) => {
                  const progress = (parseFloat(goal.currentAmount) / parseFloat(goal.targetAmount)) * 100;
                  return (
                    <div key={goal.id} className="p-4 rounded-lg bg-card">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">{goal.name}</span>
                        <span className="text-sm text-muted-foreground">
                          ₹{parseFloat(goal.currentAmount).toLocaleString()} / ₹{parseFloat(goal.targetAmount).toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 bg-success/20 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-success to-emerald-400 transition-all duration-500"
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-muted-foreground">
                          {progress.toFixed(1)}% complete
                        </span>
                        <span className="text-xs font-medium text-success">
                          ₹{(parseFloat(goal.targetAmount) - parseFloat(goal.currentAmount)).toLocaleString()} to go
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <AddTransactionModal
        isOpen={isAddTransactionOpen}
        onClose={() => setIsAddTransactionOpen(false)}
        categories={dashboardData.categories}
        accounts={dashboardData.accounts}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["/api/dashboard/summary"] });
          setIsAddTransactionOpen(false);
        }}
      />
    </>
  );
}
