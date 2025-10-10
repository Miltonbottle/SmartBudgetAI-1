import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Lightbulb,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  AlertTriangle,
  CheckCircle,
  PieChart,
  Calendar,
  Zap,
} from "lucide-react";

interface SpendingInsight {
  category: string;
  currentMonth: number;
  previousMonth: number;
  change: number;
  changePercent: number;
}

export default function Insights() {
  const [selectedPeriod, setSelectedPeriod] = useState("this-month");
  const { toast } = useToast();

  // Fetch dashboard summary for insights
  const { data: dashboardData, isLoading, error } = useQuery({
    queryKey: ["/api/dashboard/summary"],
    retry: false,
  });

  // Fetch spending analytics
  const { data: spendingData = [] } = useQuery({
    queryKey: ["/api/analytics/spending-by-category", {
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
    }],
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

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <div className="h-8 bg-muted rounded w-48 mb-2 skeleton"></div>
          <div className="h-4 bg-muted rounded w-96 skeleton"></div>
        </div>
        <div className="space-y-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-muted rounded-lg skeleton"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!dashboardData) return null;

  // Calculate insights
  const totalIncome = dashboardData.monthlyIncome || 0;
  const totalExpenses = dashboardData.monthlyExpenses || 0;
  const savings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;

  // Spending insights
  const topSpendingCategories = spendingData
    .sort((a: any, b: any) => parseFloat(b.totalAmount) - parseFloat(a.totalAmount))
    .slice(0, 3);

  const totalSpent = spendingData.reduce((sum: number, item: any) => sum + parseFloat(item.totalAmount || 0), 0);

  // AI-generated insights based on data
  const generateInsights = () => {
    const insights = [];

    // Savings rate insight
    if (savingsRate >= 20) {
      insights.push({
        type: "positive",
        title: "Excellent Savings Rate",
        description: `You're saving ${savingsRate.toFixed(1)}% of your income - well above the recommended 20%!`,
        icon: CheckCircle,
        color: "text-success",
        bgColor: "bg-success/10",
      });
    } else if (savingsRate >= 10) {
      insights.push({
        type: "neutral",
        title: "Good Savings Progress",
        description: `You're saving ${savingsRate.toFixed(1)}% of your income. Try to reach 20% for optimal financial health.`,
        icon: Target,
        color: "text-warning",
        bgColor: "bg-warning/10",
      });
    } else {
      insights.push({
        type: "alert",
        title: "Improve Your Savings",
        description: `You're only saving ${savingsRate.toFixed(1)}% of your income. Aim for at least 10-20%.`,
        icon: AlertTriangle,
        color: "text-destructive",
        bgColor: "bg-destructive/10",
      });
    }

    // Top spending category insight
    if (topSpendingCategories.length > 0) {
      const topCategory = topSpendingCategories[0];
      const categoryPercent = totalSpent > 0 ? (parseFloat(topCategory.totalAmount) / totalSpent) * 100 : 0;
      
      insights.push({
        type: "info",
        title: "Top Spending Category",
        description: `${topCategory.categoryName} accounts for ${categoryPercent.toFixed(1)}% (₹${parseFloat(topCategory.totalAmount).toLocaleString()}) of your expenses this month.`,
        icon: PieChart,
        color: "text-primary",
        bgColor: "bg-primary/10",
      });
    }

    // Budget insights
    const activeBudgets = dashboardData.budgets?.filter((b: any) => b.isActive === "true") || [];
    if (activeBudgets.length > 0) {
      insights.push({
        type: "info",
        title: "Budget Status",
        description: `You have ${activeBudgets.length} active budget${activeBudgets.length !== 1 ? 's' : ''} set up. Great job on planning your finances!`,
        icon: Target,
        color: "text-primary",
        bgColor: "bg-primary/10",
      });
    } else {
      insights.push({
        type: "suggestion",
        title: "Set Up Budgets",
        description: "Consider setting up budgets for your top spending categories to better control your expenses.",
        icon: Target,
        color: "text-warning",
        bgColor: "bg-warning/10",
      });
    }

    // Account diversification
    const accounts = dashboardData.accounts || [];
    if (accounts.length === 1) {
      insights.push({
        type: "suggestion",
        title: "Diversify Your Accounts",
        description: "Consider adding multiple accounts (savings, checking, investment) for better financial management.",
        icon: TrendingUp,
        color: "text-primary",
        bgColor: "bg-primary/10",
      });
    }

    return insights;
  };

  const insights = generateInsights();

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">AI Insights</h2>
            <p className="text-sm text-muted-foreground">
              Personalized financial insights and recommendations
            </p>
          </div>
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-40" data-testid="select-insights-period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="this-month">This Month</SelectItem>
              <SelectItem value="last-month">Last Month</SelectItem>
              <SelectItem value="last-3-months">Last 3 Months</SelectItem>
              <SelectItem value="this-year">This Year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Financial Health Score */}
        <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-primary to-accent rounded-lg">
                <Lightbulb className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Financial Health Score</h3>
                <p className="text-sm text-muted-foreground">Based on your recent activity</p>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-4xl font-bold text-primary mb-2">
                  {Math.min(Math.round(savingsRate * 5), 100)}
                </div>
                <div className="text-sm font-medium mb-2">Overall Score</div>
                <Progress value={Math.min(savingsRate * 5, 100)} className="h-2" />
                <p className="text-xs text-muted-foreground mt-2">
                  {savingsRate >= 20 ? "Excellent" : savingsRate >= 15 ? "Good" : savingsRate >= 10 ? "Fair" : "Needs Improvement"}
                </p>
              </div>
              
              <div className="text-center">
                <div className="text-4xl font-bold text-success mb-2">
                  {savingsRate.toFixed(0)}%
                </div>
                <div className="text-sm font-medium mb-2">Savings Rate</div>
                <Progress value={Math.min(savingsRate, 100)} className="h-2" />
                <p className="text-xs text-muted-foreground mt-2">
                  Target: 20%
                </p>
              </div>

              <div className="text-center">
                <div className="text-4xl font-bold text-primary mb-2">
                  {dashboardData.budgets?.length || 0}
                </div>
                <div className="text-sm font-medium mb-2">Active Budgets</div>
                <Progress value={(dashboardData.budgets?.length || 0) * 25} className="h-2" />
                <p className="text-xs text-muted-foreground mt-2">
                  Budget planning
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Key Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {insights.map((insight, index) => {
            const IconComponent = insight.icon;
            return (
              <Card key={index} className={`${insight.bgColor} border-${insight.color.split('-')[1]}/20`}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={`p-2 ${insight.bgColor} rounded-lg shrink-0`}>
                      <IconComponent className={`w-5 h-5 ${insight.color}`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-2">{insight.title}</h3>
                      <p className="text-sm text-muted-foreground">{insight.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Spending Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="w-5 h-5" />
              Spending Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topSpendingCategories.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No spending data available for this period</p>
              </div>
            ) : (
              <div className="space-y-4">
                {topSpendingCategories.map((category: any, index) => {
                  const amount = parseFloat(category.totalAmount);
                  const percentage = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
                  
                  return (
                    <div key={category.categoryId || index} className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.categoryColor || "#6b7280" }} />
                        <div>
                          <p className="font-medium text-foreground">{category.categoryName}</p>
                          <p className="text-sm text-muted-foreground">
                            {percentage.toFixed(1)}% of total spending
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-foreground">₹{amount.toLocaleString()}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5" />
              Smart Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Budget recommendation */}
              {topSpendingCategories.length > 0 && (
                <div className="p-4 rounded-lg border border-primary/20 bg-primary/5">
                  <div className="flex items-start gap-3">
                    <Target className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-foreground mb-1">Budget Recommendation</h4>
                      <p className="text-sm text-muted-foreground mb-2">
                        Based on your {topSpendingCategories[0].categoryName} spending of ₹{parseFloat(topSpendingCategories[0].totalAmount).toLocaleString()}, 
                        we recommend setting a monthly budget of ₹{Math.round(parseFloat(topSpendingCategories[0].totalAmount) * 0.9).toLocaleString()} 
                        to save 10%.
                      </p>
                      <Badge variant="secondary" className="text-xs">
                        Potential savings: ₹{Math.round(parseFloat(topSpendingCategories[0].totalAmount) * 0.1).toLocaleString()}/month
                      </Badge>
                    </div>
                  </div>
                </div>
              )}

              {/* Savings recommendation */}
              {savingsRate < 20 && (
                <div className="p-4 rounded-lg border border-success/20 bg-success/5">
                  <div className="flex items-start gap-3">
                    <DollarSign className="w-5 h-5 text-success shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-foreground mb-1">Boost Your Savings</h4>
                      <p className="text-sm text-muted-foreground mb-2">
                        To reach the ideal 20% savings rate, try to save an additional ₹{Math.round((totalIncome * 0.2) - savings).toLocaleString()} per month.
                      </p>
                      <Badge variant="secondary" className="text-xs">
                        Target: ₹{Math.round(totalIncome * 0.2).toLocaleString()}/month
                      </Badge>
                    </div>
                  </div>
                </div>
              )}

              {/* Emergency fund recommendation */}
              <div className="p-4 rounded-lg border border-warning/20 bg-warning/5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-foreground mb-1">Emergency Fund Goal</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      Aim to save 3-6 months of expenses (₹{Math.round(totalExpenses * 3).toLocaleString()} - ₹{Math.round(totalExpenses * 6).toLocaleString()}) 
                      for financial security.
                    </p>
                    <Badge variant="secondary" className="text-xs">
                      Financial Safety Net
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Trends */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Monthly Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <TrendingUp className="w-8 h-8 text-success mx-auto mb-2" />
                <p className="text-2xl font-bold text-foreground">₹{totalIncome.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Income</p>
              </div>
              
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <TrendingDown className="w-8 h-8 text-destructive mx-auto mb-2" />
                <p className="text-2xl font-bold text-foreground">₹{totalExpenses.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Expenses</p>
              </div>
              
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <DollarSign className="w-8 h-8 text-primary mx-auto mb-2" />
                <p className="text-2xl font-bold text-foreground">₹{savings.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Net Savings</p>
              </div>
              
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <Target className="w-8 h-8 text-warning mx-auto mb-2" />
                <p className="text-2xl font-bold text-foreground">{spendingData.length}</p>
                <p className="text-sm text-muted-foreground">Categories</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
