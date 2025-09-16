'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { auth } from '@/lib/auth';
import { User, Trade, Wallet, Log, Feedback, db } from '@/lib/database';
import { TradingEngine } from '@/lib/trading-engine';
import { useRouter } from 'next/navigation';
import AdminOverview from '@/components/admin/AdminOverview';
import UserManagement from '@/components/admin/UserManagement';
import TradeManagement from '@/components/admin/TradeManagement';
import FeedbackManagement from '@/components/admin/FeedbackManagement';
import SystemLogs from '@/components/admin/SystemLogs';

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState<User[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  
  const router = useRouter();

  useEffect(() => {
    // Subscribe to auth changes
    const unsubscribe = auth.subscribe((currentUser) => {
      setUser(currentUser);
      setIsLoading(false);
      
      // Redirect if not admin
      if (!currentUser || currentUser.role !== 'admin') {
        router.push('/');
      } else {
        loadAdminData();
      }
    });

    // Set initial user
    const currentUser = auth.getCurrentUser();
    setUser(currentUser);
    setIsLoading(false);
    
    if (!currentUser || currentUser.role !== 'admin') {
      router.push('/');
    } else {
      loadAdminData();
    }

    return unsubscribe;
  }, [router]);

  const loadAdminData = async () => {
    try {
      const [allUsers, allTrades, allFeedback, systemLogs] = await Promise.all([
        db.getUsers(),
        db.getTrades(),
        db.getFeedback(),
        db.getLogs(50),
      ]);

      setUsers(allUsers);
      setTrades(allTrades);
      setFeedback(allFeedback);
      setLogs(systemLogs);

      // Load all wallets for all users
      const allWallets: Wallet[] = [];
      for (const user of allUsers) {
        const userWallets = await db.getUserWallets(user.id);
        allWallets.push(...userWallets);
      }
      setWallets(allWallets);

    } catch (error) {
      console.error('Failed to load admin data:', error);
    }
  };

  const refreshData = () => {
    loadAdminData();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-charcoal">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gold text-lg">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-charcoal">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gold mb-4">Access Denied</h1>
          <p className="text-white mb-6">Admin access required.</p>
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

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'trades', label: 'Trades', icon: '💱' },
    { id: 'feedback', label: 'Feedback', icon: '💬' },
    { id: 'logs', label: 'System Logs', icon: '📋' },
  ];

  return (
    <div className="min-h-screen bg-charcoal pb-20">
      <div className="pt-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">
              Admin Dashboard
            </h1>
            <p className="text-gray-medium">
              System administration and monitoring • Logged in as {user.name}
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="mb-8">
            <div className="border-b border-gold/20">
              <nav className="-mb-px flex space-x-8">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors duration-200 ${
                      activeTab === tab.id
                        ? 'border-gold text-gold'
                        : 'border-transparent text-gray-medium hover:text-white hover:border-gray-medium'
                    }`}
                  >
                    <span className="mr-2">{tab.icon}</span>
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Tab Content */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'overview' && (
              <AdminOverview 
                users={users}
                trades={trades}
                wallets={wallets}
                feedback={feedback}
                onRefresh={refreshData}
              />
            )}
            
            {activeTab === 'users' && (
              <UserManagement 
                users={users}
                wallets={wallets}
                onRefresh={refreshData}
              />
            )}
            
            {activeTab === 'trades' && (
              <TradeManagement 
                trades={trades}
                users={users}
                onRefresh={refreshData}
              />
            )}
            
            {activeTab === 'feedback' && (
              <FeedbackManagement 
                feedback={feedback}
                onRefresh={refreshData}
              />
            )}
            
            {activeTab === 'logs' && (
              <SystemLogs 
                logs={logs}
                onRefresh={refreshData}
              />
            )}
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}