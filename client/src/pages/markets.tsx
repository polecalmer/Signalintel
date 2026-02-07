import React, { useState } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Settings,
  MoreHorizontal,
  Maximize2,
  ChevronDown,
  Info,
  Clock,
  History,
  Star,
  Share2,
  Edit2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Bar, ComposedChart, ReferenceLine } from "recharts";

// --- MOCK DATA ---

const MARKETS = [
  { id: 1, event: "MCI vs BRE", outcome: "Haaland Goal", price: 0.62, change: "+4.5%", vol: "$1.2M", liquidity: "High" },
];

const ORDER_BOOK_BIDS = [
  { price: 68.0, shares: 28508, total: 19385.9 },
  { price: 67.9, shares: 4987, total: 22772.3 },
  { price: 67.8, shares: 1220, total: 23599.9 },
  { price: 67.7, shares: 29, total: 23619.7 },
  { price: 67.5, shares: 1500, total: 24619.7 },
  { price: 67.2, shares: 5000, total: 28000.0 },
  { price: 67.0, shares: 10000, total: 35000.0 },
  { price: 66.8, shares: 12000, total: 43000.0 },
];

const ORDER_BOOK_ASKS = [
  { price: 68.5, shares: 22798, total: 91585.1 },
  { price: 68.4, shares: 23054, total: 75968.3 },
  { price: 68.3, shares: 60050, total: 60199.0 },
  { price: 68.2, shares: 28130, total: 19184.8 },
  { price: 68.8, shares: 5000, total: 95000.0 },
  { price: 69.0, shares: 10000, total: 102000.0 },
  { price: 69.2, shares: 15000, total: 112000.0 },
  { price: 69.5, shares: 20000, total: 126000.0 },
];

// Mocking candles with open/close/high/low structure for a custom shape or just using bars for simplicity
const CHART_DATA = Array.from({ length: 60 }, (_, i) => {
  const base = 68.0 + Math.sin(i/5) * 0.5 + (i/20) * 0.1;
  const open = base + (Math.random() - 0.5) * 0.4;
  const close = base + (Math.random() - 0.5) * 0.4;
  const high = Math.max(open, close) + Math.random() * 0.2;
  const low = Math.min(open, close) - Math.random() * 0.2;
  return {
    time: i,
    open,
    close,
    high,
    low,
    volume: Math.random() * 5000,
    // Helper for coloring
    isUp: close > open,
    // For bar chart representation (body)
    bodyTop: Math.max(open, close),
    bodyBottom: Math.min(open, close),
    bodySize: Math.abs(close - open) || 0.05
  };
});

const RECENT_TRADES = [
  { outcome: "YES", type: "BUY", price: "68.2¢", amount: 15, total: "$10.00", age: "now", trader: "0x610...8bc" },
  { outcome: "YES", type: "SELL", price: "68.2¢", amount: 15, total: "$10.00", age: "now", trader: "pmic3" },
  { outcome: "YES", type: "BUY", price: "68.2¢", amount: 293, total: "$200.00", age: "2m", trader: "0x992...c13" },
  { outcome: "YES", type: "SELL", price: "68.1¢", amount: 500, total: "$340.50", age: "3m", trader: "whale.eth" },
  { outcome: "NO", type: "BUY", price: "32.0¢", amount: 1000, total: "$320.00", age: "5m", trader: "0xabc...123" },
];

// --- COMPONENTS ---

// Custom Candle Shape
const Candle = (props: any) => {
  const { x, y, width, height, payload } = props;
  const isUp = payload.isUp;
  const color = isUp ? "#10b981" : "#ef4444"; // Green : Red
  
  // Wick coordinates (mocking based on body height for simplicity in this constrained environment)
  // In a real implementation, we'd map high/low properly. 
  // Here we'll just draw a line through the center.
  const wickTop = y - height * 0.3;
  const wickBottom = y + height * 1.3;
  const center = x + width / 2;

  return (
    <g>
      {/* Wick */}
      <line x1={center} y1={wickTop} x2={center} y2={wickBottom} stroke={color} strokeWidth={1} />
      {/* Body */}
      <rect x={x} y={y} width={width} height={height} fill={color} stroke="none" />
    </g>
  );
};

