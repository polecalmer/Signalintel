import React from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { 
  Wallet,
  Lock,
  TrendingUp,
  BarChart3,
  ArrowRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

function EmptyCard({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <div className="bg-background border border-border p-6 flex flex-col items-center justify-center text-center gap-3 min-h-[200px]">
      <div className="p-3 border border-border bg-secondary/10">
        <Icon className="w-6 h-6 text-muted-foreground" />
      </div>
      <h3 className="text-sm font-semibold font-serif text-foreground uppercase tracking-wider">{title}</h3>
      <p className="text-xs font-mono text-muted-foreground max-w-[280px] leading-relaxed">{description}</p>
    </div>
  );
}

export default function Portfolio() {
  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden transition-colors duration-300">
        
        <div className="h-12 border-b border-border flex items-center justify-between px-6 bg-background shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-secondary border border-border">
              <Wallet className="w-4 h-4 text-foreground" />
            </div>
            <h1 className="text-sm font-semibold text-foreground font-serif uppercase tracking-wider">Portfolio</h1>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          
          <div className="max-w-3xl mx-auto">
            <div className="border border-border p-8 mb-8 text-center">
              <div className="p-4 border border-border bg-secondary/5 inline-block mb-4">
                <Lock className="w-8 h-8 text-muted-foreground" />
              </div>
              <h2 className="text-xl font-serif font-bold text-foreground mb-2 uppercase tracking-wider">Portfolio Coming Soon</h2>
              <p className="text-sm font-mono text-muted-foreground max-w-lg mx-auto leading-relaxed mb-6">
                Your portfolio will track vault entries, trade positions, and P&L once the settlement layer is live. For now, explore the terminal.
              </p>
              <div className="flex gap-3 justify-center">
                <Link href="/markets" data-testid="link-markets-cta">
                  <span className="inline-flex items-center gap-2 px-4 py-2 bg-foreground text-background text-xs font-mono font-bold uppercase cursor-pointer hover:bg-foreground/90 transition-colors">
                    Browse Markets <ArrowRight className="w-3 h-3" />
                  </span>
                </Link>
                <Link href="/vaults" data-testid="link-vaults-cta">
                  <span className="inline-flex items-center gap-2 px-4 py-2 border border-border text-foreground text-xs font-mono font-bold uppercase cursor-pointer hover:bg-secondary/10 transition-colors">
                    View Vaults <ArrowRight className="w-3 h-3" />
                  </span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <EmptyCard 
                icon={TrendingUp}
                title="Performance"
                description="Equity curve tracking your cumulative returns across all vault entries and market trades."
              />
              <EmptyCard 
                icon={BarChart3}
                title="Positions"
                description="Active vault entries and open market positions with real-time P&L and ROI."
              />
              <EmptyCard 
                icon={Wallet}
                title="Transactions"
                description="Full deposit, withdrawal, and settlement history with downloadable statements."
              />
            </div>
          </div>

        </div>
      </div>
    </TerminalLayout>
  );
}
