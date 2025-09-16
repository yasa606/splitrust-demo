'use client';

import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';

interface TradingChartProps {
  instrument: string;
  currentPrice: number;
}

interface PricePoint {
  time: string;
  price: number;
  timestamp: number;
}

export default function TradingChart({ instrument, currentPrice }: TradingChartProps) {
  const [priceHistory, setPriceHistory] = useState<PricePoint[]>([]);

  useEffect(() => {
    // Initialize with some historical data
    const now = Date.now();
    const initialData: PricePoint[] = [];
    
    for (let i = 50; i >= 0; i--) {
      const timestamp = now - (i * 60000); // 1 minute intervals
      const basePrice = getBasePrice(instrument);
      const variation = (Math.random() - 0.5) * 0.05; // ±2.5% variation
      const price = basePrice * (1 + variation);
      
      initialData.push({
        time: new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        price: Math.round(price * 100) / 100,
        timestamp,
      });
    }
    
    setPriceHistory(initialData);
  }, [instrument]);

  useEffect(() => {
    // Add new price point when currentPrice updates
    const now = Date.now();
    const newPoint: PricePoint = {
      time: new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      price: Math.round(currentPrice * 100) / 100,
      timestamp: now,
    };

    setPriceHistory(prev => {
      const updated = [...prev.slice(-49), newPoint]; // Keep last 50 points
      return updated;
    });
  }, [currentPrice]);

  const getBasePrice = (instrument: string): number => {
    const basePrices: { [key: string]: number } = {
      'BTC-TEST/SPLT': 45000,
      'ETH-TEST/SPLT': 2800,
      'SPLT/USD': 1.0,
    };
    return basePrices[instrument] || 1.0;
  };

  const formatPrice = (value: number) => {
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}k`;
    }
    return `$${value.toFixed(2)}`;
  };

  const minPrice = Math.min(...priceHistory.map(p => p.price));
  const maxPrice = Math.max(...priceHistory.map(p => p.price));
  const priceRange = maxPrice - minPrice;
  const yAxisDomain = [
    minPrice - priceRange * 0.1,
    maxPrice + priceRange * 0.1
  ];

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={priceHistory}
          margin={{ top: 10, right: 30, left: 20, bottom: 10 }}
        >
          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke="rgba(212, 175, 55, 0.1)"
            vertical={false}
          />
          <XAxis 
            dataKey="time"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: '#888888' }}
            interval="preserveStartEnd"
          />
          <YAxis 
            domain={yAxisDomain}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: '#888888' }}
            tickFormatter={formatPrice}
          />
          <Line 
            type="monotone" 
            dataKey="price" 
            stroke="#D4AF37"
            strokeWidth={2}
            dot={false}
            activeDot={{ 
              r: 4, 
              fill: '#D4AF37',
              stroke: '#121212',
              strokeWidth: 2 
            }}
          />
        </LineChart>
      </ResponsiveContainer>

      <div className="flex items-center justify-between mt-4 text-xs text-gray-medium">
        <span>📊 Live Demo Chart</span>
        <span>Updates every 3 seconds</span>
      </div>
    </div>
  );
}