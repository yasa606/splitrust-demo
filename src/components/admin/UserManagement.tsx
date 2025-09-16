'use client';

import { motion } from 'framer-motion';
import { User, Wallet } from '@/lib/database';

interface UserManagementProps {
  users: User[];
  wallets: Wallet[];
  onRefresh: () => void;
}

export default function UserManagement({ users, wallets, onRefresh }: UserManagementProps) {
  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
      >
        <h3 className="text-lg font-semibold text-gold mb-4">User Management</h3>
        
        <div className="space-y-4">
          {users.map((user, index) => {
            const userWallets = wallets.filter(w => w.user_id === user.id);
            const totalBalance = userWallets.reduce((sum, w) => sum + w.total_balance, 0);
            
            return (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-charcoal border border-gold/10 rounded-lg p-4"
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="text-white font-medium">{user.name}</h4>
                    <p className="text-gray-medium text-sm">{user.email}</p>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      user.role === 'admin' ? 'bg-gold/20 text-gold' : 'bg-blue-900/30 text-blue-300'
                    }`}>
                      {user.role.toUpperCase()}
                    </span>
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-medium">Total Balance:</span>
                    <div className="text-white font-medium">${totalBalance.toLocaleString()}</div>
                  </div>
                  <div>
                    <span className="text-gray-medium">Wallets:</span>
                    <div className="text-white font-medium">{userWallets.length}</div>
                  </div>
                  <div>
                    <span className="text-gray-medium">Joined:</span>
                    <div className="text-white font-medium">{new Date(user.created_at).toLocaleDateString()}</div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}