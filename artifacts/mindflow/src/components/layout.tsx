import { Link, useLocation } from "wouter";
import { LayoutDashboard, Heart, BookOpen, Headphones, Mic, Bot, Sun, TrendingUp, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { VineLogo } from "@/components/vine-logo";

const NAV_ITEMS = [
  { href: "/",              label: "Home",           icon: LayoutDashboard, color: "#4285F4", bg: "#E8F0FE", mobile: true  },
  { href: "/gratitude",    label: "Gratitude",       icon: Heart,           color: "#EA4335", bg: "#FCE8E6", mobile: true  },
  { href: "/stories",      label: "My Stories",      icon: BookOpen,        color: "#FBBC04", bg: "#FEF3CD", mobile: false },
  { href: "/affirmations", label: "Affirmations",    icon: Headphones,      color: "#34A853", bg: "#E6F4EA", mobile: true  },
  { href: "/voice",        label: "Voice",           icon: Mic,             color: "#4285F4", bg: "#E8F0FE", mobile: true  },
  { href: "/voice-bot",    label: "Voice Bot",       icon: Bot,             color: "#EA4335", bg: "#FCE8E6", mobile: false },
  { href: "/ritual",       label: "Morning Ritual",  icon: Sun,             color: "#FBBC04", bg: "#FEF3CD", mobile: true  },
  { href: "/progress",     label: "Progress",        icon: TrendingUp,      color: "#34A853", bg: "#E6F4EA", mobile: true  },
];

function BrandName() {
  const letters = [
    { ch: "R", cls: "brand-letter-blue"   },
    { ch: "e", cls: "brand-letter-red"    },
    { ch: "b", cls: "brand-letter-yellow" },
    { ch: "u", cls: "brand-letter-green"  },
    { ch: "i", cls: "brand-letter-blue"   },
    { ch: "l", cls: "brand-letter-red"    },
    { ch: "d", cls: "brand-letter-yellow" },
    { ch: " ", cls: ""                    },
    { ch: "Y", cls: "brand-letter-green"  },
    { ch: "o", cls: "brand-letter-blue"   },
    { ch: "u", cls: "brand-letter-red"    },
  ];
  return (
    <span className="text-xl font-extrabold tracking-tight select-none" style={{ fontFamily: "'Nunito', sans-serif" }}>
      {letters.map((l, i) => (
        <span key={i} className={l.cls}>{l.ch}</span>
      ))}
    </span>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-sidebar flex flex-col justify-between hidden md:flex z-10">
        <div className="p-5">
          {/* Logo */}
          <div className="flex items-center gap-2.5 mb-8 px-2">
            <VineLogo size={36} />
            <BrandName />
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-sm font-semibold",
                    isActive
                      ? "font-bold"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                  style={isActive ? { background: item.bg, color: item.color } : {}}
                >
                  <Icon className="w-5 h-5 shrink-0" style={isActive ? { color: item.color } : {}} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-border">
          <Link
            href="/settings"
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-sm font-semibold",
              location === "/settings"
                ? "bg-[#E8F0FE] text-[#4285F4] font-bold"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Settings className="w-5 h-5" />
            Settings
          </Link>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-white z-50 flex justify-around items-center px-2 py-2">
        {NAV_ITEMS.filter((item) => item.mobile).map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl" style={isActive ? { color: item.color } : { color: "#5f6368" }}>
              <Icon className="w-6 h-6" />
              <span className="text-[10px] font-semibold">{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-[#f8f9fa]">
        {/* Mobile Top Header */}
        <div className="md:hidden sticky top-0 z-40 bg-white border-b border-border px-4 py-3 flex items-center gap-2.5 shadow-sm">
          <VineLogo size={32} />
          <BrandName />
        </div>
        <div className="md:p-8 p-4 pt-5 pb-28 md:pb-8 max-w-5xl mx-auto min-h-full">
          {children}
        </div>
      </main>
    </div>
  );
}