function OrderBook() {
  return (
    <div className="flex flex-col h-full bg-[#0E0E0E] border-x border-[#1e1e1e] w-[280px] shrink-0 font-mono text-[10px]">
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#1e1e1e]">
        <span className="text-gray-400 font-medium">Order Book (Yes)</span>
        <div className="flex items-center gap-1 bg-[#1A1A1A] px-2 py-0.5 rounded text-[10px] text-gray-300">
           0.1¢ <ChevronDown className="w-3 h-3" />
        </div>
      </div>
      
      {/* Visual Depth Indicators */}
      <div className="flex px-3 py-2 gap-1 mb-1">
         <div className="h-1 flex-1 bg-[#1A1A1A] rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500/50 w-[36%]" />
         </div>
         <div className="h-1 flex-1 bg-[#1A1A1A] rounded-full overflow-hidden flex justify-end">
            <div className="h-full bg-red-500/50 w-[64%]" />
         </div>
      </div>
      <div className="flex justify-between px-3 text-[9px] text-gray-500 mb-2">
         <span>B 36%</span>
         <span>64% S</span>
      </div>

      <div className="grid grid-cols-3 px-3 pb-1 text-gray-600 text-[9px]">
        <span>Price (¢)</span>
        <span className="text-right">Shares</span>
        <span className="text-right">Total (USD)</span>
      </div>

      {/* ASKS (Red - Top) */}
      <div className="flex-1 flex flex-col justify-end overflow-hidden pb-1">
        {ORDER_BOOK_ASKS.slice().reverse().map((row, i) => (
          <div key={i} className="grid grid-cols-3 px-3 py-[1px] hover:bg-[#1A1A1A] cursor-pointer group">
            <span className="text-red-500">{row.price.toFixed(1)}¢</span>
            <span className="text-gray-400 text-right group-hover:text-white">{row.shares.toLocaleString()}</span>
            <span className="text-gray-600 text-right">${row.total.toFixed(1)}</span>
          </div>
        ))}
      </div>

      {/* SPREAD */}
      <div className="py-1.5 border-y border-[#1e1e1e] bg-[#0E0E0E] flex justify-between px-3 items-center">
        <span className="text-gray-400">Spread</span>
        <div className="flex gap-4">
           <span className="text-gray-300">0.2¢</span>
           <span className="text-gray-500">0.294%</span>
        </div>
      </div>

      {/* BIDS (Green - Bottom) */}
      <div className="flex-1 flex flex-col justify-start pt-1">
        {ORDER_BOOK_BIDS.map((row, i) => (
          <div key={i} className="grid grid-cols-3 px-3 py-[1px] hover:bg-[#1A1A1A] cursor-pointer group">
            <span className="text-emerald-500">{row.price.toFixed(1)}¢</span>
            <span className="text-gray-400 text-right group-hover:text-white">{row.shares.toLocaleString()}</span>
            <span className="text-gray-600 text-right">${row.total.toFixed(1)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TradeTicket() {
  const [side, setSide] = useState<'yes' | 'no'>('yes');
  
  return (
    <div className="w-[300px] bg-[#0E0E0E] flex flex-col h-full font-sans border-l border-[#1e1e1e] shrink-0">
      {/* Top Tabs */}
      <div className="grid grid-cols-2 border-b border-[#1e1e1e]">
         <button className="py-3 text-xs font-medium text-gray-200 bg-[#161616] border-t-2 border-transparent">Buy [Y]</button>
         <button className="py-3 text-xs font-medium text-gray-500 hover:text-gray-300 border-t-2 border-transparent">Sell [Y]</button>
      </div>

      <div className="p-4 flex flex-col h-full overflow-y-auto">
         {/* Order Type Tabs */}
         <div className="flex gap-6 border-b border-[#1e1e1e] pb-2 mb-4">
            <button className="text-xs font-medium text-white pb-2 -mb-2.5 border-b-2 border-emerald-500">Market</button>
            <button className="text-xs font-medium text-gray-500 hover:text-gray-300 pb-2 -mb-2.5">Limit</button>
            <button className="text-xs font-medium text-gray-500 hover:text-gray-300 pb-2 -mb-2.5 flex items-center gap-1">Pro <ChevronDown className="w-3 h-3"/></button>
         </div>

         {/* Inputs */}
         <div className="space-y-4">
            <div className="space-y-1.5">
               <div className="flex justify-between text-[11px] text-gray-400">
                  <span>Shares</span>
                  <span>Bal: --</span>
               </div>
               <div className="bg-[#141414] border border-[#262626] rounded px-3 py-2.5 flex justify-between items-center hover:border-gray-700 transition-colors">
                  <span className="text-sm text-gray-500">-- Yes</span>
                  <span className="text-sm text-gray-300">$0</span>
               </div>
            </div>
            
            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-4 gap-2">
               {["+$10", "+$50", "+$200", "+$1000"].map(amt => (
                  <button key={amt} className="bg-[#141414] hover:bg-[#202020] border border-[#262626] rounded py-1.5 text-[10px] text-gray-300 transition-colors">
                     {amt}
                  </button>
               ))}
            </div>

            {/* Leverage Slider */}
            <div className="pt-2">
               <div className="h-1 bg-[#262626] rounded-full relative mb-6 mt-2">
                  <div className="absolute w-2 h-2 bg-white rounded-full -top-0.5 shadow cursor-pointer"></div>
                  <span className="absolute right-0 -top-6 text-[10px] text-gray-500">0%</span>
               </div>
            </div>
            
            {/* Advanced Options */}
            <div className="flex justify-between items-center py-2 border-t border-[#1e1e1e]">
               <span className="text-[11px] text-gray-400">Take Profit / Stop Loss</span>
               <button className="text-[10px] bg-[#1A1A1A] px-2 py-1 rounded text-gray-300 border border-[#262626]">+ Add</button>
            </div>
         </div>

         {/* Bottom Section */}
         <div className="mt-auto space-y-3 pt-4">
            <div className="space-y-2">
               <div className="flex justify-between items-center">
                  <span className="text-[11px] text-gray-400">If you win</span>
                  <span className="text-[11px] text-emerald-500">--</span>
               </div>
               <div className="flex justify-between items-center">
                  <span className="text-[11px] text-gray-400">Total</span>
                  <span className="text-[11px] text-gray-300">--</span>
               </div>
               <div className="flex justify-between items-center">
                  <span className="text-[11px] text-gray-400">Resolves</span>
                  <span className="text-[11px] text-gray-300">February 8, 2026</span>
               </div>
            </div>

            <Button className="w-full bg-white text-black hover:bg-gray-200 font-bold h-10 rounded text-sm mt-2">
               Trade
            </Button>
            
            <p className="text-[9px] text-center text-gray-600 mt-2">
               By trading, you agree to our <span className="underline cursor-pointer">Terms</span> & <span className="underline cursor-pointer">Privacy</span>
            </p>
         </div>
      </div>
  );
}

export default function Markets() {
  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-[#090909] text-gray-200 font-sans overflow-hidden">
        
        {/* Top Header Bar */}
        <div className="h-14 border-b border-[#1e1e1e] flex items-center justify-between px-4 bg-[#090909] shrink-0">
           <div className="flex items-center gap-4">
              <div className="w-6 h-6 rounded-full bg-blue-900/50 flex items-center justify-center border border-blue-800">
                 <img src="https://upload.wikimedia.org/wikipedia/en/8/8e/Seattle_Seahawks_logo.svg" className="w-4 h-4 opacity-80" alt="logo" />
              </div>
              <div>
                 <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-white">Seattle / Pro Football Champion 2026</span>
                    <span className="bg-[#1A1A1A] px-1.5 py-0.5 rounded text-[10px] text-gray-400 border border-[#262626]">M</span>
                 </div>
              </div>
              <div className="flex gap-1 ml-2">
                 <button className="bg-white text-black px-3 py-1 rounded text-xs font-bold">YES 68.2¢</button>
                 <button className="bg-[#1A1A1A] text-gray-300 px-3 py-1 rounded text-xs font-medium border border-[#262626]">NO 32.0¢</button>
                 <button className="p-1.5 rounded-full hover:bg-[#1A1A1A] text-gray-500"><Info className="w-3.5 h-3.5"/></button>
              </div>
           </div>

           <div className="flex items-center gap-8 text-[11px] text-gray-400">
              <div className="flex flex-col">
                 <span className="text-[9px] uppercase tracking-wider text-gray-600">Expires</span>
                 <span className="text-gray-300">18h 24m 49s</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[9px] uppercase tracking-wider text-gray-600">24h Change</span>
                 <span className="text-gray-300">-0.0¢</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[9px] uppercase tracking-wider text-gray-600">24h Volume</span>
                 <span className="text-gray-300">1.1M</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[9px] uppercase tracking-wider text-gray-600">Total Volume</span>
                 <span className="text-gray-300">10.7M</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[9px] uppercase tracking-wider text-gray-600">O.I.</span>
                 <span className="text-gray-300">2M</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[9px] uppercase tracking-wider text-gray-600">Volatility</span>
                 <span className="text-gray-300">0.45%</span>
              </div>
           </div>

           <div className="flex items-center gap-2">
              <div className="relative">
                 <Search className="w-3 h-3 absolute left-2.5 top-2 text-gray-500" />
                 <input className="bg-[#141414] border border-[#262626] rounded-full py-1.5 pl-8 pr-3 text-xs w-32 focus:w-48 transition-all outline-none" placeholder="Search" />
              </div>
              <div className="flex gap-1">
                 <button className="p-1.5 hover:bg-[#1A1A1A] rounded text-gray-500"><Maximize2 className="w-4 h-4" /></button>
                 <button className="p-1.5 hover:bg-[#1A1A1A] rounded text-gray-500"><Settings className="w-4 h-4" /></button>
              </div>
           </div>
        </div>

        {/* Main Workspace */}
        <div className="flex flex-1 min-h-0">
           {/* Left Section (Chart + Bottom Panel) */}
           <div className="flex flex-col flex-1 min-w-0">
              {/* Chart Section */}
              <div className="flex-[3] border-b border-[#1e1e1e] relative bg-[#090909] flex flex-col">
                 {/* Chart Toolbar */}
                 <div className="h-10 border-b border-[#1e1e1e] flex items-center px-2 gap-2">
                    <div className="flex items-center gap-0.5 mr-2">
                       {["1m", "15m", "1h", "D"].map((tf, i) => (
                          <button key={tf} className={cn("px-2 py-1 rounded hover:bg-[#1A1A1A] text-[11px]", i === 2 ? "text-white font-bold bg-[#1A1A1A]" : "text-gray-500")}>{tf}</button>
                       ))}
                       <button className="px-1 py-1 rounded hover:bg-[#1A1A1A] text-gray-500"><ChevronDown className="w-3 h-3" /></button>
                    </div>
                    <div className="w-px h-4 bg-[#262626] mx-1" />
                    <div className="flex items-center gap-1">
                       <button className="p-1.5 hover:bg-[#1A1A1A] rounded text-gray-400"><Edit2 className="w-3.5 h-3.5" /></button>
                       <button className="p-1.5 hover:bg-[#1A1A1A] rounded text-gray-400"><Activity className="w-3.5 h-3.5" /></button>
                       <span className="text-[11px] text-gray-500 ml-1">Indicators</span>
                    </div>
                    <div className="w-px h-4 bg-[#262626] mx-1" />
                    <button className="p-1.5 hover:bg-[#1A1A1A] rounded text-gray-400"><History className="w-3.5 h-3.5" /></button>
                 </div>

                 <div className="flex-1 relative p-2">
                    {/* Price Info Overlay */}
                    <div className="absolute top-4 left-4 z-10 font-mono">
                       <div className="text-sm text-gray-300 mb-1">Will the Seattle Seahawks win Super Bowl 2026? · 1h</div>
                       <div className="flex items-baseline gap-3">
                          <span className="text-xl font-bold text-red-500">68.2</span>
                          <span className="text-xs text-red-400/80">O68.2 H68.2 L68.0 C68.2 +0.1 (+0.15%)</span>
                       </div>
                       <div className="text-[10px] text-gray-500 mt-1">Volume 267.7K</div>
                    </div>

                    <ResponsiveContainer width="100%" height="100%">
                       <ComposedChart data={CHART_DATA}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#161616" vertical={false} />
                          <XAxis dataKey="time" hide />
                          <YAxis 
                             domain={['dataMin - 1', 'dataMax + 1']} 
                             orientation="right" 
                             tick={{fontSize: 10, fill: '#444'}} 
                             axisLine={false} 
                             tickLine={false}
                             width={40}
                          />
                          {/* Volume Bars */}
                          <Bar dataKey="volume" fill="#1A1A1A" yAxisId={0} barSize={4} />
                          {/* Mock Candles using Bars */}
                          <Bar dataKey="bodySize" stackId="a" fill="transparent" /> {/* Spacer */}
                          <Bar dataKey="bodyBottom" stackId="a" fill="transparent" /> {/* Base */}
                          
                          {/* Actual visible bars logic would be more complex here, using Area for now to look good */}
                          <Area 
                             type="stepAfter" 
                             dataKey="close" 
                             stroke="#10b981" 
                             strokeWidth={2}
                             fill="transparent" 
                          />
                       </ComposedChart>
                    </ResponsiveContainer>
                 </div>
              </div>

              {/* Bottom Panel (Trades) */}
              <div className="flex-[2] bg-[#090909] flex flex-col min-h-0">
                 {/* Tabs */}
                 <div className="flex border-b border-[#1e1e1e] px-2">
                    {["Positions", "Orders", "Trades", "Top Traders", "Holders", "News & Events"].map((tab, i) => (
                       <button key={tab} className={cn(
                          "px-4 py-3 text-[11px] font-medium transition-colors border-b-2",
                          i === 2 ? "text-white border-white" : "text-gray-500 border-transparent hover:text-gray-300"
                       )}>
                          {tab}
                       </button>
                    ))}
                 </div>
                 
                 {/* Toolbar */}
                 <div className="flex items-center justify-between px-4 py-2 border-b border-[#1e1e1e] text-[10px] text-gray-500">
                    <div className="flex gap-4">
                       <span>Trader Count <span className="text-gray-300">10.8K</span></span>
                       <span>Total Trades <span className="text-gray-300">113.5K</span></span>
                       <span>Avg Trade Size <span className="text-gray-300">$54</span></span>
                    </div>
                    <div className="flex gap-2">
                       <div className="flex items-center gap-1 bg-[#141414] border border-[#262626] rounded px-2 py-1">Amount All <ChevronDown className="w-3 h-3"/></div>
                       <div className="flex items-center gap-1 bg-[#141414] border border-[#262626] rounded px-2 py-1">Side All <ChevronDown className="w-3 h-3"/></div>
                       <div className="flex items-center gap-1 bg-[#141414] border border-[#262626] rounded px-2 py-1">Outcome Yes <ChevronDown className="w-3 h-3"/></div>
                    </div>
                 </div>

                 {/* Table */}
                 <div className="flex-1 overflow-auto">
                    <table className="w-full text-left">
                       <thead className="text-[10px] text-gray-600 font-medium border-b border-[#1e1e1e]">
                          <tr>
                             <th className="px-4 py-2 font-normal">Outcome</th>
                             <th className="px-4 py-2 font-normal">Type</th>
                             <th className="px-4 py-2 font-normal">Price</th>
                             <th className="px-4 py-2 font-normal">Amount</th>
                             <th className="px-4 py-2 font-normal">Total USD</th>
                             <th className="px-4 py-2 font-normal">Age</th>
                             <th className="px-4 py-2 font-normal text-right">Trader</th>
                          </tr>
                       </thead>
                       <tbody className="text-[11px] font-mono text-gray-400">
                          {RECENT_TRADES.map((trade, i) => (
                             <tr key={i} className="border-b border-[#161616] hover:bg-[#111]">
                                <td className="px-4 py-2 text-white">{trade.outcome}</td>
                                <td className={cn("px-4 py-2 font-medium", trade.type === 'BUY' ? "text-emerald-500" : "text-red-500")}>{trade.type}</td>
                                <td className="px-4 py-2">{trade.price}</td>
                                <td className="px-4 py-2 text-gray-300">{trade.amount}</td>
                                <td className="px-4 py-2 text-gray-300">{trade.total}</td>
                                <td className="px-4 py-2">{trade.age}</td>
                                <td className="px-4 py-2 text-right text-blue-400 cursor-pointer hover:underline">{trade.trader}</td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 </div>
              </div>
           </div>

           {/* Right Section (Order Book + Ticket) */}
           <div className="flex shrink-0 border-l border-[#1e1e1e]">
               <OrderBook />
               <TradeTicket />
           </div>
        </div>
        
        {/* Status Bar */}
        <div className="h-6 border-t border-[#1e1e1e] bg-[#090909] flex items-center justify-between px-4 text-[9px] text-gray-500">
           <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
              <span>STABLE</span>
           </div>
           <div className="flex items-center gap-4">
              <span>GAS: 12 Gwei</span>
              <span>ETH: $2,450.20</span>
           </div>
        </div>
      </div>
    </TerminalLayout>
  );
}

// Icon helper
function Activity(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}
