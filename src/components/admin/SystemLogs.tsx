'use client';

import { motion } from 'framer-motion';
import { Log } from '@/lib/database';

interface SystemLogsProps {
  logs: Log[];
  onRefresh: () => void;
}

export default function SystemLogs({ logs, onRefresh }: SystemLogsProps) {
  const getLogIcon = (level: Log['level']) => {
    switch (level) {
      case 'info': return 'ℹ️';
      case 'warn': return '⚠️';
      case 'error': return '❌';
      default: return '📝';
    }
  };

  const getLogColor = (level: Log['level']) => {
    switch (level) {
      case 'info': return 'text-blue-400 bg-blue-900/30';
      case 'warn': return 'text-yellow-400 bg-yellow-900/30';
      case 'error': return 'text-red-400 bg-red-900/30';
      default: return 'text-gray-400 bg-gray-900/30';
    }
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gold">System Logs</h3>
          <motion.button
            onClick={onRefresh}
            className="px-4 py-2 bg-gold hover:bg-gold-light text-charcoal rounded-md text-sm font-medium transition-colors"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Refresh
          </motion.button>
        </div>
        
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {logs.map((log, index) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.02 }}
              className="bg-charcoal border border-gold/10 rounded p-3"
            >
              <div className="flex items-start space-x-3">
                <span className="text-lg">{getLogIcon(log.level)}</span>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getLogColor(log.level)}`}>
                      {log.level.toUpperCase()}
                    </span>
                    <span className="text-gray-medium text-xs">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                  
                  <p className="text-white text-sm mb-2">{log.message}</p>
                  
                  {log.meta && (
                    <details className="text-xs">
                      <summary className="text-gray-medium cursor-pointer hover:text-white">
                        Show Details
                      </summary>
                      <pre className="mt-2 p-2 bg-charcoal-lighter rounded text-gray-light overflow-x-auto">
                        {JSON.stringify(JSON.parse(log.meta), null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
          
          {logs.length === 0 && (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">📋</div>
              <p className="text-gray-medium">No logs found</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}