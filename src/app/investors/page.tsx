'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { auth } from '@/lib/auth';
import { User, db, Partnership, TraderProfile, InvestmentTrade } from '@/lib/database';

export default function InvestorsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [traders, setTraders] = useState<(TraderProfile & { name: string; email: string })[]>([]);
  const [partnerships, setPartnerships] = useState<Partnership[]>([]);
  const [selectedTrader, setSelectedTrader] = useState<(TraderProfile & { name: string; email: string }) | null>(null);
  const [investmentAmount, setInvestmentAmount] = useState<number>(1000);
  const [showContractModal, setShowContractModal] = useState(false);
  const [selectedPartnership, setSelectedPartnership] = useState<Partnership | null>(null);
  const [partnershipTrades, setPartnershipTrades] = useState<InvestmentTrade[]>([]);
  const [showTradesModal, setShowTradesModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.subscribe((currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.role === 'investor') {
        loadData(currentUser.id);
      }
    });

    const currentUser = auth.getCurrentUser();
    setUser(currentUser);
    if (currentUser && currentUser.role === 'investor') {
      loadData(currentUser.id);
    }
    return unsubscribe;
  }, []);

  const loadData = async (userId: string) => {
    try {
      const [tradersData, partnershipsData] = await Promise.all([
        db.getTraderProfiles(),
        db.getPartnershipsByUser(userId, 'investor')
      ]);
      setTraders(tradersData);
      setPartnerships(partnershipsData);
    } catch (error) {
      console.error('Failed to load data:', error);
      // Show user-friendly message with solution
      alert('Database needs to be updated with new partnership features. Please refresh the page to continue.');
    } finally {
      setLoading(false);
    }
  };

  const generateContractTerms = (trader: TraderProfile & { name: string }, amount: number) => {
    return `INVESTMENT PARTNERSHIP AGREEMENT

Investor: ${user?.name} (${user?.email})
Trader: ${trader.name} (${trader.email})
Investment Amount: $${amount.toLocaleString()}

TERMS AND CONDITIONS:

1. PROFIT SHARING
   • Investor receives 45% of all profits
   • Trader receives 35% of all profits  
   • Platform receives 20% of all profits

2. LOSS SHARING
   • Investor bears 50% of all losses
   • Trader bears 50% of all losses
   • Losses are deducted from the investment amount

3. TRADING AUTHORITY
   • Trader has full discretion over trading decisions
   • Investor cannot interfere with trading strategy
   • All trades are executed using the investment amount

4. MONITORING RIGHTS
   • Investor has read-only access to all trades
   • Real-time portfolio performance tracking
   • Monthly performance reports

5. TERMINATION
   • Either party can terminate with 48-hour notice
   • Upon termination, remaining funds are returned to investor
   • Active trades will be closed at market prices

6. RISK DISCLOSURE
   • Trading involves substantial risk of loss
   • Past performance does not guarantee future results
   • Maximum loss is limited to the investment amount

By accepting this agreement, both parties acknowledge understanding and acceptance of these terms.

Trader Performance Summary:
• Success Rate: ${trader.success_rate}%
• Total Trades: ${trader.total_trades}
• Net Profit: $${(trader.total_profit - trader.total_loss).toLocaleString()}
• Rating: ${trader.rating}/5.0
• Specialties: ${JSON.parse(trader.specialties || '[]').join(', ')}`;
  };

  const handleSendContract = async () => {
    if (!selectedTrader || !user) return;

    try {
      const contractTerms = generateContractTerms(selectedTrader, investmentAmount);
      
      await db.createPartnership({
        investor_id: user.id,
        trader_id: selectedTrader.user_id,
        investment_amount: investmentAmount,
        profit_share_investor: 45,
        profit_share_trader: 35,
        profit_share_platform: 20,
        status: 'pending',
        contract_terms: contractTerms
      });

      // Refresh partnerships
      const updatedPartnerships = await db.getPartnershipsByUser(user.id, 'investor');
      setPartnerships(updatedPartnerships);
      
      setShowContractModal(false);
      setSelectedTrader(null);
      
      alert('Contract sent successfully! The trader will be notified.');
    } catch (error) {
      console.error('Failed to send contract:', error);
      alert('Failed to send contract. Please try again.');
    }
  };

  const handleViewTrades = async (partnership: Partnership) => {
    try {
      const trades = await db.getInvestmentTradesByPartnership(partnership.id);
      setPartnershipTrades(trades);
      setSelectedPartnership(partnership);
      setShowTradesModal(true);
    } catch (error) {
      console.error('Failed to load trades:', error);
      alert('Failed to load trades. Please try again.');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-charcoal flex items-center justify-center pb-20">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Please log in</h1>
          <p className="text-gray-medium">You need to be logged in as an investor to access this page.</p>
        </div>
      </div>
    );
  }

  if (user.role !== 'investor') {
    return (
      <div className="min-h-screen bg-charcoal flex items-center justify-center pb-20">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Access Denied</h1>
          <p className="text-gray-medium">This page is only accessible to investors.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-charcoal pb-20">
      <div className="pt-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">
              Investor Dashboard
            </h1>
            <p className="text-gray-medium">
              Browse traders and manage your investment partnerships
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-gold border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Available Traders */}
              <div className="lg:col-span-2">
                <h2 className="text-xl font-semibold text-white mb-4">Available Traders</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {traders.map((trader) => {
                    const hasActivePartnership = partnerships.some(p => p.trader_id === trader.user_id && (p.status === 'pending' || p.status === 'active'));
                    
                    return (
                      <motion.div
                        key={trader.user_id}
                        className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
                        whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-gold">{trader.name}</h3>
                            <div className="flex items-center space-x-2 mt-1">
                              <span className="text-yellow-400">★</span>
                              <span className="text-white">{trader.rating.toFixed(1)}</span>
                              <span className="text-gray-medium">({trader.total_trades} trades)</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-green-400 font-semibold">{trader.success_rate}%</div>
                            <div className="text-xs text-gray-medium">Success Rate</div>
                          </div>
                        </div>

                        <p className="text-gray-light text-sm mb-4 line-clamp-3">
                          {trader.bio}
                        </p>

                        <div className="flex flex-wrap gap-2 mb-4">
                          {JSON.parse(trader.specialties || '[]').map((specialty: string, index: number) => (
                            <span key={index} className="px-2 py-1 bg-gold/20 text-gold text-xs rounded-full">
                              {specialty}
                            </span>
                          ))}
                        </div>

                        <div className="flex justify-between items-center text-sm text-gray-medium mb-4">
                          <span>Net Profit: <span className="text-green-400">${(trader.total_profit - trader.total_loss).toLocaleString()}</span></span>
                          <span>Active: {trader.active_partnerships}</span>
                        </div>

                        {hasActivePartnership ? (
                          <div className="text-center py-2 px-4 bg-gold/10 text-gold rounded-md text-sm">
                            Partnership Exists
                          </div>
                        ) : (
                          <motion.button
                            onClick={() => {
                              setSelectedTrader(trader);
                              setShowContractModal(true);
                            }}
                            className="w-full py-2 px-4 bg-gradient-to-r from-gold to-gold-light text-charcoal rounded-md font-semibold hover:from-gold-light hover:to-gold transition-all duration-200"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                          >
                            Send Contract
                          </motion.button>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Your Partnerships */}
              <div>
                <h2 className="text-xl font-semibold text-white mb-4">Your Partnerships</h2>
                <div className="space-y-4">
                  {partnerships.length === 0 ? (
                    <div className="text-center py-8 text-gray-medium">
                      No partnerships yet
                    </div>
                  ) : (
                    partnerships.map((partnership) => (
                      <motion.div
                        key={partnership.id}
                        className="bg-charcoal-light border border-gold/20 rounded-lg p-4"
                        whileHover={{ borderColor: "rgba(212, 175, 55, 0.4)" }}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold text-white">{partnership.trader_name}</h3>
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            partnership.status === 'active' ? 'bg-green-900/20 text-green-400' :
                            partnership.status === 'pending' ? 'bg-yellow-900/20 text-yellow-400' :
                            'bg-red-900/20 text-red-400'
                          }`}>
                            {partnership.status}
                          </span>
                        </div>
                        <div className="text-sm text-gray-medium space-y-1">
                          <div>Investment: ${partnership.investment_amount.toLocaleString()}</div>
                          <div>Created: {new Date(partnership.created_at).toLocaleDateString()}</div>
                          {partnership.status === 'active' && (
                            <motion.button
                              onClick={() => handleViewTrades(partnership)}
                              className="mt-2 text-xs text-gold hover:text-gold-light underline"
                              whileHover={{ scale: 1.05 }}
                            >
                              View Trades
                            </motion.button>
                          )}
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Contract Modal */}
      <AnimatePresence>
        {showContractModal && selectedTrader && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={(e) => e.target === e.currentTarget && setShowContractModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-charcoal-light border border-gold/20 rounded-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gold">Investment Contract</h2>
                <motion.button
                  onClick={() => setShowContractModal(false)}
                  className="text-gray-medium hover:text-white transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  ✕
                </motion.button>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-white mb-2">
                  Investment Amount
                </label>
                <input
                  type="number"
                  value={investmentAmount}
                  onChange={(e) => setInvestmentAmount(Number(e.target.value))}
                  min="100"
                  step="100"
                  className="w-full px-3 py-2 bg-charcoal border border-gold/20 rounded-md text-white focus:ring-2 focus:ring-gold focus:border-transparent"
                />
              </div>

              <div className="mb-6">
                <h3 className="text-sm font-medium text-white mb-2">Contract Preview</h3>
                <div className="bg-charcoal border border-gold/10 rounded-md p-4 h-64 overflow-y-auto">
                  <pre className="text-xs text-gray-light whitespace-pre-wrap">
                    {generateContractTerms(selectedTrader, investmentAmount)}
                  </pre>
                </div>
              </div>

              <div className="flex space-x-4">
                <motion.button
                  onClick={() => setShowContractModal(false)}
                  className="flex-1 py-2 px-4 border border-gray-600 text-gray-light rounded-md hover:bg-gray-600 transition-colors"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Cancel
                </motion.button>
                <motion.button
                  onClick={handleSendContract}
                  className="flex-1 py-2 px-4 bg-gradient-to-r from-gold to-gold-light text-charcoal rounded-md font-semibold hover:from-gold-light hover:to-gold transition-all duration-200"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Send Contract
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trades Monitoring Modal */}
      <AnimatePresence>
        {showTradesModal && selectedPartnership && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={(e) => e.target === e.currentTarget && setShowTradesModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-charcoal-light border border-gold/20 rounded-lg p-6 w-full max-w-4xl max-h-[80vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gold">Trading Performance</h2>
                  <p className="text-gray-medium">{selectedPartnership.trader_name} • Investment: ${selectedPartnership.investment_amount.toLocaleString()}</p>
                </div>
                <motion.button
                  onClick={() => setShowTradesModal(false)}
                  className="text-gray-medium hover:text-white transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  ✕
                </motion.button>
              </div>

              {partnershipTrades.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-4xl mb-4">📊</div>
                  <h3 className="text-lg font-semibold text-white mb-2">No Trades Yet</h3>
                  <p className="text-gray-medium">Your trader hasn't executed any trades with your investment yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Performance Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-charcoal p-4 rounded-lg text-center">
                      <div className="text-2xl font-bold text-white">{partnershipTrades.length}</div>
                      <div className="text-xs text-gray-medium">Total Trades</div>
                    </div>
                    <div className="bg-charcoal p-4 rounded-lg text-center">
                      <div className={`text-2xl font-bold ${
                        partnershipTrades.reduce((sum, t) => sum + t.profit_loss, 0) >= 0 ? 'text-green-400' : 'text-red-400'
                      }`}>
                        ${partnershipTrades.reduce((sum, t) => sum + t.profit_loss, 0).toFixed(2)}
                      </div>
                      <div className="text-xs text-gray-medium">Total P/L</div>
                    </div>
                    <div className="bg-charcoal p-4 rounded-lg text-center">
                      <div className={`text-2xl font-bold ${
                        partnershipTrades.reduce((sum, t) => sum + t.investor_payout, 0) >= selectedPartnership.investment_amount ? 'text-green-400' : 'text-red-400'
                      }`}>
                        ${partnershipTrades.reduce((sum, t) => sum + t.investor_payout, 0).toFixed(2)}
                      </div>
                      <div className="text-xs text-gray-medium">Your Returns</div>
                    </div>
                    <div className="bg-charcoal p-4 rounded-lg text-center">
                      <div className="text-2xl font-bold text-gold">
                        {((partnershipTrades.filter(t => t.profit_loss > 0).length / partnershipTrades.length) * 100).toFixed(1)}%
                      </div>
                      <div className="text-xs text-gray-medium">Win Rate</div>
                    </div>
                  </div>

                  {/* Trades List */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-4">Trade History</h3>
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {partnershipTrades.map((trade) => (
                        <motion.div
                          key={trade.id}
                          className="bg-charcoal border border-gold/10 rounded-lg p-4"
                          whileHover={{ borderColor: "rgba(212, 175, 55, 0.3)" }}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center space-x-2 mb-2">
                                <span className="text-white font-medium">{trade.instrument}</span>
                                <span className={`px-2 py-1 text-xs rounded-full ${
                                  trade.side === 'buy' ? 'bg-green-900/20 text-green-400' : 'bg-red-900/20 text-red-400'
                                }`}>
                                  {trade.side?.toUpperCase()}
                                </span>
                                <span className="text-gray-medium text-xs">
                                  ${trade.amount} @ ${trade.price_open}
                                </span>
                              </div>
                              <div className="text-sm text-gray-medium">
                                Investment Used: ${trade.investment_used.toFixed(2)}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className={`font-semibold ${
                                trade.profit_loss >= 0 ? 'text-green-400' : 'text-red-400'
                              }`}>
                                {trade.profit_loss >= 0 ? '+' : ''}${trade.profit_loss.toFixed(2)}
                              </div>
                              <div className="text-xs text-gray-medium">
                                Your share: ${trade.investor_payout.toFixed(2)}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
