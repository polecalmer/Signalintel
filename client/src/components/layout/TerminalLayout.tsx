import React, { useState } from "react";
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
  Database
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
        ? "bg-secondary text-foreground border-b-black font-bold" 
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

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/20 flex flex-col h-screen overflow-hidden">
      
      {/* Wireframe Header (Screenshot Aesthetic) */}
      <header className="h-12 bg-background border-b border-black flex items-center justify-between px-4 shrink-0 z-50">
         <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
               <div className="w-6 h-6 border border-black flex items-center justify-center">
                  <div className="w-4 h-4 bg-black transform rotate-45" />
               </div>
               <span className="font-serif font-medium text-lg tracking-tight text-foreground">Bespoke Markets</span>
               <span className="text-[10px] uppercase border border-black px-1 font-mono">Beta</span>
            </div>
         </div>

         <div className="flex items-center gap-4">
             <div className="flex items-center gap-2">
                <button className="h-7 px-3 border border-black text-xs font-mono hover:bg-black hover:text-white transition-colors uppercase">
                   Volume
                </button>
                <button className="h-7 px-3 bg-black text-white border border-black text-xs font-mono uppercase">
                   Open Interest
                </button>
             </div>
             <div className="h-6 w-px bg-black" />
             <Menu className="w-5 h-5 cursor-pointer" />
         </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Wireframe Sidebar */}
        <aside className={cn(
          "bg-background border-r border-black flex flex-col transition-all duration-300",
          sidebarCollapsed ? "w-14" : "w-52"
        )}>
          <div className="flex-1 py-4 space-y-0">
            <NavItem href="/" icon={LayoutDashboard} label="Terminal" active={location === "/"} collapsed={sidebarCollapsed} />
            <NavItem href="/markets" icon={TrendingUp} label="Markets" active={location === "/markets"} collapsed={sidebarCollapsed} />
            <NavItem href="/research" icon={FileText} label="Research" active={location === "/research"} collapsed={sidebarCollapsed} />
            <NavItem href="/simulations" icon={Calculator} label="Simulations" active={location === "/simulations"} collapsed={sidebarCollapsed} />
            <NavItem href="/history" icon={Database} label="Player Data" active={location === "/history"} collapsed={sidebarCollapsed} />
            <NavItem href="/scout" icon={Radar} label="Scout AI" active={location === "/scout"} collapsed={sidebarCollapsed} />
            <NavItem href="/vaults" icon={Trophy} label="Mini-Leagues" active={location === "/vaults"} collapsed={sidebarCollapsed} />
            <NavItem href="/portfolio" icon={Wallet} label="Portfolio" active={location === "/portfolio"} collapsed={sidebarCollapsed} />
          </div>

          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="h-10 border-t border-black flex items-center justify-center text-foreground hover:bg-secondary transition-colors"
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
