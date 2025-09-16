'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { auth } from '@/lib/auth';
import { User } from '@/lib/database';
import TradingWorkspace from '@/components/TradingWorkspace';
import { useRouter } from 'next/navigation';

export default function PlatformPage() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Subscribe to auth changes
    const unsubscribe = auth.subscribe((currentUser) => {
      setUser(currentUser);
      setIsLoading(false);
      
      // Redirect to home if not authenticated
      if (!currentUser) {
        router.push('/');
      }
    });

    // Set initial user
    const currentUser = auth.getCurrentUser();
    setUser(currentUser);
    setIsLoading(false);
    
    if (!currentUser) {
      router.push('/');
    }

    return unsubscribe;
  }, [router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-charcoal">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gold text-lg">Loading platform...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-charcoal">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gold mb-4">Access Denied</h1>
          <p className="text-white mb-6">Please log in to access the trading platform.</p>
          <motion.button
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-gradient-to-r from-gold to-gold-light text-charcoal rounded-lg font-semibold hover:from-gold-light hover:to-gold transition-all duration-200"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Go Home
          </motion.button>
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
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-white mb-2">
              Welcome back, <span className="text-gold">{user.name}</span>
            </h1>
            <p className="text-gray-medium">
              Demo Wallet (Non-Custodial) • All funds are simulated
            </p>
          </div>
          
          <TradingWorkspace user={user} />
        </motion.div>
      </div>
    </div>
  );
}