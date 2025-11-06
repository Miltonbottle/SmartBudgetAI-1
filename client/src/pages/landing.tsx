import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calculator, TrendingUp, Shield, Smartphone, Brain, Receipt } from "lucide-react";
import api from "@/lib/api";
import { useLocation } from "wouter";

export default function Landing() {
  const [, setLocation] = useLocation();
  const apiUrl = (import.meta.env.VITE_API_URL as string) || window.location.origin;

  // Attempt a JSON API login (works for local dev). On success navigate SPA-root.
  // If the API call fails (or production redirect is required), fall back to a full redirect.
  const handleLogin = async () => {
    try {
      await api.get("/api/login");
      // ensure SPA navigation so cookies/session apply and client loads authenticated state
      setLocation("/");
    } catch (err) {
      // Fall back to full redirect using configured URL
      window.location.href = `${apiUrl}/api/login`;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <header className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent mb-6">
            <Calculator className="w-10 h-10 text-primary-foreground" />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-4">
            SmartBudget AI
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Intelligent personal finance tracker with AI-powered insights to help you manage your money smarter
          </p>
          <Button
            size="lg"
            className="px-8 py-3 text-lg font-semibold"
            onClick={handleLogin}
            data-testid="button-login"
          >
            Get Started - Sign In
          </Button>
        </header>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card className="card-hover">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Smart Analytics</h3>
              <p className="text-muted-foreground text-sm">
                Get AI-powered insights into your spending patterns and financial trends
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Shield className="w-6 h-6 text-success" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Budget Tracking</h3>
              <p className="text-muted-foreground text-sm">
                Set budgets by category and get alerts when you're approaching limits
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Smartphone className="w-6 h-6 text-warning" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Multi-Platform</h3>
              <p className="text-muted-foreground text-sm">
                Access your finances anywhere with our responsive web design
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Brain className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">AI Recommendations</h3>
              <p className="text-muted-foreground text-sm">
                Get personalized budget suggestions based on your spending history
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Receipt className="w-6 h-6 text-destructive" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Receipt Scanner</h3>
              <p className="text-muted-foreground text-sm">
                Upload receipts and let AI automatically categorize your expenses
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-purple-500/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Calculator className="w-6 h-6 text-purple-500" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Multiple Accounts</h3>
              <p className="text-muted-foreground text-sm">
                Manage bank accounts, credit cards, and cash all in one place
              </p>
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <Card className="bg-gradient-to-r from-primary to-accent text-primary-foreground">
          <CardContent className="p-8 text-center">
            <h2 className="text-3xl font-bold mb-4">Take Control of Your Finances Today</h2>
            <p className="text-lg opacity-90 mb-6 max-w-2xl mx-auto">
              Join thousands of users who have transformed their financial lives with SmartBudget AI
            </p>
            <Button
              variant="secondary"
              size="lg"
              className="px-8 py-3 text-lg font-semibold"
              onClick={handleLogin}
              data-testid="button-cta-login"
            >
              Start Your Financial Journey
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
