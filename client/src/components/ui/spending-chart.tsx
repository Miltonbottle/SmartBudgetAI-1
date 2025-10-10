import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);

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

export default function SpendingChart() {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<Chart | null>(null);

  const { data: spendingData, isLoading } = useQuery({
    queryKey: ["/api/analytics/spending-by-category", { 
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1
    }],
    retry: false,
  });

  useEffect(() => {
    if (!chartRef.current || !spendingData || isLoading) return;

    // Destroy existing chart
    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    const ctx = chartRef.current.getContext("2d");
    if (!ctx) return;

    const labels = spendingData.map((item: any) => item.categoryName || "Other");
    const data = spendingData.map((item: any) => parseFloat(item.totalAmount || 0));
    const colors = spendingData.map((item: any) => 
      categoryColors[item.categoryName?.toLowerCase().replace(/[^a-z]/g, '') as keyof typeof categoryColors] || categoryColors.other
    );

    chartInstance.current = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors,
          borderWidth: 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              padding: 15,
              usePointStyle: true,
              font: {
                family: "Inter",
              },
            },
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const label = context.label || "";
                const value = context.parsed || 0;
                return `${label}: ₹${value.toLocaleString()}`;
              },
            },
          },
        },
        cutout: "70%",
      },
    });

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [spendingData, isLoading]);

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold">Spending by Category</CardTitle>
            <p className="text-sm text-muted-foreground">
              {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </p>
          </div>
          <select className="px-3 py-2 rounded-lg border border-border bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring">
            <option>This Month</option>
            <option>Last Month</option>
            <option>Last 3 Months</option>
            <option>This Year</option>
          </select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-80 relative">
          {isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : spendingData?.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center text-center">
              <div>
                <p className="text-muted-foreground mb-2">No spending data available</p>
                <p className="text-sm text-muted-foreground">Add some transactions to see your spending breakdown</p>
              </div>
            </div>
          ) : (
            <canvas ref={chartRef} data-testid="chart-spending-categories" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
