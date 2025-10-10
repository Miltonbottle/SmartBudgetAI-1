import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  BarChart3,
  Plus,
  Edit,
  Trash2,
  AlertTriangle,
  Target,
  TrendingUp,
  Calendar,
} from "lucide-react";

const budgetFormSchema = z.object({
  categoryId: z.string().min(1, "Category is required"),
  amount: z.string().min(1, "Budget amount is required"),
  period: z.enum(["monthly", "weekly"]),
});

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

export default function Budgets() {
  const [isAddBudgetOpen, setIsAddBudgetOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof budgetFormSchema>>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: {
      categoryId: "",
      amount: "",
      period: "monthly",
    },
  });

  // Fetch budgets
  const { data: budgets = [], isLoading: budgetsLoading, error: budgetsError } = useQuery({
    queryKey: ["/api/budgets"],
    retry: false,
  });

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ["/api/categories"],
    retry: false,
  });

  // Create budget mutation
  const createBudgetMutation = useMutation({
    mutationFn: async (data: z.infer<typeof budgetFormSchema>) => {
      const now = new Date();
      const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      await apiRequest("POST", "/api/budgets", {
        ...data,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budgets"] });
      toast({
        title: "Success",
        description: "Budget created successfully",
      });
      form.reset();
      setIsAddBudgetOpen(false);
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
      toast({
        title: "Error",
        description: "Failed to create budget",
        variant: "destructive",
      });
    },
  });

  // Update budget mutation
  const updateBudgetMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: Partial<z.infer<typeof budgetFormSchema>> }) => {
      await apiRequest("PUT", `/api/budgets/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budgets"] });
      toast({
        title: "Success",
        description: "Budget updated successfully",
      });
      setEditingBudget(null);
      form.reset();
      setIsAddBudgetOpen(false);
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
      toast({
        title: "Error",
        description: "Failed to update budget",
        variant: "destructive",
      });
    },
  });

  // Delete budget mutation
  const deleteBudgetMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/budgets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budgets"] });
      toast({
        title: "Success",
        description: "Budget deleted successfully",
      });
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
      toast({
        title: "Error",
        description: "Failed to delete budget",
        variant: "destructive",
      });
    },
  });

  // Handle unauthorized error
  useEffect(() => {
    if (budgetsError && isUnauthorizedError(budgetsError as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [budgetsError, toast]);

  const onSubmit = (data: z.infer<typeof budgetFormSchema>) => {
    if (editingBudget) {
      updateBudgetMutation.mutate({ id: editingBudget.id, data });
    } else {
      createBudgetMutation.mutate(data);
    }
  };

  const startEdit = (budget: any) => {
    setEditingBudget(budget);
    form.reset({
      categoryId: budget.categoryId,
      amount: budget.amount,
      period: budget.period,
    });
    setIsAddBudgetOpen(true);
  };

  const totalBudget = budgets.reduce((sum: number, budget: any) => sum + parseFloat(budget.amount), 0);
  const activeBudgets = budgets.filter((budget: any) => budget.isActive === "true");

  if (budgetsLoading) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <div className="h-8 bg-muted rounded w-48 mb-2 skeleton"></div>
          <div className="h-4 bg-muted rounded w-96 skeleton"></div>
        </div>
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-muted rounded-lg skeleton"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">Budgets</h2>
            <p className="text-sm text-muted-foreground">
              Set spending limits and track your progress by category
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingBudget(null);
              form.reset();
              setIsAddBudgetOpen(true);
            }}
            className="bg-gradient-to-r from-primary to-accent"
            data-testid="button-add-budget"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Budget
          </Button>
        </div>
      </header>

      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Budgets</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-total-budgets">
                    ₹{totalBudget.toLocaleString()}
                  </p>
                </div>
                <Target className="w-8 h-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Budgets</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-active-budgets">
                    {activeBudgets.length}
                  </p>
                </div>
                <BarChart3 className="w-8 h-8 text-success" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Categories</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-budget-categories">
                    {new Set(budgets.map((b: any) => b.categoryId)).size}
                  </p>
                </div>
                <Calendar className="w-8 h-8 text-warning" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Budgets List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Your Budgets</span>
              <Badge variant="secondary">
                {budgets.length} total
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {budgets.length === 0 ? (
              <div className="text-center py-12">
                <Target className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No budgets set up yet</h3>
                <p className="text-muted-foreground mb-6">
                  Create your first budget to start tracking your spending limits
                </p>
                <Button
                  onClick={() => setIsAddBudgetOpen(true)}
                  data-testid="button-add-first-budget"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First Budget
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {budgets.map((budget: any) => {
                  const category = categories.find((c: any) => c.id === budget.categoryId);
                  const budgetAmount = parseFloat(budget.amount);
                  const spentAmount = 0; // This would need to be calculated from actual transactions
                  const progress = spentAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0;
                  const categoryKey = category?.type || "other";
                  const color = categoryColors[categoryKey as keyof typeof categoryColors] || categoryColors.other;

                  return (
                    <div key={budget.id} className="p-6 border border-border rounded-lg">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <span
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                          <div>
                            <h3 className="font-semibold text-foreground">
                              {category?.name || "Unknown Category"}
                            </h3>
                            <p className="text-sm text-muted-foreground capitalize">
                              {budget.period} budget • {budget.isActive === "true" ? "Active" : "Inactive"}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => startEdit(budget)}
                            data-testid={`button-edit-budget-${budget.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deleteBudgetMutation.mutate(budget.id)}
                            disabled={deleteBudgetMutation.isPending}
                            data-testid={`button-delete-budget-${budget.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Progress</span>
                          <span className="text-sm font-medium">
                            ₹{spentAmount.toLocaleString()} / ₹{budgetAmount.toLocaleString()}
                          </span>
                        </div>

                        <Progress value={progress} className="h-3" />

                        <div className="flex items-center justify-between">
                          <Badge variant={progress >= 90 ? "destructive" : progress >= 75 ? "secondary" : "default"}>
                            {progress.toFixed(0)}% used
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            ₹{(budgetAmount - spentAmount).toLocaleString()} remaining
                          </span>
                        </div>

                        {progress >= 90 && (
                          <Alert>
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription>
                              You're approaching your budget limit for this category.
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Budget Tips */}
        <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Budget Tips
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="font-medium text-foreground">50/30/20 Rule</h4>
                <p className="text-sm text-muted-foreground">
                  Allocate 50% for needs, 30% for wants, and 20% for savings and debt repayment.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-foreground">Review Regularly</h4>
                <p className="text-sm text-muted-foreground">
                  Check your budget progress weekly and adjust as needed based on your spending patterns.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-foreground">Start Small</h4>
                <p className="text-sm text-muted-foreground">
                  Begin with one or two categories and gradually expand your budgeting coverage.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-foreground">Emergency Buffer</h4>
                <p className="text-sm text-muted-foreground">
                  Add a 10-15% buffer to your budgets to account for unexpected expenses.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add/Edit Budget Modal */}
      <Dialog open={isAddBudgetOpen} onOpenChange={setIsAddBudgetOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingBudget ? "Edit Budget" : "Create New Budget"}
            </DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-budget-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((category: any) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Budget Amount</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                        <Input
                          {...field}
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="pl-8"
                          data-testid="input-budget-amount"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="period"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Budget Period</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-budget-period">
                          <SelectValue placeholder="Select period" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setIsAddBudgetOpen(false);
                    setEditingBudget(null);
                    form.reset();
                  }}
                  data-testid="button-cancel-budget"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={createBudgetMutation.isPending || updateBudgetMutation.isPending}
                  data-testid="button-save-budget"
                >
                  {createBudgetMutation.isPending || updateBudgetMutation.isPending
                    ? "Saving..."
                    : editingBudget
                    ? "Update Budget"
                    : "Create Budget"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
