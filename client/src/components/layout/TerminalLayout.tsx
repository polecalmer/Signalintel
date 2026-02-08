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
      "flex items-center gap-3 px-3 py-2 rounded-sm transition-all duration-150 group cursor-pointer border border-transparent mx-2",
      active 
        ? "bg-secondary text-foreground border-border" 
        : "text-muted-foreground hover:text-foreground hover:bg-white/5",
      collapsed && "justify-center px-2"
    )}>
      <Icon size={16} className={cn("transition-colors", active ? "text-primary" : "group-hover:text-foreground")} />
      {!collapsed && <span className="font-medium tracking-tight text-xs">{label}</span>}
  </Link>
);

export function TerminalLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/20 flex flex-col h-screen overflow-hidden">
      
      {/* Institutional Top Bar (Bloomberg-style) */}
      <header className="h-10 bg-black border-b border-border flex items-center justify-between px-4 shrink-0 z-50">
         <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-pl-purple flex items-center justify-center rounded-sm">
                 <Zap className="w-3 h-3 text-pl-green" fill="currentColor" />
              </div>
              <span className="font-bold text-sm tracking-tight text-foreground">BESPOKE</span>
              <span className="text-xs text-muted-foreground font-mono">PRO</span>
            </div>
            
            <div className="h-4 w-px bg-border mx-2" />
            
            {/* Context Breadcrumb / Status */}
            <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
               <span className="text-pl-green">●</span>
               <span>SYSTEM NORMAL</span>
               <span className="mx-1 opacity-50">|</span>
               <span>ETH: $2,450.20</span>
               <span className="mx-1 opacity-50">|</span>
               <span>GAS: 12 Gwei</span>
            </div>
         </div>

         <div className="flex items-center gap-3">
             <div className="flex items-center bg-secondary rounded-sm px-2 py-1 border border-border">
                <Search className="w-3 h-3 text-muted-foreground mr-2" />
                <input 
                  className="bg-transparent border-none outline-none text-xs w-48 font-mono text-foreground placeholder:text-muted-foreground/50"
                  placeholder="CMD+K to search markets..."
                />
             </div>
             <div className="h-8 w-px bg-border mx-1" />
             <div className="flex items-center gap-2 px-2 py-1 hover:bg-secondary cursor-pointer rounded-sm">
                <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-pl-purple to-blue-600 border border-white/10" />
                <span className="text-xs font-medium">0x71C...92A</span>
             </div>
         </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Compact Sidebar */}
        <aside className={cn(
          "bg-sidebar border-r border-border flex flex-col transition-all duration-300",
          sidebarCollapsed ? "w-14" : "w-52"
        )}>
          <div className="flex-1 py-4 space-y-0.5">
            <NavItem href="/" icon={LayoutDashboard} label="Terminal" active={location === "/"} collapsed={sidebarCollapsed} />
            <NavItem href="/markets" icon={TrendingUp} label="Markets" active={location === "/markets"} collapsed={sidebarCollapsed} />
            <NavItem href="/research" icon={FileText} label="Research" active={location === "/research"} collapsed={sidebarCollapsed} />
            <NavItem href="/simulations" icon={Calculator} label="Simulations" active={location === "/simulations"} collapsed={sidebarCollapsed} />
            <NavItem href="/history" icon={Database} label="History" active={location === "/history"} collapsed={sidebarCollapsed} />
            <NavItem href="/scout" icon={Radar} label="Scout AI" active={location === "/scout"} collapsed={sidebarCollapsed} />
            <NavItem href="/vaults" icon={Trophy} label="Mini-Leagues" active={location === "/vaults"} collapsed={sidebarCollapsed} />
            <NavItem href="/portfolio" icon={Wallet} label="Portfolio" active={location === "/portfolio"} collapsed={sidebarCollapsed} />
            
            <div className="my-4 h-px bg-border/50 mx-4" />
            
            <NavItem href="/settings" icon={Settings} label="Settings" active={location === "/settings"} collapsed={sidebarCollapsed} />
          </div>

          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="h-10 border-t border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <ChevronRight className={cn("w-4 h-4 transition-transform", sidebarCollapsed ? "" : "rotate-180")} />
          </button>
        </aside>

        {/* Main Content - No Padding/Margins for "Edge-to-Edge" Pro feel */}
        <main className="flex-1 bg-background flex flex-col min-w-0 overflow-hidden relative">
            {children}
        </main>
      </div>
    </div>
  );
}
