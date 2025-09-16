'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Wallet, Trade, db } from '@/lib/database';
import MarketList from './trading/MarketList';
import TradingChart from './trading/TradingChart';
import OrderPanel from './trading/OrderPanel';
import WalletPanel from './trading/WalletPanel';
import TradeHistory from './trading/TradeHistory';

interface TradingWorkspaceProps {
  user: User;
}

export default function TradingWorkspace({ user }: TradingWorkspaceProps) {
  const [selectedInstrument, setSelectedInstrument] = useState('BTC-TEST/SPLT');
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [currentPrice, setCurrentPrice] = useState(45000);
  const [loading, setLoading] = useState(true);

  // Market instruments
  const instruments = [
    { symbol: 'BTC-TEST/SPLT', name: 'Bitcoin Test', basePrice: 45000, change: 2.34 },
    { symbol: 'ETH-TEST/SPLT', name: 'Ethereum Test', basePrice: 2800, change: -1.45 },
    { symbol: 'SPLT/USD', name: 'Splitrust Token', basePrice: 1.0, change: 0.12 },
  ];

  useEffect(() => {
    loadUserData();
  }, [user.id]);

  // Price simulation
  useEffect(() => {
    const interval = setInterval(() => {
      const basePrice = instruments.find(i => i.symbol === selectedInstrument)?.basePrice || 1;
      const newPrice = db.getMarketPrice(selectedInstrument);
      setCurrentPrice(newPrice);
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedInstrument]);

  const loadUserData = async () => {
    try {
      const [userWallets, userTrades] = await Promise.all([
        db.getUserWallets(user.id),
        db.getTrades(10),
      ]);
      
      setWallets(userWallets);
      setTrades(userTrades.filter(t => t.maker_user_id === user.id || t.taker_user_id === user.id));
      setLoading(false);
    } catch (error) {
      console.error('Failed to load user data:', error);
      setLoading(false);
    }
  };

  const refreshData = () => {
    loadUserData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-180px)]">
      {/* Left Sidebar - Market List */}
      <div className="lg:col-span-1">
        <MarketList
          instruments={instruments}
          selectedInstrument={selectedInstrument}
          onInstrumentSelect={setSelectedInstrument}
        />
      </div>

      {/* Center - Trading Chart and Order Panel */}
      <div className="lg:col-span-2 space-y-6">
        {/* Trading Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-charcoal-light border border-gold/20 rounded-lg p-6 h-80"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-semibold text-white">{selectedInstrument}</h2>
              <div className="flex items-center space-x-4 mt-1">
                <span className="text-2xl font-bold text-gold">
                  ${currentPrice.toLocaleString()}
                </span>
                <span className={`text-sm ${
                  instruments.find(i => i.symbol === selectedInstrument)?.change && 
                  instruments.find(i => i.symbol === selectedInstrument)!.change > 0 
                    ? 'text-green-400' : 'text-red-400'
                }`}>
                  {instruments.find(i => i.symbol === selectedInstrument)?.change > 0 ? '+' : ''}
                  {instruments.find(i => i.symbol === selectedInstrument)?.change?.toFixed(2)}%
                </span>
              </div>
            </div>
            <div className="text-xs text-gray-medium">
              Last updated: {new Date().toLocaleTimeString()}
            </div>
          </div>
          
          <TradingChart 
            instrument={selectedInstrument} 
            currentPrice={currentPrice}
          />
        </motion.div>

        {/* Order Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <OrderPanel
            user={user}
            instrument={selectedInstrument}
            currentPrice={currentPrice}
            wallets={wallets}
            onTradeCreated={refreshData}
          />
        </motion.div>
      </div>

      {/* Right Sidebar - Wallet and Trade History */}
      <div className="lg:col-span-1 space-y-6">
        {/* Wallet Panel */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <WalletPanel
            user={user}
            wallets={wallets}
            onDepositSuccess={refreshData}
          />
        </motion.div>

        {/* Trade History */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <TradeHistory
            trades={trades}
            currentUserId={user.id}
          />
        </motion.div>
      </div>
    </div>
  );
}