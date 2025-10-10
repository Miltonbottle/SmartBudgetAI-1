import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Home, Receipt, Lightbulb, User, Plus } from "lucide-react";

const navigation = [
  { name: "Home", href: "/", icon: Home },
  { name: "Activity", href: "/transactions", icon: Receipt },
  { name: "Insights", href: "/insights", icon: Lightbulb },
  { name: "Profile", href: "/accounts", icon: User },
];

export default function MobileNav() {
  const [location] = useLocation();

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border">
      <div className="flex items-center justify-around py-2">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-2 transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
              data-testid={`mobile-nav-${item.name.toLowerCase()}`}
            >
              <item.icon className="w-6 h-6" />
              <span className="text-xs font-medium">{item.name}</span>
            </Link>
          );
        })}
        
        {/* Add Transaction FAB */}
        <button className="flex flex-col items-center -mt-8" data-testid="button-mobile-add-transaction">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg">
            <Plus className="w-7 h-7 text-primary-foreground" />
          </div>
        </button>
      </div>
    </div>
  );
}
