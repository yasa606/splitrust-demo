'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { auth } from '@/lib/auth';
import { User, db, Partnership } from '@/lib/database';

export default function TradersPage() {
  const [user, setUser] = useState<User | null>(null);
  const [partnerships, setPartnerships] = useState<Partnership[]>([]);
  const [selectedContract, setSelectedContract] = useState<Partnership | null>(null);
  const [showContractModal, setShowContractModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.subscribe((currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.role === 'trader') {
        loadPartnerships(currentUser.id);
      }
    });

    const currentUser = auth.getCurrentUser();
    setUser(currentUser);
    if (currentUser && currentUser.role === 'trader') {
      loadPartnerships(currentUser.id);
    }
    return unsubscribe;
  }, []);

  const loadPartnerships = async (userId: string) => {
    try {
      const partnershipsData = await db.getPartnershipsByUser(userId, 'trader');
      setPartnerships(partnershipsData);
    } catch (error) {
      console.error('Failed to load partnerships:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleContractResponse = async (partnershipId: string, accept: boolean) => {
    try {
      const status = accept ? 'active' : 'cancelled';
      const acceptedAt = accept ? new Date().toISOString() : undefined;
      
      await db.updatePartnershipStatus(partnershipId, status, acceptedAt);
      
      // Refresh partnerships
      if (user) {
        await loadPartnerships(user.id);
      }
      
      setShowContractModal(false);
      setSelectedContract(null);
      
      const message = accept ? 'Contract accepted! You can now start trading with the investor\'s funds.' : 'Contract declined.';
      alert(message);
    } catch (error) {
      console.error('Failed to update contract:', error);
      alert('Failed to update contract. Please try again.');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-charcoal flex items-center justify-center pb-20">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Please log in</h1>
          <p className="text-gray-medium">You need to be logged in as a trader to access this page.</p>
        </div>
      </div>
    );
  }

  if (user.role !== 'trader') {
    return (
      <div className="min-h-screen bg-charcoal flex items-center justify-center pb-20">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Access Denied</h1>
          <p className="text-gray-medium">This page is only accessible to traders.</p>
        </div>
      </div>
    );
  }

  const pendingContracts = partnerships.filter(p => p.status === 'pending');
  const activePartnerships = partnerships.filter(p => p.status === 'active');
  const completedPartnerships = partnerships.filter(p => p.status === 'completed' || p.status === 'cancelled');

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
              Trader Dashboard
            </h1>
            <p className="text-gray-medium">
              Manage your investment partnerships and contract offers
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-gold border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Pending Contracts */}
              {pendingContracts.length > 0 && (
                <div>
                  <h2 className="text-xl font-semibold text-gold mb-4">
                    Pending Contract Offers ({pendingContracts.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {pendingContracts.map((contract) => (
                      <motion.div
                        key={contract.id}
                        className="bg-charcoal-light border border-yellow-400/30 rounded-lg p-6"
                        whileHover={{ scale: 1.02, borderColor: "rgba(255, 193, 7, 0.5)" }}
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-white">{contract.investor_name}</h3>
                            <span className="px-2 py-1 bg-yellow-900/20 text-yellow-400 text-xs rounded-full">
                              Pending
                            </span>
                          </div>
                          <div className="text-right">
                            <div className="text-gold font-bold text-xl">
                              ${contract.investment_amount.toLocaleString()}
                            </div>
                            <div className="text-xs text-gray-medium">Investment</div>
                          </div>
                        </div>

                        <div className="space-y-2 text-sm text-gray-light mb-4">
                          <div>Profit Share: <span className="text-green-400">{contract.profit_share_trader}%</span></div>
                          <div>Created: {new Date(contract.created_at).toLocaleDateString()}</div>
                        </div>

                        <div className="flex space-x-2">
                          <motion.button
                            onClick={() => {
                              setSelectedContract(contract);
                              setShowContractModal(true);
                            }}
                            className="flex-1 py-2 px-3 bg-gold/20 text-gold text-sm rounded-md hover:bg-gold/30 transition-colors"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                          >
                            View Contract
                          </motion.button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Active Partnerships */}
              {activePartnerships.length > 0 && (
                <div>
                  <h2 className="text-xl font-semibold text-green-400 mb-4">
                    Active Partnerships ({activePartnerships.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {activePartnerships.map((partnership) => (
                      <motion.div
                        key={partnership.id}
                        className="bg-charcoal-light border border-green-400/30 rounded-lg p-6"
                        whileHover={{ scale: 1.02, borderColor: "rgba(34, 197, 94, 0.5)" }}
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-white">{partnership.investor_name}</h3>
                            <span className="px-2 py-1 bg-green-900/20 text-green-400 text-xs rounded-full">
                              Active
                            </span>
                          </div>
                          <div className="text-right">
                            <div className="text-gold font-bold text-xl">
                              ${partnership.investment_amount.toLocaleString()}
                            </div>
                            <div className="text-xs text-gray-medium">Available</div>
                          </div>
                        </div>

                        <div className="space-y-2 text-sm text-gray-light mb-4">
                          <div>Your Share: <span className="text-green-400">{partnership.profit_share_trader}%</span></div>
                          <div>Started: {new Date(partnership.accepted_at || partnership.created_at).toLocaleDateString()}</div>
                        </div>

                        <motion.button
                          className="w-full py-2 px-4 bg-gradient-to-r from-green-600 to-green-500 text-white text-sm rounded-md hover:from-green-500 hover:to-green-400 transition-all duration-200"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => window.location.href = '/platform'}
                        >
                          Start Trading
                        </motion.button>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Contract History */}
              {completedPartnerships.length > 0 && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-light mb-4">
                    Contract History ({completedPartnerships.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {completedPartnerships.map((partnership) => (
                      <motion.div
                        key={partnership.id}
                        className="bg-charcoal-light border border-gray-600/30 rounded-lg p-6"
                        whileHover={{ scale: 1.01 }}
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-white">{partnership.investor_name}</h3>
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              partnership.status === 'completed' ? 'bg-blue-900/20 text-blue-400' : 'bg-red-900/20 text-red-400'
                            }`}>
                              {partnership.status}
                            </span>
                          </div>
                          <div className="text-right">
                            <div className="text-gray-light font-semibold">
                              ${partnership.investment_amount.toLocaleString()}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1 text-sm text-gray-medium">
                          <div>Created: {new Date(partnership.created_at).toLocaleDateString()}</div>
                          {partnership.completed_at && (
                            <div>Ended: {new Date(partnership.completed_at).toLocaleDateString()}</div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {partnerships.length === 0 && (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">📋</div>
                  <h3 className="text-xl font-semibold text-white mb-2">No Contracts Yet</h3>
                  <p className="text-gray-medium">
                    When investors send you contract offers, they will appear here.
                  </p>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>

      {/* Contract Review Modal */}
      <AnimatePresence>
        {showContractModal && selectedContract && (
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
                <h2 className="text-xl font-bold text-gold">Contract Review</h2>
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
                <h3 className="text-lg font-semibold text-white mb-2">
                  Investment Offer from {selectedContract.investor_name}
                </h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-charcoal p-3 rounded-md">
                    <div className="text-gold font-bold text-2xl">
                      ${selectedContract.investment_amount.toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-medium">Investment Amount</div>
                  </div>
                  <div className="bg-charcoal p-3 rounded-md">
                    <div className="text-green-400 font-bold text-2xl">
                      {selectedContract.profit_share_trader}%
                    </div>
                    <div className="text-xs text-gray-medium">Your Profit Share</div>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="text-sm font-medium text-white mb-2">Full Contract Terms</h3>
                <div className="bg-charcoal border border-gold/10 rounded-md p-4 h-64 overflow-y-auto">
                  <pre className="text-xs text-gray-light whitespace-pre-wrap">
                    {selectedContract.contract_terms}
                  </pre>
                </div>
              </div>

              <div className="flex space-x-4">
                <motion.button
                  onClick={() => handleContractResponse(selectedContract.id, false)}
                  className="flex-1 py-3 px-4 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors font-semibold"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Decline Contract
                </motion.button>
                <motion.button
                  onClick={() => handleContractResponse(selectedContract.id, true)}
                  className="flex-1 py-3 px-4 bg-gradient-to-r from-green-600 to-green-500 text-white rounded-md hover:from-green-500 hover:to-green-400 transition-all duration-200 font-semibold"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Accept Contract
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}