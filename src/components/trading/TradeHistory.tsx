'use client';

import { motion } from 'framer-motion';
import { Trade } from '@/lib/database';

interface TradeHistoryProps {
  trades: Trade[];
  currentUserId: string;
}

export default function TradeHistory({ trades, currentUserId }: TradeHistoryProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString([], { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: Trade['status']) => {
    switch (status) {
      case 'open': return 'text-yellow-400';
      case 'matched': return 'text-blue-400';
      case 'settled': return 'text-green-400';
      case 'cancelled': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status: Trade['status']) => {
    switch (status) {
      case 'open': return '⏳';
      case 'matched': return '🔄';
      case 'settled': return '✅';
      case 'cancelled': return '❌';
      default: return '❓';
    }
  };

  return (
    <div className="bg-charcoal-light border border-gold/20 rounded-lg p-4 h-fit">
      <h3 className="text-lg font-semibold text-gold mb-4">Recent Trades</h3>
      
      {trades.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-4xl mb-2">📊</div>
          <p className="text-gray-medium text-sm">No trades yet</p>
          <p className="text-gray-medium text-xs mt-1">
            Place your first order to get started
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-h-80 overflow-y-auto">
          {trades.map((trade, index) => (
            <motion.div
              key={trade.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-charcoal rounded-lg p-3 border border-gold/10"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className={`text-sm font-medium ${
                    trade.side === 'buy' ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {trade.side.toUpperCase()}
                  </span>
                  <span className="text-white text-sm font-medium">
                    {trade.instrument}
                  </span>
                </div>
                <div className="flex items-center space-x-1">
                  <span className="text-xs">{getStatusIcon(trade.status)}</span>
                  <span className={`text-xs font-medium ${getStatusColor(trade.status)}`}>
                    {trade.status.toUpperCase()}
                  </span>
                </div>
              </div>
              
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-medium">Amount:</span>
                  <span className="text-white">{trade.amount}</span>
                </div>
                
                <div className="flex justify-between text-xs">
                  <span className="text-gray-medium">Open Price:</span>
                  <span className="text-white">${trade.price_open.toLocaleString()}</span>
                </div>
                
                {trade.price_close && (
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-medium">Close Price:</span>
                    <span className="text-white">${trade.price_close.toLocaleString()}</span>
                  </div>
                )}
                
                <div className="flex justify-between text-xs">
                  <span className="text-gray-medium">Collateral:</span>
                  <span className="text-gold">${trade.collateral_amount.toLocaleString()}</span>
                </div>
                
                <div className="flex justify-between text-xs">
                  <span className="text-gray-medium">Created:</span>
                  <span className="text-gray-light">{formatDate(trade.created_at)}</span>
                </div>
                
                {trade.settled_at && (
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-medium">Settled:</span>
                    <span className="text-gray-light">{formatDate(trade.settled_at)}</span>
                  </div>
                )}
              </div>

              {/* P/L calculation for settled trades */}
              {trade.status === 'settled' && trade.price_close && (
                <div className="mt-2 pt-2 border-t border-gold/10">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-medium">P/L:</span>
                    <span className={`font-medium ${
                      ((trade.price_close - trade.price_open) * (trade.side === 'buy' ? 1 : -1)) > 0
                        ? 'text-green-400'
                        : 'text-red-400'
                    }`}>
                      {((trade.price_close - trade.price_open) * trade.amount * (trade.side === 'buy' ? 1 : -1)).toLocaleString(undefined, {
                        signDisplay: 'always',
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                    </span>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      <div className="mt-4 p-3 bg-gold/10 border border-gold/30 rounded-lg">
        <div className="text-xs text-gold">
          <div className="font-medium mb-1">🔄 Trade Status</div>
          <div className="space-y-1">
            <div>⏳ Open: Awaiting match</div>
            <div>🔄 Matched: Counterparty found</div>
            <div>✅ Settled: Trade completed</div>
          </div>
        </div>
      </div>
    </div>
  );
}