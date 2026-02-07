import React from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { EdgeSignal } from "@/components/bespoke/EdgeSignal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, ArrowUpRight, TrendingUp, Users, DollarSign, Shield, Zap, ArrowRight } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/utils";

const performanceData = [
  { name: 'GW1', value: 1000 },
  { name: 'GW2', value: 1050 },
  { name: 'GW3', value: 1020 },
  { name: 'GW4', value: 1100 },
  { name: 'GW5', value: 1150 },
  { name: 'GW6', value: 1240 },
  { name: 'GW7', value: 1210 },
  { name: 'GW8', value: 1350 },
];

export default function Dashboard() {
  return (
    <TerminalLayout>
      
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Vault Value", value: "$245,030", change: "+12.5%", icon: Shield },
          { label: "Active Positions", value: "$12,450", change: "+2.1%", icon: Activity },
          { label: "Realized P&L", value: "$3,290", change: "+18.2%", icon: DollarSign },
          { label: "League Rank", value: "#4 / 284", change: "Top 1%", icon: TrophyIcon },
        ].map((stat, i) => (
          <Card key={i} className="bg-card/50 backdrop-blur-sm border-border/50 hover:bg-card/80 transition-colors">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{stat.label}</span>
                <stat.icon className="w-4 h-4 text-primary/50" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-display font-bold text-foreground">{stat.value}</span>
                <span className="text-xs font-mono text-primary bg-primary/10 px-1.5 py-0.5 rounded">{stat.change}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Chart Section */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border/50 bg-card/40 backdrop-blur-sm min-h-[400px] flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-lg font-display">Performance Analytics</CardTitle>
                <p className="text-xs text-muted-foreground font-mono mt-1">Vault NAV vs Market Benchmark</p>
              </div>
              <Tabs defaultValue="1m" className="h-8">
                <TabsList className="h-8 bg-background/50 border border-border/50">
                  <TabsTrigger value="1w" className="text-xs h-6 px-2">1W</TabsTrigger>
                  <TabsTrigger value="1m" className="text-xs h-6 px-2">1M</TabsTrigger>
                  <TabsTrigger value="3m" className="text-xs h-6 px-2">3M</TabsTrigger>
                  <TabsTrigger value="all" className="text-xs h-6 px-2">ALL</TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent className="flex-1 pt-4">
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={performanceData}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="name" 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      tickFormatter={(value) => `$${value}`} 
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                      itemStyle={{ color: 'hsl(var(--primary))' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorValue)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Active Edges Grid */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-display font-semibold flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" />
                Live Edge Signals
              </h2>
              <Button variant="outline" size="sm" className="h-8 text-xs font-mono">
                View All Markets <ArrowRight className="ml-2 w-3 h-3" />
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <EdgeSignal 
                player="Erling Haaland"
                team="MCI"
                opponent="BRE"
                market="Score Anytime"
                modelProb={68.5}
                marketProb={52.0}
                confidence="high"
                reason="High xG vs low block defense, opponent main CB injured."
                liquidity="$450k"
              />
              <EdgeSignal 
                player="Mohamed Salah"
                team="LIV"
                opponent="MUN"
                market="Assist"
                modelProb={42.0}
                marketProb={31.5}
                confidence="medium"
                reason="Opponent LB concedes high cross volume. Salah creative metrics peaking."
                liquidity="$320k"
              />
              <EdgeSignal 
                player="Bukayo Saka"
                team="ARS"
                opponent="CHE"
                market="Score Anytime"
                modelProb={38.0}
                marketProb={34.0}
                confidence="low"
                reason="Marginal edge based on penalty duty probability increase."
                liquidity="$890k"
              />
               <EdgeSignal 
                player="Clean Sheet"
                team="NEW"
                opponent="IPS"
                market="Yes"
                modelProb={55.0}
                marketProb={42.0}
                confidence="high"
                reason="Home advantage + Opponent xG < 0.8 in last 5 away games."
                liquidity="$120k"
              />
            </div>
          </div>
        </div>

        {/* Sidebar Widgets */}
        <div className="space-y-6">
          
          {/* Active Vault */}
          <Card className="border-primary/20 bg-primary/5 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-3 opacity-20">
               <TrophyIcon className="w-24 h-24 text-primary" />
             </div>
             <CardHeader>
               <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-md font-display">Premier League Vault</CardTitle>
                    <p className="text-xs text-muted-foreground font-mono mt-1">Season 24/25</p>
                  </div>
                  <span className="bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded">ACTIVE</span>
               </div>
             </CardHeader>
             <CardContent>
               <div className="space-y-4">
                 <div className="flex justify-between text-sm">
                   <span className="text-muted-foreground">My Stake</span>
                   <span className="font-mono font-bold">$1,000</span>
                 </div>
                 <div className="flex justify-between text-sm">
                   <span className="text-muted-foreground">Current Value</span>
                   <span className="font-mono font-bold text-primary">$1,125</span>
                 </div>
                 <div className="h-1 w-full bg-background rounded-full overflow-hidden">
                   <div className="h-full bg-primary w-[65%]" />
                 </div>
                 <div className="flex justify-between text-xs text-muted-foreground">
                   <span>Progress</span>
                   <span>GW 23/38</span>
                 </div>
               </div>
             </CardContent>
          </Card>

          {/* Market Sentiment */}
          <Card className="border-border/50 bg-card/40 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-display flex items-center gap-2">
                <Users className="w-4 h-4 text-muted-foreground" />
                Market Sentiment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { label: "MCI Win League", value: 78, trend: "up" },
                  { label: "ARS Win League", value: 18, trend: "down" },
                  { label: "LIV Top 4", value: 92, trend: "neutral" },
                ].map((item, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>{item.label}</span>
                      <span className="font-mono">{item.value}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full rounded-full", item.trend === "up" ? "bg-primary" : item.trend === "down" ? "bg-destructive" : "bg-muted-foreground")} 
                        style={{ width: `${item.value}%` }} 
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

           {/* Quick Actions */}
           <div className="grid grid-cols-2 gap-3">
             <Button variant="outline" className="h-20 flex flex-col items-center justify-center gap-2 hover:border-primary/50 hover:bg-primary/5 group">
               <DollarSign className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
               <span className="text-xs font-medium">Deposit</span>
             </Button>
             <Button variant="outline" className="h-20 flex flex-col items-center justify-center gap-2 hover:border-primary/50 hover:bg-primary/5 group">
               <ArrowUpRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
               <span className="text-xs font-medium">Withdraw</span>
             </Button>
           </div>

        </div>
      </div>
    </TerminalLayout>
  );
}

function TrophyIcon({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  )
}
