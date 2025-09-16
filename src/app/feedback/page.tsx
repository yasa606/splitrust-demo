'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { auth } from '@/lib/auth';
import { User, db } from '@/lib/database';

export default function FeedbackPage() {
  const [user, setUser] = useState<User | null>(null);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [email, setEmail] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const tagOptions = [
    'UI/UX', 'Trading', 'Performance', 'Documentation', 
    'Collateral', 'Charts', 'Mobile', 'Features'
  ];

  useEffect(() => {
    const unsubscribe = auth.subscribe((currentUser) => {
      setUser(currentUser);
      // Pre-fill email if user is logged in
      if (currentUser) {
        setEmail(currentUser.email);
      }
    });

    const currentUser = auth.getCurrentUser();
    setUser(currentUser);
    if (currentUser) {
      setEmail(currentUser.email);
    }
    return unsubscribe;
  }, []);

  const handleTagToggle = (tag: string) => {
    setTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (rating === 0) {
      alert('Please select a rating');
      return;
    }

    if (!user && !email.trim()) {
      alert('Please provide your email address');
      return;
    }

    if (!user && email.trim() && !email.includes('@')) {
      alert('Please provide a valid email address');
      return;
    }

    setIsSubmitting(true);

    try {
      await db.addFeedback({
        user_id: user?.id,
        email: email.trim() || user?.email,
        rating,
        comment,
        tags: tags.join(',')
      });

      setSubmitted(true);
      
      // Reset form after delay
      setTimeout(() => {
        setRating(0);
        setComment('');
        if (!user) setEmail('');
        setTags([]);
        setSubmitted(false);
      }, 3000);

    } catch (error) {
      console.error('Failed to submit feedback:', error);
      alert('Failed to submit feedback. Please try again.');
    }

    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-charcoal pb-20">
      <div className="pt-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-white mb-4">
              Share Your <span className="text-gold">Feedback</span>
            </h1>
            <p className="text-gray-medium">
              Help us improve the Splitrust demo experience. Your feedback is valuable!
            </p>
          </div>

          {submitted ? (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-green-900/20 border border-green-500/30 rounded-lg p-8 text-center"
            >
              <div className="text-6xl mb-4">✅</div>
              <h2 className="text-2xl font-bold text-green-400 mb-2">Thank You!</h2>
              <p className="text-green-300">
                Your feedback has been submitted successfully.
              </p>
            </motion.div>
          ) : (
            <motion.form
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              onSubmit={handleSubmit}
              className="bg-charcoal-light border border-gold/20 rounded-lg p-8 space-y-6"
            >
              {/* Rating */}
              <div>
                <label className="block text-lg font-medium text-white mb-4">
                  How would you rate your experience?
                </label>
                <div className="flex justify-center space-x-2 mb-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <motion.button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      className={`text-4xl transition-all duration-200 ${
                        star <= (hoveredRating || rating)
                          ? 'text-gold scale-110'
                          : 'text-gray-600 hover:text-gold/50'
                      }`}
                      whileHover={{ scale: 1.2 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      ⭐
                    </motion.button>
                  ))}
                </div>
                <div className="text-center text-sm text-gray-medium">
                  {rating === 0 && 'Click a star to rate'}
                  {rating === 1 && 'Poor - Major issues'}
                  {rating === 2 && 'Fair - Some problems'}
                  {rating === 3 && 'Good - Generally satisfied'}
                  {rating === 4 && 'Very Good - Impressed'}
                  {rating === 5 && 'Excellent - Exceeded expectations'}
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="block text-lg font-medium text-white mb-3">
                  What aspects are you commenting on? (Optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {tagOptions.map((tag) => (
                    <motion.button
                      key={tag}
                      type="button"
                      onClick={() => handleTagToggle(tag)}
                      className={`px-3 py-1 rounded-full text-sm font-medium transition-colors duration-200 ${
                        tags.includes(tag)
                          ? 'bg-gold text-charcoal'
                          : 'bg-charcoal border border-gold/20 text-white hover:bg-gold/10'
                      }`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {tag}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-lg font-medium text-white mb-3">
                  Email {!user && <span className="text-gold">(Required for contact)</span>}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-charcoal border border-gold/20 rounded-lg text-white placeholder-gray-medium focus:ring-2 focus:ring-gold focus:border-transparent"
                  placeholder="your.email@example.com"
                  required={!user}
                  disabled={!!user}
                />
                {user && (
                  <p className="text-xs text-gray-medium mt-1">
                    Email pre-filled from your account. We'll use this to follow up if needed.
                  </p>
                )}
              </div>

              {/* Comment */}
              <div>
                <label className="block text-lg font-medium text-white mb-3">
                  Tell us more (Optional)
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full px-4 py-3 bg-charcoal border border-gold/20 rounded-lg text-white placeholder-gray-medium focus:ring-2 focus:ring-gold focus:border-transparent resize-none"
                  placeholder="Share your thoughts, suggestions, or any issues you encountered..."
                  rows={4}
                />
              </div>

              {/* User Info */}
              {user ? (
                <div className="text-sm text-gray-medium">
                  Submitting as: <span className="text-gold">{user.name}</span> ({user.email})
                </div>
              ) : (
                <div className="text-sm text-gray-medium">
                  Submitting anonymously (not logged in)
                </div>
              )}

              {/* Submit Button */}
              <motion.button
                type="submit"
                disabled={rating === 0 || isSubmitting || (!user && !email.trim())}
                className="w-full py-3 bg-gradient-to-r from-gold to-gold-light text-charcoal rounded-lg text-lg font-semibold hover:from-gold-light hover:to-gold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                whileHover={rating > 0 && !isSubmitting && (user || email.trim()) ? { scale: 1.02 } : {}}
                whileTap={rating > 0 && !isSubmitting && (user || email.trim()) ? { scale: 0.98 } : {}}
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-charcoal border-t-transparent rounded-full animate-spin mr-2"></div>
                    Submitting...
                  </div>
                ) : (
                  'Submit Feedback'
                )}
              </motion.button>
            </motion.form>
          )}

          {/* Info Box */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-8 bg-gold/10 border border-gold/30 rounded-lg p-6"
          >
            <h3 className="text-gold font-semibold mb-2">📝 About This Feedback</h3>
            <ul className="text-sm text-gold space-y-1">
              <li>• Your feedback helps improve the demo experience</li>
              <li>• All submissions are stored locally in your browser</li>
              <li>• Admins can export feedback for analysis</li>
              <li>• No personal data is sent to external servers</li>
            </ul>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}