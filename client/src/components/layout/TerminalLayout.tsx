import React, { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  TrendingUp, 
  Wallet, 
  Trophy, 
  Menu,
  X,
  ChevronRight,
  Radar,
  FileText,
  Calculator,
  Database,
  Moon,
  Sun,
  BarChart3,
  LogIn,
  LogOut,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { usePrivy } from "@privy-io/react-auth";
import { FeedbackWidget } from "@/components/FeedbackWidget";

function getSessionId() {
  let id = sessionStorage.getItem("bespoke-session-id");
  if (!id) {
    id = Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem("bespoke-session-id", id);
  }
  return id;
}

interface NavItemProps {
  href: string;
  icon: React.ElementType;
  label: string;
  active?: boolean;
  collapsed?: boolean;
  onClick?: () => void;
}

const NavItem = ({ href, icon: Icon, label, active, collapsed, onClick }: NavItemProps) => (
  <Link href={href} onClick={onClick} className={cn(
      "flex items-center gap-3 px-4 py-2.5 transition-all duration-150 group cursor-pointer mx-1.5 my-0.5 rounded-xl",
      active 
        ? "bg-white/[0.08] text-white font-semibold" 
        : "text-white/40 hover:text-white/80 hover:bg-white/[0.04]",
      collapsed && "justify-center px-2"
    )}>
      <Icon size={16} className={cn("transition-colors", active ? "text-white" : "text-white/40 group-hover:text-white/70")} />
      {!collapsed && <span className="text-[13px] tracking-tight">{label}</span>}
  </Link>
);

const MAIN_NAV_ITEMS = [
  { href: "/scout", icon: Radar, label: "Intelligence" },
  { href: "/markets", icon: TrendingUp, label: "Markets" },
  { href: "/", icon: LayoutDashboard, label: "Terminal" },
  { href: "/vaults", icon: Trophy, label: "Mini-Leagues" },
  { href: "/portfolio", icon: Wallet, label: "Portfolio" },
];

const SECONDARY_NAV_ITEMS = [
  { href: "/research", icon: FileText, label: "Analysis" },
  { href: "/simulations", icon: Calculator, label: "Transfers & Squad" },
  { href: "/history", icon: Database, label: "Player Data" },
];

const ALL_NAV_ITEMS = [...MAIN_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];

export function TerminalLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isLoading: authLoading, isAuthenticated: isLoggedIn, logout } = useAuth();
  const { login } = usePrivy();
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('bespoke-dark-mode');
      if (stored !== null) return stored === 'true';
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('bespoke-dark-mode', String(isDark));
  }, [isDark]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  useEffect(() => {
    const sid = getSessionId();
    fetch("/api/status/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: sid, page: location }),
    }).catch(() => {});

    const interval = setInterval(() => {
      fetch("/api/status/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sid }),
      }).catch(() => {});
    }, 60000);

    return () => clearInterval(interval);
  }, [location]);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20 flex flex-col h-screen overflow-hidden transition-colors duration-300">
      
      <header className="h-12 bg-background/80 backdrop-blur-xl border-b border-white/[0.04] flex items-center justify-between px-4 sm:px-5 shrink-0 z-50 transition-colors duration-300">
         <div className="flex items-center gap-2 sm:gap-4">
            <button 
              className="md:hidden p-1.5 -ml-1 hover:bg-white/[0.06] rounded-xl transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2">
               <div className="w-5 h-5 sm:w-6 sm:h-6 bg-white/[0.1] rounded-lg flex items-center justify-center">
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-foreground transform rotate-45 rounded-[3px]" />
               </div>
               <span className="font-semibold text-base sm:text-lg tracking-tight text-foreground">Signal</span>
               <span className="text-[9px] sm:text-[10px] uppercase bg-white/[0.06] px-1.5 py-0.5 rounded-full font-mono text-foreground/40">Beta</span>
            </div>
         </div>

         <div className="flex items-center gap-2 sm:gap-3">
             <Link
               href="/status"
               className={cn(
                 "p-1.5 hover:bg-white/[0.06] rounded-xl transition-colors border border-transparent hover:border-white/[0.04]",
                 location === "/status" && "bg-white/[0.08] border-white/[0.04]"
               )}
               data-testid="button-status"
             >
               <BarChart3 className="w-4 h-4" />
             </Link>
             <button 
               onClick={() => setIsDark(!isDark)}
               className="p-1.5 hover:bg-white/[0.06] rounded-xl transition-colors border border-transparent hover:border-white/[0.04] normal-case tracking-normal"
               data-testid="button-theme-toggle"
             >
               {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
             </button>
             <div className="hidden sm:block h-6 w-px bg-white/10" />
             {!authLoading && (
               isLoggedIn && user ? (
                 <div className="flex items-center gap-2">
                   <div className="flex items-center gap-1.5">
                     {user.profileImageUrl ? (
                       <img src={user.profileImageUrl} alt="" className="w-5 h-5 rounded-full" />
                     ) : (
                       <User className="w-4 h-4 text-white/40" />
                     )}
                     <span className="hidden sm:inline text-xs text-white/50 truncate max-w-[160px]" data-testid="text-username">
                       {user.displayName || "User"}
                     </span>
                   </div>
                   <button
                     onClick={() => logout()}
                     className="p-1.5 hover:bg-white/[0.06] rounded-xl transition-colors border border-transparent hover:border-white/[0.04] normal-case tracking-normal"
                     data-testid="button-logout"
                     title="Log out"
                   >
                     <LogOut className="w-4 h-4" />
                   </button>
                 </div>
               ) : (
                 <button
                   onClick={() => login()}
                   className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium hover:bg-white/[0.06] transition-colors border border-white/[0.04] rounded-xl normal-case tracking-normal"
                   data-testid="button-login"
                 >
                   <LogIn className="w-3.5 h-3.5" />
                   <span className="hidden sm:inline">Sign in</span>
                 </button>
               )
             )}
             <button 
               className="hidden md:block p-1 normal-case tracking-normal" 
               onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
             >
               <Menu className="w-5 h-5 cursor-pointer text-foreground" />
             </button>
         </div>
      </header>

      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-12 z-40" onClick={() => setMobileMenuOpen(false)}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <nav 
            className="absolute left-0 top-0 bottom-0 w-64 bg-background/95 backdrop-blur-md border-r border-white/[0.04] flex flex-col overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-1 py-3">
              {ALL_NAV_ITEMS.map(item => (
                <NavItem
                  key={item.href}
                  href={item.href}
                  icon={item.icon}
                  label={item.label}
                  active={location === item.href}
                  onClick={() => setMobileMenuOpen(false)}
                />
              ))}
            </div>
          </nav>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <aside className={cn(
          "hidden md:flex bg-white/[0.01] backdrop-blur-sm border-r border-white/[0.04] flex-col transition-all duration-300",
          sidebarCollapsed ? "w-14" : "w-52"
        )}>
          <div className="flex-1 py-4 space-y-0.5">
            {MAIN_NAV_ITEMS.map(item => (
              <NavItem
                key={item.href}
                href={item.href}
                icon={item.icon}
                label={item.label}
                active={location === item.href}
                collapsed={sidebarCollapsed}
              />
            ))}
          </div>

          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="h-10 border-t border-white/[0.04] flex items-center justify-center text-foreground/50 hover:text-foreground hover:bg-white/[0.04] rounded-t-xl transition-colors normal-case tracking-normal"
          >
            <ChevronRight className={cn("w-4 h-4 transition-transform", sidebarCollapsed ? "" : "rotate-180")} />
          </button>
        </aside>

        <main className="flex-1 bg-background flex flex-col min-w-0 overflow-hidden relative">
            {children}

            <FeedbackWidget />

            <div className="flex h-10 border-t border-white/[0.04] bg-background/80 backdrop-blur-xl shrink-0 items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3">
              {SECONDARY_NAV_ITEMS.map(item => {
                const Icon = item.icon;
                const isActive = location === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-testid={`button-secondary-nav-${item.label.toLowerCase().replace(/\s/g, "-")}`}
                    className={cn(
                      "flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-xl transition-all text-[11px] sm:text-xs",
                      isActive
                        ? "text-white bg-white/[0.08] font-semibold"
                        : "text-white/35 hover:text-white/70 hover:bg-white/[0.04]"
                    )}
                  >
                    <Icon size={13} />
                    <span className="hidden sm:inline">{item.label}</span>
                  </Link>
                );
              })}
            </div>
        </main>
      </div>
    </div>
  );
}
