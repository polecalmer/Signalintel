import React, { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  TrendingUp, 
  Wallet, 
  Trophy, 
  Settings, 
  LogOut,
  Bell,
  Search,
  Menu,
  X,
  ChevronRight,
  Zap,
  Activity,
  Radar,
  FileText,
  Calculator,
  Database,
  Moon,
  Sun
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NavItemProps {
  href: string;
  icon: React.ElementType;
  label: string;
  active?: boolean;
  collapsed?: boolean;
}

const NavItem = ({ href, icon: Icon, label, active, collapsed }: NavItemProps) => (
  <Link href={href} className={cn(
      "flex items-center gap-3 px-4 py-3 transition-all duration-150 group cursor-pointer border-b border-transparent mx-0 rounded-none",
      active 
        ? "bg-secondary text-foreground border-b-foreground font-bold" 
        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50",
      collapsed && "justify-center px-2"
    )}>
      <Icon size={16} className={cn("transition-colors", active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")} />
      {!collapsed && <span className="font-mono text-xs uppercase tracking-wider">{label}</span>}
  </Link>
);

export function TerminalLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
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

  return (
    <div className="min-h-screen bg-background text-foreground font-mono selection:bg-primary/20 flex flex-col h-screen overflow-hidden transition-colors duration-300">
      
      {/* Wireframe Header (Screenshot Aesthetic) */}
      <header className="h-12 bg-background border-b border-border flex items-center justify-between px-4 shrink-0 z-50 transition-colors duration-300">
         <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
               <div className="w-6 h-6 border border-foreground flex items-center justify-center">
                  <div className="w-4 h-4 bg-foreground transform rotate-45" />
               </div>
               <span className="font-serif font-medium text-lg tracking-tight text-foreground">Bespoke Markets</span>
               <span className="text-[10px] uppercase border border-foreground px-1 font-mono text-foreground">Beta</span>
            </div>
         </div>

         <div className="flex items-center gap-4">
             <button 
               onClick={() => setIsDark(!isDark)}
               className="p-1.5 hover:bg-secondary transition-colors border border-transparent hover:border-border"
             >
               {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
             </button>
             <div className="h-6 w-px bg-foreground" />
             <Menu className="w-5 h-5 cursor-pointer text-foreground" />
         </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Wireframe Sidebar */}
        <aside className={cn(
          "bg-background border-r border-border flex flex-col transition-all duration-300",
          sidebarCollapsed ? "w-14" : "w-52"
        )}>
          <div className="flex-1 py-4 space-y-0">
            <NavItem href="/" icon={LayoutDashboard} label="Terminal" active={location === "/"} collapsed={sidebarCollapsed} />
            <NavItem href="/markets" icon={TrendingUp} label="Markets" active={location === "/markets"} collapsed={sidebarCollapsed} />
            <NavItem href="/research" icon={FileText} label="Research" active={location === "/research"} collapsed={sidebarCollapsed} />
            <NavItem href="/simulations" icon={Calculator} label="Transfers & Squad" active={location === "/simulations"} collapsed={sidebarCollapsed} />
            <NavItem href="/history" icon={Database} label="Player Data" active={location === "/history"} collapsed={sidebarCollapsed} />
            <NavItem href="/scout" icon={Radar} label="Scout AI" active={location === "/scout"} collapsed={sidebarCollapsed} />
            <NavItem href="/vaults" icon={Trophy} label="Mini-Leagues" active={location === "/vaults"} collapsed={sidebarCollapsed} />
            <NavItem href="/portfolio" icon={Wallet} label="Portfolio" active={location === "/portfolio"} collapsed={sidebarCollapsed} />
          </div>

          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="h-10 border-t border-border flex items-center justify-center text-foreground hover:bg-secondary transition-colors"
          >
            <ChevronRight className={cn("w-4 h-4 transition-transform", sidebarCollapsed ? "" : "rotate-180")} />
          </button>
        </aside>

        {/* Main Content */}
        <main className="flex-1 bg-background flex flex-col min-w-0 overflow-hidden relative">
            {children}
        </main>
      </div>
    </div>
  );
}
