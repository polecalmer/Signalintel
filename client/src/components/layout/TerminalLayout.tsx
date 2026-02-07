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
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import terminalBg from "@/assets/images/terminal-bg.png";

interface NavItemProps {
  href: string;
  icon: React.ElementType;
  label: string;
  active?: boolean;
}

const NavItem = ({ href, icon: Icon, label, active }: NavItemProps) => (
  <Link href={href} className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-200 group cursor-pointer",
      active 
        ? "bg-primary/10 text-primary border-l-2 border-primary" 
        : "text-muted-foreground hover:text-foreground hover:bg-white/5"
    )}>
      <Icon size={18} className={cn("transition-colors", active ? "text-primary" : "group-hover:text-foreground")} />
      <span className="font-medium tracking-wide text-sm">{label}</span>
  </Link>
);

export function TerminalLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/30 relative overflow-hidden">
      {/* Background Texture */}
      <div 
        className="fixed inset-0 z-0 opacity-40 pointer-events-none mix-blend-screen"
        style={{
          backgroundImage: `url(${terminalBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      
      {/* Scanline Effect */}
      <div className="fixed inset-0 z-50 pointer-events-none bg-[linear-gradient(rgba(18,16,20,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,6px_100%] opacity-20" />

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/80 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex h-screen overflow-hidden relative z-10">
        {/* Sidebar */}
        <aside className={cn(
          "fixed lg:static inset-y-0 left-0 z-50 w-64 bg-sidebar/95 backdrop-blur-md border-r border-border transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          <div className="p-6 border-b border-border/50">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
                <TrendingUp className="text-background w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-display font-bold text-lg tracking-tight leading-none text-foreground">BESPOKE</span>
                <span className="font-mono text-[10px] text-muted-foreground tracking-widest uppercase">Markets Terminal</span>
              </div>
            </div>
          </div>

          <div className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
            <div className="px-4 pb-2 text-xs font-mono text-muted-foreground uppercase tracking-widest opacity-70">Platform</div>
            <NavItem href="/" icon={LayoutDashboard} label="Terminal" active={location === "/"} />
            <NavItem href="/markets" icon={TrendingUp} label="Markets" active={location === "/markets"} />
            <NavItem href="/vaults" icon={Trophy} label="My Vaults" active={location === "/vaults"} />
            <NavItem href="/portfolio" icon={Wallet} label="Portfolio" active={location === "/portfolio"} />
            
            <div className="mt-8 px-4 pb-2 text-xs font-mono text-muted-foreground uppercase tracking-widest opacity-70">System</div>
            <NavItem href="/settings" icon={Settings} label="Configuration" active={location === "/settings"} />
          </div>

          <div className="p-4 border-t border-border/50">
            <div className="bg-card/50 rounded-lg p-3 border border-border/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono text-muted-foreground">CONNECTED</span>
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_hsl(var(--primary))]"></span>
              </div>
              <div className="font-mono text-sm text-foreground truncate">0x71C...92A</div>
              <div className="flex justify-between items-center mt-2 text-xs">
                <span className="text-muted-foreground">USDC Balance</span>
                <span className="text-primary font-medium">$12,450.00</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 bg-background/50 overflow-hidden">
          {/* Top Header */}
          <header className="h-16 border-b border-border/50 bg-background/80 backdrop-blur-md flex items-center justify-between px-6 shrink-0">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(true)}>
                <Menu className="w-5 h-5" />
              </Button>
              <div className="hidden md:flex items-center bg-secondary/50 rounded-md border border-border/50 px-3 py-1.5 w-64">
                <Search className="w-4 h-4 text-muted-foreground mr-2" />
                <input 
                  type="text" 
                  placeholder="Search markets, leagues, players..." 
                  className="bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground w-full font-mono"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                <span className="text-xs font-medium text-primary tracking-wide">POLYMARKET FEED: LIVE</span>
              </div>
              
              <Button variant="ghost" size="icon" className="relative hover:bg-secondary/50 text-muted-foreground hover:text-foreground">
                <Bell className="w-5 h-5" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full border-2 border-background"></span>
              </Button>
              
              <div className="h-8 w-px bg-border/50 mx-1"></div>
              
              <div className="flex items-center gap-3">
                <div className="flex flex-col items-end">
                  <span className="text-sm font-medium">FPL Vault 24/25</span>
                  <span className="text-xs text-muted-foreground font-mono">GW 23 • Active</span>
                </div>
                <div className="w-8 h-8 rounded bg-secondary flex items-center justify-center border border-border">
                  <span className="font-bold text-xs">FP</span>
                </div>
              </div>
            </div>
          </header>

          {/* Scrollable Content Area */}
          <div className="flex-1 overflow-auto p-4 md:p-6 lg:p-8 space-y-8 custom-scrollbar">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
