import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface TransactionListProps {
  transactions: any[];
  categories: any[];
  accounts: any[];
}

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

export default function TransactionList({ transactions, categories, accounts }: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Recent Transactions</h3>
            <Button variant="outline" size="sm" data-testid="button-add-first-transaction">
              Add Transaction
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-muted-foreground mb-4">No transactions yet</p>
          <p className="text-sm text-muted-foreground">
            Start tracking your finances by adding your first transaction
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Recent Transactions</h3>
          <Button variant="outline" size="sm" data-testid="button-view-all-transactions">
            View All
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {transactions.slice(0, 8).map((transaction) => {
            const category = categories.find(c => c.id === transaction.categoryId);
            const account = accounts.find(a => a.id === transaction.accountId);
            const categoryType = category?.type || "other";
            const IconComponent = categoryIcons[categoryType as keyof typeof categoryIcons] || MoreHorizontal;
            const categoryClass = categoryClasses[categoryType as keyof typeof categoryClasses] || "category-other";
            
            return (
              <div 
                key={transaction.id} 
                className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                data-testid={`transaction-${transaction.id}`}
              >
                <div className={`p-2.5 rounded-lg ${categoryClass}`}>
                  <IconComponent className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {transaction.description || transaction.merchant || category?.name || "Transaction"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {category?.name || "Other"} • {" "}
                    {transaction.date ? formatDistanceToNow(new Date(transaction.date), { addSuffix: true }) : "Unknown date"}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold flex items-center gap-1 ${
                    transaction.type === "income" ? "text-success" : "text-destructive"
                  }`}>
                    {transaction.type === "income" ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                    {transaction.type === "income" ? "+" : "-"}₹{parseFloat(transaction.amount).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {account?.name || "Unknown Account"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
