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
  BarChart3,
  LogIn,
  LogOut,
  User,
  Settings,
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
  { href: "/", icon: LayoutDashboard, label: "FPL Analytics" },
  { href: "/vaults", icon: Trophy, label: "Mini-Leagues" },
  { href: "/portfolio", icon: Wallet, label: "Portfolio" },
];

const SECONDARY_NAV_ITEMS = [
  { href: "/research", icon: FileText, label: "Analysis" },
  { href: "/simulations", icon: Calculator, label: "Transfers & Squad" },
  { href: "/history", icon: Database, label: "Player Data" },
];

const ALL_NAV_ITEMS = [...MAIN_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];

const FPL_PAGES = ["/", "/research", "/simulations", "/history"];

const MOBILE_TAB_ITEMS = [
  { href: "/", icon: LayoutDashboard, label: "FPL" },
  { href: "/scout", icon: Radar, label: "Scout" },
  { href: "/markets", icon: TrendingUp, label: "Markets" },
  { href: "/simulations", icon: Calculator, label: "Transfers" },
  { href: "/settings", icon: Settings, label: "More" },
];

export function TerminalLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isLoading: authLoading, isAuthenticated: isLoggedIn, logout } = useAuth();
  const { login } = usePrivy();

  const isEmbed = location.startsWith("/embed/");

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  useEffect(() => {
    if (isEmbed) return;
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
  }, [location, isEmbed]);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileMenuOpen]);

  if (isEmbed) {
    return (
      <div className="min-h-screen bg-background text-foreground overflow-auto" style={{ background: "linear-gradient(135deg, #0a0a0f 0%, #0d0d18 40%, #0f0a1a 70%, #0a0a0f 100%)" }}>
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen text-foreground selection:bg-primary/20 flex flex-col h-[100dvh] overflow-hidden transition-colors duration-300 md:pb-0 pb-14" style={{ background: "linear-gradient(135deg, #0a0a0f 0%, #0d0d18 40%, #0f0a1a 70%, #0a0a0f 100%)" }}>
      
      <header className="h-12 bg-white/[0.02] backdrop-blur-xl flex items-center justify-between px-4 sm:px-5 shrink-0 z-50 transition-colors duration-300">
         <div className="flex items-center gap-2 sm:gap-4">
            <button 
              className="md:hidden p-1.5 -ml-1 hover:bg-white/[0.06] rounded-xl transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center">
               <img src="/signal-logo.png" alt="Signal" className="h-20 sm:h-24 w-auto" style={{ filter: "invert(1) brightness(2) drop-shadow(0 0 1px rgba(255,255,255,0.4))", objectFit: "contain", margin: "-24px -12px" }} />
            </div>
         </div>

         <div className="flex items-center gap-2 sm:gap-3">
             {!authLoading && (
               isLoggedIn && user ? (
                 <div className="flex items-center gap-2">
                   <Link
                     href="/settings"
                     className="flex items-center gap-1.5 hover:bg-white/[0.06] rounded-xl px-2 py-1 transition-colors"
                     data-testid="link-settings"
                   >
                     {user.profileImageUrl ? (
                       <img src={user.profileImageUrl} alt="" className="w-5 h-5 rounded-full" />
                     ) : (
                       <User className="w-4 h-4 text-white/40" />
                     )}
                     <span className="hidden sm:inline text-xs text-white/50 truncate max-w-[160px]" data-testid="text-username">
                       {user.displayName || "User"}
                     </span>
                   </Link>
                   <button
                     onClick={() => logout()}
                     className="p-1.5 hover:bg-white/[0.06] rounded-xl transition-colors normal-case tracking-normal"
                     data-testid="button-logout"
                     title="Log out"
                   >
                     <LogOut className="w-4 h-4" />
                   </button>
                 </div>
               ) : (
                 <button
                   onClick={() => login()}
                   className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] transition-colors rounded-xl normal-case tracking-normal"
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
            className="absolute left-0 top-0 bottom-0 w-64 bg-background/95 backdrop-blur-md shadow-xl shadow-black/40 flex flex-col overflow-y-auto"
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
          "hidden md:flex bg-white/[0.01] backdrop-blur-sm flex-col transition-all duration-300",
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
            className="h-10 bg-white/[0.02] flex items-center justify-center text-foreground/50 hover:text-foreground hover:bg-white/[0.04] rounded-t-xl transition-colors normal-case tracking-normal"
          >
            <ChevronRight className={cn("w-4 h-4 transition-transform", sidebarCollapsed ? "" : "rotate-180")} />
          </button>
        </aside>

        <main className="flex-1 bg-background flex flex-col min-w-0 overflow-hidden relative pb-[env(safe-area-inset-bottom)]">
            {children}

            <div className="hidden md:flex fixed bottom-4 left-4 z-50 items-center gap-1">
              <Link
                href="/status"
                className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                  location === "/status"
                    ? "bg-white/[0.08] text-white/50"
                    : "bg-transparent hover:bg-white/[0.04] text-white/20 hover:text-white/35"
                )}
                data-testid="button-status"
              >
                <BarChart3 className="w-3.5 h-3.5" />
              </Link>
              <FeedbackWidget />
            </div>

            {FPL_PAGES.includes(location) && <div className="hidden md:flex h-10 bg-white/[0.02] backdrop-blur-xl shrink-0 items-center justify-center gap-1.5 px-3">
              {SECONDARY_NAV_ITEMS.map(item => {
                const Icon = item.icon;
                const isActive = location === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-testid={`button-secondary-nav-${item.label.toLowerCase().replace(/\s/g, "-")}`}
                    className={cn(
                      "flex items-center gap-2 px-4 py-1.5 rounded-xl transition-all text-xs",
                      isActive
                        ? "text-white bg-white/[0.08] font-semibold"
                        : "text-white/35 hover:text-white/70 hover:bg-white/[0.04]"
                    )}
                  >
                    <Icon size={13} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>}
        </main>
      </div>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0a0a0f]/95 backdrop-blur-xl border-t border-white/[0.06]" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="flex items-center justify-around h-14 px-1">
          {MOBILE_TAB_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = item.href === "/" ? location === "/" : location.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                data-testid={`mobile-tab-${item.label.toLowerCase()}`}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-colors",
                  isActive ? "text-white" : "text-white/30"
                )}
              >
                <Icon size={20} className={cn(isActive && "text-emerald-400")} />
                <span className="text-[9px] font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
