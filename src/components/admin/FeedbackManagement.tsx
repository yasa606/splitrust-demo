'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Feedback } from '@/lib/database';
import Papa from 'papaparse';

interface FeedbackManagementProps {
  feedback: Feedback[];
  onRefresh: () => void;
}

export default function FeedbackManagement({ feedback, onRefresh }: FeedbackManagementProps) {
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');

  const handleExportCSV = () => {
    try {
      const csvData = feedback.map(fb => ({
        id: fb.id,
        user_name: (fb as any).user_name || 'Anonymous',
        rating: fb.rating,
        comment: fb.comment || '',
        tags: fb.tags || '',
        created_at: new Date(fb.created_at).toLocaleString(),
      }));

      const csv = Papa.unparse(csvData);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `splitrust-feedback-${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export feedback');
    }
  };

  const handleExportTXT = () => {
    try {
      const txtContent = feedback.map(fb => {
        return `
========================================
Feedback ID: ${fb.id}
User: ${(fb as any).user_name || 'Anonymous'}
Rating: ${'⭐'.repeat(fb.rating)} (${fb.rating}/5)
Tags: ${fb.tags || 'None'}
Date: ${new Date(fb.created_at).toLocaleString()}
Comment: ${fb.comment || 'No comment provided'}
========================================
`;
      }).join('\n');

      const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8;' });
      const link = document.createElement('a');
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `splitrust-feedback-${new Date().toISOString().split('T')[0]}.txt`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export feedback');
    }
  };

  const filteredFeedback = feedback.filter(fb => {
    if (filter === 'all') return true;
    if (filter === 'high') return fb.rating >= 4;
    if (filter === 'low') return fb.rating <= 2;
    return true;
  });

  const sortedFeedback = [...filteredFeedback].sort((a, b) => {
    if (sortBy === 'date') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (sortBy === 'rating') return b.rating - a.rating;
    return 0;
  });

  const stats = {
    total: feedback.length,
    average: feedback.length > 0 ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length : 0,
    distribution: {
      5: feedback.filter(f => f.rating === 5).length,
      4: feedback.filter(f => f.rating === 4).length,
      3: feedback.filter(f => f.rating === 3).length,
      2: feedback.filter(f => f.rating === 2).length,
      1: feedback.filter(f => f.rating === 1).length,
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Export Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gold">Feedback Management</h3>
          <div className="flex space-x-3">
            <motion.button
              onClick={handleExportCSV}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium transition-colors"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Export CSV
            </motion.button>
            <motion.button
              onClick={handleExportTXT}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium transition-colors"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Export TXT
            </motion.button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex space-x-4">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-3 py-2 bg-charcoal border border-gold/20 rounded text-white text-sm"
          >
            <option value="all">All Ratings</option>
            <option value="high">High Ratings (4-5)</option>
            <option value="low">Low Ratings (1-2)</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 bg-charcoal border border-gold/20 rounded text-white text-sm"
          >
            <option value="date">Sort by Date</option>
            <option value="rating">Sort by Rating</option>
          </select>
        </div>
      </motion.div>

      {/* Statistics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
      >
        <h4 className="text-lg font-semibold text-white mb-4">Feedback Statistics</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Summary */}
          <div>
            <div className="text-center mb-4">
              <div className="text-3xl font-bold text-gold">{stats.average.toFixed(1)}</div>
              <div className="text-gray-medium">Average Rating</div>
              <div className="text-sm text-gray-medium">{stats.total} total responses</div>
            </div>
          </div>

          {/* Rating Distribution */}
          <div>
            <h5 className="text-md font-medium text-white mb-3">Rating Distribution</h5>
            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map(rating => (
                <div key={rating} className="flex items-center space-x-3">
                  <span className="text-sm text-gray-medium w-8">{rating}⭐</span>
                  <div className="flex-1 bg-charcoal rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full bg-gold transition-all duration-300"
                      style={{
                        width: stats.total > 0 ? `${(stats.distribution[rating as keyof typeof stats.distribution] / stats.total) * 100}%` : '0%'
                      }}
                    />
                  </div>
                  <span className="text-sm text-gray-medium w-8 text-right">
                    {stats.distribution[rating as keyof typeof stats.distribution]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Feedback List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-charcoal-light border border-gold/20 rounded-lg p-6"
      >
        <h4 className="text-lg font-semibold text-white mb-4">
          Feedback Entries ({sortedFeedback.length})
        </h4>
        
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {sortedFeedback.map((fb, index) => (
            <motion.div
              key={fb.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-charcoal border border-gold/10 rounded-lg p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <span className="text-gold font-medium">
                    {'⭐'.repeat(fb.rating)}
                  </span>
                  <span className="text-white text-sm font-medium">
                    {(fb as any).user_name || 'Anonymous'}
                  </span>
                  {fb.tags && (
                    <span className="text-xs bg-blue-900/30 text-blue-300 px-2 py-1 rounded">
                      {fb.tags}
                    </span>
                  )}
                </div>
                <span className="text-gray-medium text-xs">
                  {new Date(fb.created_at).toLocaleString()}
                </span>
              </div>
              
              {fb.comment && (
                <div className="text-gray-light text-sm bg-charcoal-lighter p-3 rounded">
                  "{fb.comment}"
                </div>
              )}
            </motion.div>
          ))}
          
          {sortedFeedback.length === 0 && (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">💬</div>
              <p className="text-gray-medium">No feedback found matching the current filter</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}