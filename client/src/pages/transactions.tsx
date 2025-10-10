import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AddTransactionModal from "@/components/ui/add-transaction-modal";
import {
  Utensils,
  Car,
  ShoppingBag,
  Film,
  Home,
  Zap,
  Heart,
  Book,
  MoreHorizontal,
  TrendingUp,
  TrendingDown,
  Search,
  Filter,
  Plus,
  Edit,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const categoryIcons = {
  food: Utensils,
  transport: Car,
  shopping: ShoppingBag,
  entertainment: Film,
  rent: Home,
  utilities: Zap,
  healthcare: Heart,
  education: Book,
  other: MoreHorizontal,
};

const categoryClasses = {
  food: "category-food",
  transport: "category-transport",
  shopping: "category-shopping",
  entertainment: "category-entertainment",
  rent: "category-rent",
  utilities: "category-utilities",
  healthcare: "category-healthcare",
  education: "category-education",
  other: "category-other",
};

export default function Transactions() {
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch transactions
  const { data: transactions = [], isLoading: transactionsLoading, error: transactionsError } = useQuery({
    queryKey: ["/api/transactions", { limit: 100 }],
    retry: false,
  });

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ["/api/categories"],
    retry: false,
  });

  // Fetch accounts
  const { data: accounts = [] } = useQuery({
    queryKey: ["/api/accounts"],
    retry: false,
  });

  // Delete transaction mutation
  const deleteTransactionMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/transactions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/summary"] });
      toast({
        title: "Success",
        description: "Transaction deleted successfully",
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
        description: "Failed to delete transaction",
        variant: "destructive",
      });
    },
  });

  // Handle unauthorized error
  useEffect(() => {
    if (transactionsError && isUnauthorizedError(transactionsError as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [transactionsError, toast]);

  // Filter transactions
  const filteredTransactions = transactions.filter((transaction: any) => {
    const category = categories.find((c: any) => c.id === transaction.categoryId);
    const account = accounts.find((a: any) => a.id === transaction.accountId);
    
    const matchesSearch = searchTerm === "" || 
      (transaction.description && transaction.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (transaction.merchant && transaction.merchant.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (category?.name && category.name.toLowerCase().includes(searchTerm.toLowerCase()));
      
    const matchesCategory = filterCategory === "all" || category?.id === filterCategory;
    const matchesType = filterType === "all" || transaction.type === filterType;
    
    return matchesSearch && matchesCategory && matchesType;
  });

  // Calculate totals
  const totalIncome = filteredTransactions
    .filter((t: any) => t.type === "income")
    .reduce((sum: number, t: any) => sum + parseFloat(t.amount), 0);
    
  const totalExpenses = filteredTransactions
    .filter((t: any) => t.type === "expense")
    .reduce((sum: number, t: any) => sum + parseFloat(t.amount), 0);

  if (transactionsLoading) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <div className="h-8 bg-muted rounded w-48 mb-2 skeleton"></div>
          <div className="h-4 bg-muted rounded w-96 skeleton"></div>
        </div>
        <div className="space-y-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-16 bg-muted rounded-lg skeleton"></div>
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
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">Transactions</h2>
            <p className="text-sm text-muted-foreground">
              Track and manage all your financial transactions
            </p>
          </div>
          <Button
            onClick={() => setIsAddTransactionOpen(true)}
            className="bg-gradient-to-r from-primary to-accent"
            data-testid="button-add-transaction"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Transaction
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
                  <p className="text-sm font-medium text-muted-foreground">Total Income</p>
                  <p className="text-2xl font-bold text-success" data-testid="text-total-income">
                    ₹{totalIncome.toLocaleString()}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-success" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Expenses</p>
                  <p className="text-2xl font-bold text-destructive" data-testid="text-total-expenses">
                    ₹{totalExpenses.toLocaleString()}
                  </p>
                </div>
                <TrendingDown className="w-8 h-8 text-destructive" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Net Balance</p>
                  <p className={`text-2xl font-bold ${
                    totalIncome - totalExpenses >= 0 ? "text-success" : "text-destructive"
                  }`} data-testid="text-net-balance">
                    ₹{(totalIncome - totalExpenses).toLocaleString()}
                  </p>
                </div>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  totalIncome - totalExpenses >= 0 ? "bg-success/10" : "bg-destructive/10"
                }`}>
                  <span className="text-sm font-bold">
                    {totalIncome - totalExpenses >= 0 ? "+" : "-"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search transactions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    data-testid="input-search-transactions"
                  />
                </div>
              </div>
              
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-full sm:w-48" data-testid="select-filter-category">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category: any) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-full sm:w-32" data-testid="select-filter-type">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Transactions List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Transactions ({filteredTransactions.length})</span>
              <Filter className="w-4 h-4 text-muted-foreground" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredTransactions.length === 0 ? (
              <div className="text-center py-8">
                {transactions.length === 0 ? (
                  <>
                    <p className="text-muted-foreground mb-4">No transactions yet</p>
                    <Button
                      onClick={() => setIsAddTransactionOpen(true)}
                      data-testid="button-add-first-transaction"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Your First Transaction
                    </Button>
                  </>
                ) : (
                  <p className="text-muted-foreground">No transactions match your filters</p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredTransactions.map((transaction: any) => {
                  const category = categories.find((c: any) => c.id === transaction.categoryId);
                  const account = accounts.find((a: any) => a.id === transaction.accountId);
                  const categoryType = category?.type || "other";
                  const IconComponent = categoryIcons[categoryType as keyof typeof categoryIcons] || MoreHorizontal;
                  const categoryClass = categoryClasses[categoryType as keyof typeof categoryClasses] || "category-other";

                  return (
                    <div
                      key={transaction.id}
                      className="flex items-center gap-4 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                      data-testid={`transaction-${transaction.id}`}
                    >
                      <div className={`p-2.5 rounded-lg ${categoryClass}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {transaction.description || transaction.merchant || category?.name || "Transaction"}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs">
                            {category?.name || "Other"}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {account?.name || "Unknown Account"}
                          </Badge>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className={`text-lg font-bold flex items-center gap-1 ${
                          transaction.type === "income" ? "text-success" : "text-destructive"
                        }`}>
                          {transaction.type === "income" ? "+" : "-"}₹{parseFloat(transaction.amount).toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {transaction.date ? formatDistanceToNow(new Date(transaction.date), { addSuffix: true }) : "Unknown date"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" data-testid={`button-edit-${transaction.id}`}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteTransactionMutation.mutate(transaction.id)}
                          disabled={deleteTransactionMutation.isPending}
                          data-testid={`button-delete-${transaction.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AddTransactionModal
        isOpen={isAddTransactionOpen}
        onClose={() => setIsAddTransactionOpen(false)}
        categories={categories}
        accounts={accounts}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
          queryClient.invalidateQueries({ queryKey: ["/api/dashboard/summary"] });
          setIsAddTransactionOpen(false);
        }}
      />
    </>
  );
}
