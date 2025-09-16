'use client';

import { motion } from 'framer-motion';
import { User, Trade, Wallet, Feedback } from '@/lib/database';
import { TradingEngine } from '@/lib/trading-engine';

interface AdminOverviewProps {
  users: User[];
  trades: Trade[];
  wallets: Wallet[];
  feedback: Feedback[];
  onRefresh: () => void;
}

export default function AdminOverview({ users, trades, wallets, feedback, onRefresh }: AdminOverviewProps) {
  const stats = {
    totalUsers: users.length,
    activeUsers: users.filter(u => u.role === 'user').length,
    totalTrades: trades.length,
    openTrades: trades.filter(t => t.status === 'open').length,
    settledTrades: trades.filter(t => t.status === 'settled').length,
    totalVolume: trades.reduce((sum, t) => sum + (t.amount * t.price_open), 0),
    totalCollateral: trades.filter(t => t.status !== 'settled').reduce((sum, t) => sum + t.collateral_amount, 0),
    totalFeedback: feedback.length,
    avgRating: feedback.length > 0 ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length : 0,
    totalWalletBalance: wallets.reduce((sum, w) => sum + w.total_balance, 0),
  };

  const handleAutoMatch = async () => {
    try {
      const result = await TradingEngine.autoMatchOpenTrades();
      alert(`Matched ${result.matched} trades. ${result.errors.length} errors.`);
      onRefresh();
    } catch (error) {
      alert('Failed to auto-match trades');
    }
  };

  const handleExportDB = () => {
    try {
      // Export database
      const dbData = JSON.stringify({
        users,
        trades,
        wallets,
        feedback,
        exportDate: new Date().toISOString(),
      }, null, 2);

      const blob = new Blob([dbData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `splitrust-db-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      alert('Failed to export database');
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
      >
        <h3 className="text-lg font-semibold text-gold mb-4">Quick Actions</h3>
        <div className="flex flex-wrap gap-3">
          <motion.button
            onClick={handleAutoMatch}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium transition-colors"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Auto-Match Open Trades
          </motion.button>
          
          <motion.button
            onClick={onRefresh}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium transition-colors"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Refresh Data
          </motion.button>
          
          <motion.button
            onClick={handleExportDB}
            className="px-4 py-2 bg-gold hover:bg-gold-light text-charcoal rounded-md text-sm font-medium transition-colors"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Export Database
          </motion.button>
        </div>
      </motion.div>

      {/* System Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-medium text-sm">Total Users</p>
              <p className="text-2xl font-bold text-white">{stats.totalUsers}</p>
              <p className="text-xs text-gray-medium mt-1">
                {stats.activeUsers} active users
              </p>
            </div>
            <div className="text-3xl">👥</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-medium text-sm">Total Trades</p>
              <p className="text-2xl font-bold text-white">{stats.totalTrades}</p>
              <p className="text-xs text-gray-medium mt-1">
                {stats.openTrades} open, {stats.settledTrades} settled
              </p>
            </div>
            <div className="text-3xl">💱</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-medium text-sm">Trading Volume</p>
              <p className="text-2xl font-bold text-white">
                ${stats.totalVolume.toLocaleString()}
              </p>
              <p className="text-xs text-gray-medium mt-1">
                ${stats.totalCollateral.toLocaleString()} locked collateral
              </p>
            </div>
            <div className="text-3xl">📈</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-medium text-sm">User Feedback</p>
              <p className="text-2xl font-bold text-white">{stats.totalFeedback}</p>
              <p className="text-xs text-gray-medium mt-1">
                {stats.avgRating.toFixed(1)} ⭐ average rating
              </p>
            </div>
            <div className="text-3xl">💬</div>
          </div>
        </motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
      >
        <h3 className="text-lg font-semibold text-gold mb-4">Recent Activity</h3>
        
        {/* Recent Trades */}
        <div className="mb-6">
          <h4 className="text-md font-medium text-white mb-3">Latest Trades</h4>
          <div className="space-y-2">
            {trades.slice(0, 5).map((trade) => (
              <div key={trade.id} className="flex items-center justify-between p-3 bg-charcoal rounded-lg">
                <div className="flex items-center space-x-3">
                  <span className={`text-sm font-medium ${
                    trade.side === 'buy' ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {trade.side.toUpperCase()}
                  </span>
                  <span className="text-white text-sm">{trade.instrument}</span>
                  <span className="text-gray-medium text-xs">
                    Amount: {trade.amount}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    trade.status === 'open' ? 'bg-yellow-900 text-yellow-300' :
                    trade.status === 'matched' ? 'bg-blue-900 text-blue-300' :
                    trade.status === 'settled' ? 'bg-green-900 text-green-300' :
                    'bg-red-900 text-red-300'
                  }`}>
                    {trade.status.toUpperCase()}
                  </span>
                  <span className="text-gray-medium text-xs">
                    {new Date(trade.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Feedback */}
        <div>
          <h4 className="text-md font-medium text-white mb-3">Latest Feedback</h4>
          <div className="space-y-2">
            {feedback.slice(0, 3).map((fb) => (
              <div key={fb.id} className="p-3 bg-charcoal rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-gold font-medium text-sm">
                      {'⭐'.repeat(fb.rating)}
                    </span>
                    <span className="text-gray-medium text-xs">
                      {new Date(fb.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {fb.tags && (
                    <span className="text-xs text-blue-400 bg-blue-900/30 px-2 py-1 rounded">
                      {fb.tags}
                    </span>
                  )}
                </div>
                {fb.comment && (
                  <p className="text-gray-light text-sm">{fb.comment}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}