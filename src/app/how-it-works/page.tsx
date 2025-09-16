'use client';

import { motion } from 'framer-motion';

export default function HowItWorksPage() {
  const steps = [
    {
      icon: '💰',
      title: 'Deposit Demo Funds',
      description: 'Start by adding simulated funds to your demo wallet. These are not real funds - everything is for demonstration purposes.',
      details: [
        'Click "Fake Deposit" to add demo funds',
        'Choose from multiple currencies (SPLT, BTC-TEST, ETH-TEST)',
        'Funds appear instantly in your available balance'
      ]
    },
    {
      icon: '🔒',
      title: 'Lock Collateral',
      description: 'When placing a trade, you must lock collateral as security. This protects against potential losses.',
      details: [
        'Collateral is calculated as a percentage of trade value',
        'Default is 20% but can be adjusted (10-100%)',
        'Locked funds move from "Available" to "Locked" balance',
        'Higher collateral = lower liquidation risk'
      ]
    },
    {
      icon: '📊',
      title: 'Place Your Trade',
      description: 'Choose your market, set the amount, and place buy or sell orders with transparent pricing.',
      details: [
        'Select from BTC-TEST, ETH-TEST, or SPLT pairs',
        'All orders are market orders at current price',
        'System checks available collateral before accepting',
        'Orders are immediately submitted to matching engine'
      ]
    },
    {
      icon: '⚡',
      title: 'Automatic Matching',
      description: 'Our simulated matching engine pairs trades and executes them automatically.',
      details: [
        'Matching occurs within 10-15 seconds',
        'Orders matched with virtual counterparties',
        'Real-time price feeds simulate market movement',
        'Matched trades await settlement based on price changes'
      ]
    },
    {
      icon: '🎯',
      title: 'Settlement & P/L',
      description: 'Trades are settled automatically based on price movements, with P/L calculated from your locked collateral.',
      details: [
        'Settlement occurs 5-15 seconds after matching',
        'Profit/Loss calculated from price difference',
        'Winning trades return collateral + profit',
        'Losing trades deduct losses from collateral',
        'Platform fee: 0.5% of collateral amount'
      ]
    },
    {
      icon: '⚠️',
      title: 'Liquidation Protection',
      description: 'If losses exceed 90% of your collateral, positions are automatically liquidated to prevent further loss.',
      details: [
        'Liquidation threshold: 90% of locked collateral',
        'Automatic position closure when threshold reached',
        'Remaining collateral (10%) returned to wallet',
        'Clear notifications when liquidation occurs'
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-charcoal pb-20">
      <div className="pt-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="mb-12 text-center">
            <h1 className="text-4xl font-bold text-white mb-4">
              How <span className="text-gold">Splitrust</span> Works
            </h1>
            <p className="text-xl text-gray-medium max-w-2xl mx-auto">
              Learn how our collateralized trading system works in this risk-free demo environment.
            </p>
          </div>

          {/* Warning Banner */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-12 bg-gold/10 border border-gold/30 rounded-lg p-6"
          >
            <h2 className="text-gold font-semibold text-lg mb-2">🚨 Demo Only - Important Notice</h2>
            <ul className="text-gold text-sm space-y-1">
              <li>• This is a demonstration platform with simulated funds and markets</li>
              <li>• No real money, cryptocurrencies, or financial instruments are involved</li>
              <li>• All data is stored locally in your browser using SQLite</li>
              <li>• The platform operates entirely client-side with no external servers</li>
            </ul>
          </motion.div>

          {/* Steps */}
          <div className="space-y-8">
            {steps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * index }}
                className="bg-charcoal-light border border-gold/20 rounded-lg p-8"
              >
                <div className="flex items-start space-x-6">
                  <div className="flex-shrink-0">
                    <div className="w-16 h-16 bg-gradient-to-br from-gold to-gold-light rounded-lg flex items-center justify-center">
                      <span className="text-3xl">{step.icon}</span>
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-4 mb-3">
                      <span className="bg-gold text-charcoal px-3 py-1 rounded-full text-sm font-bold">
                        Step {index + 1}
                      </span>
                      <h3 className="text-xl font-semibold text-white">{step.title}</h3>
                    </div>
                    
                    <p className="text-gray-light mb-4 text-lg">{step.description}</p>
                    
                    <ul className="space-y-2">
                      {step.details.map((detail, detailIndex) => (
                        <li key={detailIndex} className="flex items-start space-x-2">
                          <span className="text-gold text-sm mt-1">→</span>
                          <span className="text-gray-medium text-sm">{detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Technical Details */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-12 bg-charcoal-light border border-gold/20 rounded-lg p-8"
          >
            <h2 className="text-2xl font-bold text-gold mb-6">Technical Architecture</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold text-white mb-3">Frontend Technology</h3>
                <ul className="text-gray-medium text-sm space-y-1">
                  <li>• Next.js 15 with TypeScript</li>
                  <li>• Tailwind CSS for styling</li>
                  <li>• Framer Motion animations</li>
                  <li>• Three.js for 3D visualization</li>
                  <li>• Recharts for trading charts</li>
                </ul>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-white mb-3">Data & Persistence</h3>
                <ul className="text-gray-medium text-sm space-y-1">
                  <li>• SQLite via sql.js (in-browser)</li>
                  <li>• LocalStorage for session persistence</li>
                  <li>• No external database or servers</li>
                  <li>• Export/import functionality</li>
                  <li>• Real-time price simulation</li>
                </ul>
              </div>
            </div>
          </motion.div>

          {/* Call to Action */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.0 }}
            className="mt-12 text-center"
          >
            <h2 className="text-2xl font-bold text-white mb-4">Ready to Try It?</h2>
            <p className="text-gray-medium mb-6">
              Experience collateralized trading in a safe, simulated environment.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <motion.button
                className="px-8 py-4 bg-gradient-to-r from-gold to-gold-light text-charcoal rounded-lg text-lg font-semibold hover:from-gold-light hover:to-gold transition-all duration-200 shadow-lg hover:shadow-gold/25"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => window.location.href = '/platform'}
              >
                Start Trading Demo
              </motion.button>
              
              <motion.button
                className="px-8 py-4 bg-transparent border-2 border-gold text-gold rounded-lg text-lg font-semibold hover:bg-gold hover:text-charcoal transition-all duration-200"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => window.location.href = '/feedback'}
              >
                Share Feedback
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}