'use client';

import { motion } from 'framer-motion';

interface Instrument {
  symbol: string;
  name: string;
  basePrice: number;
  change: number;
}

interface MarketListProps {
  instruments: Instrument[];
  selectedInstrument: string;
  onInstrumentSelect: (symbol: string) => void;
}

export default function MarketList({ instruments, selectedInstrument, onInstrumentSelect }: MarketListProps) {
  return (
    <div className="bg-charcoal-light border border-gold/20 rounded-lg p-4 h-full">
      <h3 className="text-lg font-semibold text-gold mb-4">Markets</h3>
      
      <div className="space-y-2">
        {instruments.map((instrument, index) => (
          <motion.div
            key={instrument.symbol}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`p-3 rounded-lg cursor-pointer transition-all duration-200 ${
              selectedInstrument === instrument.symbol
                ? 'bg-gold/20 border border-gold/40'
                : 'bg-charcoal hover:bg-charcoal-lighter border border-transparent'
            }`}
            onClick={() => onInstrumentSelect(instrument.symbol)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-white text-sm">
                  {instrument.symbol}
                </div>
                <div className="text-xs text-gray-medium">
                  {instrument.name}
                </div>
              </div>
              <div className="text-right">
                <div className="text-white font-medium text-sm">
                  ${instrument.basePrice.toLocaleString()}
                </div>
                <div className={`text-xs ${
                  instrument.change > 0 ? 'text-green-400' : 'text-red-400'
                }`}>
                  {instrument.change > 0 ? '+' : ''}{instrument.change.toFixed(2)}%
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 p-3 bg-gold/10 border border-gold/30 rounded-lg">
        <div className="text-xs text-gold">
          <div className="font-medium mb-1">📈 Demo Markets</div>
          <div>All prices are simulated for demonstration purposes.</div>
        </div>
      </div>
    </div>
  );
}