'use client';

import { motion } from 'framer-motion';
import { Trade, User } from '@/lib/database';
import { TradingEngine } from '@/lib/trading-engine';

interface TradeManagementProps {
  trades: Trade[];
  users: User[];
  onRefresh: () => void;
}

export default function TradeManagement({ trades, users, onRefresh }: TradeManagementProps) {
  const handleForceSettle = async (tradeId: string) => {
    const result = await TradingEngine.forceSettleTrade(tradeId);
    if (result.success) {
      alert('Trade force-settled successfully');
      onRefresh();
    } else {
      alert(`Failed to settle trade: ${result.error}`);
    }
  };

  const getUserName = (userId: string) => {
    return users.find(u => u.id === userId)?.name || 'Unknown User';
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
      >
        <h3 className="text-lg font-semibold text-gold mb-4">Trade Management</h3>
        
        <div className="space-y-4">
          {trades.map((trade, index) => (
            <motion.div
              key={trade.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-charcoal border border-gold/10 rounded-lg p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-4">
                  <span className={`text-sm font-medium ${
                    trade.side === 'buy' ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {trade.side.toUpperCase()}
                  </span>
                  <span className="text-white font-medium">{trade.instrument}</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    trade.status === 'open' ? 'bg-yellow-900 text-yellow-300' :
                    trade.status === 'matched' ? 'bg-blue-900 text-blue-300' :
                    trade.status === 'settled' ? 'bg-green-900 text-green-300' :
                    'bg-red-900 text-red-300'
                  }`}>
                    {trade.status.toUpperCase()}
                  </span>
                </div>
                
                <div className="flex items-center space-x-2">
                  {trade.status !== 'settled' && (
                    <motion.button
                      onClick={() => handleForceSettle(trade.id)}
                      className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-medium transition-colors"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      Force Settle
                    </motion.button>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-gray-medium">Maker:</span>
                  <div className="text-white">{getUserName(trade.maker_user_id)}</div>
                </div>
                <div>
                  <span className="text-gray-medium">Amount:</span>
                  <div className="text-white">{trade.amount}</div>
                </div>
                <div>
                  <span className="text-gray-medium">Open Price:</span>
                  <div className="text-white">${trade.price_open.toLocaleString()}</div>
                </div>
                <div>
                  <span className="text-gray-medium">Collateral:</span>
                  <div className="text-gold">${trade.collateral_amount.toLocaleString()}</div>
                </div>
              </div>
              
              {trade.price_close && (
                <div className="mt-3 pt-3 border-t border-gold/10">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-medium">Close Price:</span>
                      <div className="text-white">${trade.price_close.toLocaleString()}</div>
                    </div>
                    <div>
                      <span className="text-gray-medium">P/L:</span>
                      <div className={`font-medium ${
                        TradingEngine.calculatePnL(trade.price_open, trade.price_close, trade.amount, trade.side) > 0
                          ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {TradingEngine.calculatePnL(trade.price_open, trade.price_close, trade.amount, trade.side).toLocaleString(undefined, {
                          signDisplay: 'always'
                        })}
                      </div>
                    </div>
                    {trade.settled_at && (
                      <div>
                        <span className="text-gray-medium">Settled:</span>
                        <div className="text-white">{new Date(trade.settled_at).toLocaleDateString()}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}