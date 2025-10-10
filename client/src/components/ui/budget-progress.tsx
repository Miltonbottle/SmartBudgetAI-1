import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface BudgetProgressProps {
  budgets: any[];
  categories: any[];
}

const categoryColors = {
  food: "#f97316",
  transport: "#3b82f6",
  shopping: "#8b5cf6", 
  entertainment: "#ec4899",
  rent: "#eab308",
  utilities: "#06b6d4",
  healthcare: "#ef4444",
  education: "#10b981",
  other: "#6b7280",
};

export default function BudgetProgress({ budgets, categories }: BudgetProgressProps) {
  if (budgets.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Budget Status</h3>
            <Button variant="outline" size="sm" data-testid="button-create-budget">
              Create Budget
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-muted-foreground mb-4">No budgets set up yet</p>
          <Button className="border-2 border-dashed border-border hover:border-primary" variant="outline"
            data-testid="button-add-budget">
            + Add Your First Budget
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Budget Status</h3>
          <Button variant="outline" size="sm" data-testid="button-view-all-budgets">
            View All
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-5">
          {budgets.slice(0, 4).map((budget) => {
            const category = categories.find(c => c.id === budget.categoryId);
            const budgetAmount = parseFloat(budget.amount);
            const spentAmount = 0; // This would need to be calculated from transactions
            const progress = spentAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0;
            const categoryKey = category?.type || "other";
            const color = categoryColors[categoryKey as keyof typeof categoryColors] || categoryColors.other;

            return (
              <div key={budget.id}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span 
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-sm font-medium">{category?.name || "Unknown"}</span>
                  </div>
                  <span className="text-sm font-semibold" data-testid={`text-budget-spent-${budget.id}`}>
                    ₹{spentAmount.toLocaleString()}
                  </span>
                </div>
                <Progress value={progress} className="h-2" />
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted-foreground">
                    of ₹{budgetAmount.toLocaleString()} budget
                  </span>
                  <span className={`text-xs font-medium ${
                    progress >= 90 ? "text-destructive" : progress >= 75 ? "text-warning" : "text-success"
                  }`}>
                    {progress.toFixed(0)}% used
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <Button 
          variant="outline"
          className="w-full mt-6 border-2 border-dashed border-border hover:border-primary"
          data-testid="button-add-new-budget"
        >
          + Add New Budget
        </Button>
      </CardContent>
    </Card>
  );
}
