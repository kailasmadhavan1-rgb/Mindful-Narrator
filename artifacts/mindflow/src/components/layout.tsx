import { Link, useLocation } from "wouter";
import { Compass, BookHeart, BookOpen, Volume2, Mic, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: Compass },
  { href: "/gratitude", label: "Gratitude", icon: BookHeart },
  { href: "/stories", label: "Stories", icon: BookOpen },
  { href: "/affirmations", label: "Affirmations", icon: Volume2 },
  { href: "/voice", label: "Voice", icon: Mic },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden selection:bg-primary/30">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-sidebar/50 backdrop-blur-xl flex flex-col justify-between hidden md:flex z-10 relative">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center glow">
              <div className="w-3 h-3 rounded-full bg-primary pulse-slow" />
            </div>
            <span className="font-serif text-xl tracking-wide font-medium text-sidebar-foreground">MindFlow</span>
          </div>

          <nav className="space-y-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group",
                    isActive 
                      ? "bg-primary/10 text-primary font-medium" 
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  )}
                >
                  <Icon className={cn("w-5 h-5 transition-transform duration-300", isActive ? "scale-110" : "group-hover:scale-110")} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          <Link
            href="/settings"
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group",
              location === "/settings" 
                ? "bg-primary/10 text-primary font-medium" 
                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            )}
          >
            <Settings className="w-5 h-5 transition-transform duration-300 group-hover:rotate-45" />
            Settings
          </Link>
        </div>
      </aside>

      {/* Mobile Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-background/80 backdrop-blur-xl z-50 px-6 py-4 flex justify-between items-center pb-safe">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          
          return (
            <Link key={item.href} href={item.href} className="flex flex-col items-center gap-1 p-2">
              <Icon className={cn("w-6 h-6", isActive ? "text-primary" : "text-muted-foreground")} />
              <div className={cn("w-1 h-1 rounded-full transition-all", isActive ? "bg-primary" : "bg-transparent")} />
            </Link>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative z-0">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background opacity-50" />
        <div className="md:p-10 p-6 pb-32 md:pb-10 max-w-5xl mx-auto relative min-h-full">
          {children}
        </div>
      </main>
    </div>
  );
}
