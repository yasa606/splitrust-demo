'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Wallet, db } from '@/lib/database';

interface WalletPanelProps {
  user: User;
  wallets: Wallet[];
  onDepositSuccess: () => void;
}

export default function WalletPanel({ user, wallets, onDepositSuccess }: WalletPanelProps) {
  const [showDeposit, setShowDeposit] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('SPLT');
  const [isDepositing, setIsDepositing] = useState(false);

  const handleFakeDeposit = async () => {
    if (!depositAmount || parseFloat(depositAmount) <= 0) return;
    
    setIsDepositing(true);
    
    try {
      const amount = parseFloat(depositAmount);
      const wallet = wallets.find(w => w.currency === selectedCurrency);
      
      if (wallet) {
        // Update wallet balance
        await db.updateWalletBalance(
          wallet.id,
          wallet.available_balance + amount,
          wallet.locked_balance
        );
        
        // Add transaction record
        await db.addTransaction({
          wallet_id: wallet.id,
          type: 'deposit_demo',
          amount: amount,
          reference: `Fake deposit of ${amount} ${selectedCurrency}`
        });
        
        setDepositAmount('');
        setShowDeposit(false);
        onDepositSuccess();
      }
    } catch (error) {
      console.error('Deposit failed:', error);
    }
    
    setIsDepositing(false);
  };

  const formatBalance = (balance: number) => {
    return balance.toLocaleString(undefined, { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    });
  };

  return (
    <div className="bg-charcoal-light border border-gold/20 rounded-lg p-4 h-fit">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gold">Demo Wallet</h3>
        <motion.button
          onClick={() => setShowDeposit(!showDeposit)}
          className="px-3 py-1 bg-gold text-charcoal rounded text-sm font-medium hover:bg-gold-light transition-colors"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Fake Deposit
        </motion.button>
      </div>

      <div className="text-xs text-gray-medium mb-4">
        🔐 Non-Custodial • demo:splitrust-{user.id.slice(-6)}
      </div>

      {/* Wallet Balances */}
      <div className="space-y-3 mb-4">
        {wallets.map((wallet) => (
          <motion.div
            key={wallet.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-charcoal rounded-lg p-3"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-white">{wallet.currency}</span>
              <span className="text-xs text-gray-medium">
                Total: ${formatBalance(wallet.total_balance)}
              </span>
            </div>
            
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-gray-medium">Available:</span>
                <span className="text-green-400 font-medium">
                  ${formatBalance(wallet.available_balance)}
                </span>
              </div>
              
              {wallet.locked_balance > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-medium">Locked Collateral:</span>
                  <span className="text-gold font-medium">
                    ${formatBalance(wallet.locked_balance)}
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Demo Deposit Modal */}
      <AnimatePresence>
        {showDeposit && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-charcoal rounded-lg p-4 border border-gold/20 mb-4"
          >
            <h4 className="text-gold font-medium mb-3">Fake Deposit</h4>
            
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-white mb-1">Currency</label>
                <select
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value)}
                  className="w-full px-3 py-2 bg-charcoal-lighter border border-gold/20 rounded text-white text-sm"
                >
                  {wallets.map(wallet => (
                    <option key={wallet.currency} value={wallet.currency}>
                      {wallet.currency}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm text-white mb-1">Amount</label>
                <input
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-charcoal-lighter border border-gold/20 rounded text-white text-sm"
                  placeholder="1000.00"
                  step="0.01"
                  min="0"
                />
              </div>
              
              <div className="flex space-x-2">
                <motion.button
                  onClick={handleFakeDeposit}
                  disabled={!depositAmount || parseFloat(depositAmount) <= 0 || isDepositing}
                  className="flex-1 py-2 bg-gold text-charcoal rounded text-sm font-medium hover:bg-gold-light transition-colors disabled:opacity-50"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {isDepositing ? 'Processing...' : 'Deposit'}
                </motion.button>
                <button
                  onClick={() => setShowDeposit(false)}
                  className="flex-1 py-2 bg-charcoal-lighter text-white rounded text-sm font-medium hover:bg-charcoal transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
            
            <div className="text-xs text-gold mt-2">
              ⚠️ Demo funds only - not real money
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick deposit buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => {
            setDepositAmount('1000');
            setShowDeposit(true);
          }}
          className="px-3 py-2 bg-charcoal hover:bg-charcoal-lighter text-white rounded text-sm transition-colors"
        >
          +$1k SPLT
        </button>
        <button
          onClick={() => {
            setDepositAmount('5000');
            setShowDeposit(true);
          }}
          className="px-3 py-2 bg-charcoal hover:bg-charcoal-lighter text-white rounded text-sm transition-colors"
        >
          +$5k SPLT
        </button>
      </div>

      <div className="mt-4 p-3 bg-gold/10 border border-gold/30 rounded-lg">
        <div className="text-xs text-gold">
          <div className="font-medium mb-1">💡 Demo Notice</div>
          <div>All balances are simulated. Use "Fake Deposit" to add demo funds.</div>
        </div>
      </div>
    </div>
  );
}