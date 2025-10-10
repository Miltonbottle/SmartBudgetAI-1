import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Wallet, DollarSign } from "lucide-react";

interface FinancialOverviewCardsProps {
  data: {
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    monthlySavings: number;
  };
}

export default function FinancialOverviewCards({ data }: FinancialOverviewCardsProps) {
  const savingsRate = data.monthlyIncome > 0 ? (data.monthlySavings / data.monthlyIncome) * 100 : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Balance Card */}
      <Card className="bg-gradient-to-br from-primary to-accent text-primary-foreground card-hover cursor-pointer">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2 bg-white/20 rounded-lg">
              <Wallet className="w-6 h-6" />
            </div>
            <span className="text-xs font-medium bg-white/20 px-2 py-1 rounded">All Accounts</span>
          </div>
          <p className="text-sm font-medium opacity-90">Total Balance</p>
          <h3 className="text-3xl font-bold mt-1" data-testid="text-total-balance">
            ₹{data.totalBalance.toLocaleString()}
          </h3>
          <p className="text-xs mt-2 opacity-75">
            <span className="text-success-foreground">Your net worth</span>
          </p>
        </CardContent>
      </Card>

      {/* Monthly Income Card */}
      <Card className="card-hover cursor-pointer">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2 bg-success/10 rounded-lg">
              <TrendingUp className="w-6 h-6 text-success" />
            </div>
            <span className="text-xs font-medium text-success bg-success/10 px-2 py-1 rounded">Income</span>
          </div>
          <p className="text-sm font-medium text-muted-foreground">This Month</p>
          <h3 className="text-3xl font-bold mt-1 text-foreground" data-testid="text-monthly-income">
            ₹{data.monthlyIncome.toLocaleString()}
          </h3>
          <p className="text-xs mt-2 text-muted-foreground">
            <span className="text-success">Earned this month</span>
          </p>
        </CardContent>
      </Card>

      {/* Monthly Expenses Card */}
      <Card className="card-hover cursor-pointer">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2 bg-destructive/10 rounded-lg">
              <TrendingDown className="w-6 h-6 text-destructive" />
            </div>
            <span className="text-xs font-medium text-destructive bg-destructive/10 px-2 py-1 rounded">Expenses</span>
          </div>
          <p className="text-sm font-medium text-muted-foreground">This Month</p>
          <h3 className="text-3xl font-bold mt-1 text-foreground" data-testid="text-monthly-expenses">
            ₹{data.monthlyExpenses.toLocaleString()}
          </h3>
          <p className="text-xs mt-2 text-muted-foreground">
            <span className="text-destructive">Spent this month</span>
          </p>
        </CardContent>
      </Card>

      {/* Savings Card */}
      <Card className="card-hover cursor-pointer">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2 bg-accent/10 rounded-lg">
              <DollarSign className="w-6 h-6 text-primary" />
            </div>
            <span className="text-xs font-medium text-primary bg-accent/10 px-2 py-1 rounded">Saved</span>
          </div>
          <p className="text-sm font-medium text-muted-foreground">This Month</p>
          <h3 className="text-3xl font-bold mt-1 text-foreground" data-testid="text-monthly-savings">
            ₹{data.monthlySavings.toLocaleString()}
          </h3>
          <p className="text-xs mt-2 text-muted-foreground">
            <span className={savingsRate >= 20 ? "text-success" : savingsRate >= 10 ? "text-warning" : "text-destructive"}>
              {savingsRate.toFixed(1)}%
            </span> of income
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
