'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Wallet, db } from '@/lib/database';
import { TradingEngine } from '@/lib/trading-engine';

interface OrderPanelProps {
  user: User;
  instrument: string;
  currentPrice: number;
  wallets: Wallet[];
  onTradeCreated: () => void;
}

export default function OrderPanel({ user, instrument, currentPrice, wallets, onTradeCreated }: OrderPanelProps) {
  const [orderType, setOrderType] = useState<'buy' | 'sell'>('buy');
  const [amount, setAmount] = useState('');
  const [collateralPercent, setCollateralPercent] = useState(20);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const baseCurrency = instrument.split('/')[1] || 'SPLT';
  const spltWallet = wallets.find(w => w.currency === baseCurrency);
  
  const calculateCollateral = () => {
    const tradeAmount = parseFloat(amount) || 0;
    return (tradeAmount * currentPrice * collateralPercent) / 100;
  };

  const canPlaceOrder = () => {
    const tradeAmount = parseFloat(amount) || 0;
    const requiredCollateral = calculateCollateral();
    const availableBalance = spltWallet?.available_balance || 0;
    
    return tradeAmount > 0 && availableBalance >= requiredCollateral;
  };

  const handlePlaceOrder = async () => {
    if (!canPlaceOrder()) return;
    
    setIsPlacingOrder(true);
    
    try {
      const tradeAmount = parseFloat(amount);
      
      // Use TradingEngine to create trade with proper collateral management
      const result = await TradingEngine.createTrade(
        user.id,
        instrument,
        orderType,
        tradeAmount,
        currentPrice,
        collateralPercent
      );

      if (result.success && result.tradeId) {
        // Reset form
        setAmount('');
        onTradeCreated();
        
        // Show success message
        console.log(`Order placed successfully! Trade ID: ${result.tradeId}`);
        
        // Auto-match after delay (handled by TradingEngine)
        setTimeout(async () => {
          await TradingEngine.matchTrade(result.tradeId!);
        }, 2000);
        
      } else {
        console.error('Failed to place order:', result.error);
        alert(result.error || 'Failed to place order');
      }

    } catch (error) {
      console.error('Failed to place order:', error);
      alert('Failed to place order');
    }
    
    setIsPlacingOrder(false);
  };

  return (
    <div className="bg-charcoal-light border border-gold/20 rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white">Place Order</h3>
        <div className="flex bg-charcoal rounded-lg p-1">
          <button
            onClick={() => setOrderType('buy')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              orderType === 'buy'
                ? 'bg-green-600 text-white'
                : 'text-gray-medium hover:text-white'
            }`}
          >
            Buy
          </button>
          <button
            onClick={() => setOrderType('sell')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              orderType === 'sell'
                ? 'bg-red-600 text-white'
                : 'text-gray-medium hover:text-white'
            }`}
          >
            Sell
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {/* Amount */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Amount ({instrument.split('/')[0]})
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2 bg-charcoal border border-gold/20 rounded-md text-white focus:ring-2 focus:ring-gold focus:border-transparent"
            placeholder="0.00"
            step="0.01"
            min="0"
          />
        </div>

        {/* Price */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Price ({baseCurrency})
          </label>
          <div className="px-3 py-2 bg-charcoal-lighter border border-gold/10 rounded-md text-gray-medium">
            ${currentPrice.toLocaleString()} (Market Price)
          </div>
        </div>

        {/* Collateral Percentage */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Collateral: {collateralPercent}%
          </label>
          <input
            type="range"
            min="10"
            max="100"
            step="5"
            value={collateralPercent}
            onChange={(e) => setCollateralPercent(parseInt(e.target.value))}
            className="w-full h-2 bg-charcoal rounded-lg appearance-none cursor-pointer slider"
          />
          <div className="flex justify-between text-xs text-gray-medium mt-1">
            <span>10%</span>
            <span>50%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Order Summary */}
        <div className="bg-charcoal rounded-lg p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-medium">Order Value:</span>
            <span className="text-white">
              ${((parseFloat(amount) || 0) * currentPrice).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-medium">Required Collateral:</span>
            <span className="text-gold font-medium">
              ${calculateCollateral().toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-medium">Available Balance:</span>
            <span className="text-white">
              ${(spltWallet?.available_balance || 0).toLocaleString()} {baseCurrency}
            </span>
          </div>
        </div>

        {/* Place Order Button */}
        <motion.button
          onClick={handlePlaceOrder}
          disabled={!canPlaceOrder() || isPlacingOrder}
          className={`w-full py-3 rounded-lg font-semibold transition-all duration-200 ${
            orderType === 'buy'
              ? 'bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400'
              : 'bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400'
          } text-white disabled:opacity-50 disabled:cursor-not-allowed`}
          whileHover={canPlaceOrder() && !isPlacingOrder ? { scale: 1.02 } : {}}
          whileTap={canPlaceOrder() && !isPlacingOrder ? { scale: 0.98 } : {}}
        >
          {isPlacingOrder ? (
            <div className="flex items-center justify-center">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              Placing Order...
            </div>
          ) : (
            `${orderType.toUpperCase()} ${amount || '0'} ${instrument.split('/')[0]}`
          )}
        </motion.button>

        {!canPlaceOrder() && parseFloat(amount) > 0 && (
          <div className="text-red-400 text-sm text-center">
            Insufficient collateral. Need ${calculateCollateral().toLocaleString()} {baseCurrency}
          </div>
        )}
      </div>
    </div>
  );
}