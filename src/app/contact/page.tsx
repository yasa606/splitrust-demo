'use client';

import { motion } from 'framer-motion';

export default function ContactPage() {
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
              Contact <span className="text-gold">Splitrust</span>
            </h1>
            <p className="text-gray-medium">
              This is a demo platform. For questions about the demonstration, please use the feedback system.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-charcoal-light border border-gold/20 rounded-lg p-8 text-center"
          >
            <div className="text-6xl mb-6">🚀</div>
            
            <h2 className="text-2xl font-bold text-gold mb-4">Demo Platform Notice</h2>
            
            <p className="text-gray-light mb-6">
              Splitrust is a demonstration platform showcasing collateralized trading concepts. 
              This is not a real trading platform and no actual financial services are provided.
            </p>

            <div className="space-y-4 text-sm">
              <div className="bg-charcoal rounded-lg p-4">
                <h3 className="text-gold font-semibold mb-2">For Technical Feedback</h3>
                <p className="text-gray-medium">
                  Use the <strong>Feedback</strong> page to report bugs, suggest improvements, 
                  or share your experience with the demo.
                </p>
              </div>

              <div className="bg-charcoal rounded-lg p-4">
                <h3 className="text-gold font-semibold mb-2">Demo Credentials</h3>
                <div className="text-gray-medium space-y-1">
                  <div>Demo User: <code className="text-gold">demo@splitrust.local</code> / <code className="text-gold">DemoUser!2025</code></div>
                  <div>Admin User: <code className="text-gold">admin@splitrust.local</code> / <code className="text-gold">Admin!2025</code></div>
                </div>
              </div>

              <div className="bg-charcoal rounded-lg p-4">
                <h3 className="text-gold font-semibold mb-2">Source Code</h3>
                <p className="text-gray-medium">
                  This demo is built with Next.js, TypeScript, and runs entirely in your browser 
                  using SQLite via sql.js for local persistence.
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
              <motion.button
                className="px-6 py-3 bg-gradient-to-r from-gold to-gold-light text-charcoal rounded-lg font-semibold hover:from-gold-light hover:to-gold transition-all duration-200"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => window.location.href = '/feedback'}
              >
                Submit Feedback
              </motion.button>
              
              <motion.button
                className="px-6 py-3 bg-transparent border-2 border-gold text-gold rounded-lg font-semibold hover:bg-gold hover:text-charcoal transition-all duration-200"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => window.location.href = '/how-it-works'}
              >
                Learn More
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}