'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { auth, DEMO_CREDENTIALS } from '@/lib/auth';
import { User } from '@/lib/database';

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '', name: '', role: 'trader' as 'trader' | 'investor' });
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Subscribe to auth changes
    const unsubscribe = auth.subscribe((currentUser) => {
      setUser(currentUser);
    });

    // Set initial user
    setUser(auth.getCurrentUser());

    return unsubscribe;
  }, []);

  const navItems = [
    { href: '/', label: 'Home', public: true },
    { href: '/platform', label: 'Demo Platform', public: false, traderOnly: true },
    { href: '/traders', label: 'Contracts', public: false, traderOnly: true },
    { href: '/investors', label: 'Find Traders', public: false, investorOnly: true },
    { href: '/how-it-works', label: 'How it Works', public: true },
    { href: '/admin', label: 'Admin', public: false, adminOnly: true },
    { href: '/feedback', label: 'Feedback', public: true },
    { href: '/contact', label: 'Contact', public: true },
  ];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');

    let result;
    
    if (isNewUser) {
      // Create new user
      if (!loginForm.name.trim()) {
        setLoginError('Name is required for new users');
        setIsLoggingIn(false);
        return;
      }
      
      result = await auth.createUser({
        name: loginForm.name,
        email: loginForm.email,
        password: loginForm.password,
        role: loginForm.role
      });
      
      if (result.success) {
        // Auto-login after creation
        const loginResult = await auth.login(loginForm.email, loginForm.password);
        if (loginResult.success) {
          result = loginResult;
        }
      }
    } else {
      // Regular login
      result = await auth.login(loginForm.email, loginForm.password);
    }
    
    if (result.success) {
      setShowLogin(false);
      setLoginForm({ email: '', password: '', name: '', role: 'trader' });
      setIsNewUser(false);
      
      // Redirect based on role
      if (result.user?.role === 'admin' && pathname === '/') {
        router.push('/admin');
      } else if ((result.user?.role === 'trader' || result.user?.role === 'investor') && pathname === '/') {
        router.push('/platform');
      }
    } else {
      setLoginError(result.error || 'Login failed');
    }
    
    setIsLoggingIn(false);
  };

  const handleLogout = async () => {
    await auth.logout();
    router.push('/');
  };

  const quickLogin = (type: 'admin' | 'demo' | 'investor' | 'trader') => {
    if (type === 'investor') {
      setLoginForm({ email: 'sarah@splitrust.local', password: 'Investor!2025', name: '', role: 'investor' });
    } else if (type === 'trader') {
      setLoginForm({ email: 'john@splitrust.local', password: 'Trader!2025', name: '', role: 'trader' });
    } else {
      const creds = DEMO_CREDENTIALS[type];
      setLoginForm({ ...creds, name: '', role: 'trader' });
    }
    setIsNewUser(false);
  };

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const shouldShowItem = (item: any) => {
    if (item.adminOnly && (!user || user.role !== 'admin')) return false;
    if (item.traderOnly && (!user || user.role !== 'trader')) return false;
    if (item.investorOnly && (!user || user.role !== 'investor')) return false;
    if (!item.public && !user) return false;
    return true;
  };

  return (
    <>
      <motion.nav 
        className="sticky top-0 z-50 bg-charcoal/95 backdrop-blur-md border-b border-gold/20"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Link href="/" className="flex items-center space-x-3">
                <div className="w-8 h-8 flex items-center justify-center">
                  <img 
                    src="/splitrust-logo.svg" 
                    alt="SplitRust Logo" 
                    className="w-8 h-8"
                  />
                </div>
                <span className="text-gold font-bold text-xl tracking-tight">
                  Splitrust
                </span>
              </Link>
            </motion.div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-8">
              {navItems.filter(shouldShowItem).map((item) => (
                <Link key={item.href} href={item.href}>
                  <motion.span
                    className={`relative px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                      isActive(item.href)
                        ? 'text-gold'
                        : 'text-white hover:text-gold'
                    }`}
                    whileHover={{ scale: 1.05 }}
                  >
                    {item.label}
                    {isActive(item.href) && (
                      <motion.div
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold"
                        layoutId="navbar-indicator"
                      />
                    )}
                  </motion.span>
                </Link>
              ))}
            </div>

            {/* User Actions */}
            <div className="flex items-center space-x-4">
              {user ? (
                <div className="flex items-center space-x-4">
                  <div className="text-sm">
                    <div className="text-white font-medium">{user.name}</div>
                    <div className="text-gray-medium text-xs">
                      {user.role === 'admin' 
                        ? 'Administrator' 
                        : user.role === 'trader'
                        ? 'Trader'
                        : user.role === 'investor'
                        ? 'Investor'
                        : 'User'}
                    </div>
                  </div>
                  <motion.button
                    onClick={handleLogout}
                    className="px-4 py-2 bg-charcoal-light hover:bg-charcoal-lighter text-white rounded-md text-sm font-medium transition-colors duration-200"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Logout
                  </motion.button>
                </div>
              ) : (
                <motion.button
                  onClick={() => setShowLogin(true)}
                  className="px-6 py-2 bg-gradient-to-r from-gold to-gold-light text-charcoal rounded-md text-sm font-medium hover:from-gold-light hover:to-gold transition-all duration-200 shadow-lg hover:shadow-gold/25"
                  whileHover={{ scale: 1.05, boxShadow: "0 8px 25px rgba(212, 175, 55, 0.3)" }}
                  whileTap={{ scale: 0.95 }}
                >
                  Login
                </motion.button>
              )}

              {/* Mobile menu button */}
              <div className="md:hidden">
                <motion.button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="inline-flex items-center justify-center p-2 rounded-md text-white hover:text-gold focus:outline-none"
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="sr-only">Open main menu</span>
                  <div className="w-6 h-6 relative">
                    <motion.span
                      className="absolute h-0.5 w-6 bg-current transform transition-all duration-300"
                      animate={isMenuOpen ? { rotate: 45, y: 0 } : { rotate: 0, y: -8 }}
                    />
                    <motion.span
                      className="absolute h-0.5 w-6 bg-current transform transition-all duration-300"
                      animate={isMenuOpen ? { opacity: 0 } : { opacity: 1 }}
                    />
                    <motion.span
                      className="absolute h-0.5 w-6 bg-current transform transition-all duration-300"
                      animate={isMenuOpen ? { rotate: -45, y: 0 } : { rotate: 0, y: 8 }}
                    />
                  </div>
                </motion.button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-charcoal-light border-t border-gold/20"
            >
              <div className="px-2 pt-2 pb-3 space-y-1">
                {navItems.filter(shouldShowItem).map((item) => (
                  <Link key={item.href} href={item.href}>
                    <motion.div
                      className={`block px-3 py-2 rounded-md text-base font-medium transition-colors duration-200 ${
                        isActive(item.href)
                          ? 'text-gold bg-charcoal-lighter'
                          : 'text-white hover:text-gold hover:bg-charcoal-lighter'
                      }`}
                      whileHover={{ x: 8 }}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {item.label}
                    </motion.div>
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* Login Modal */}
      <AnimatePresence>
        {showLogin && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={(e) => e.target === e.currentTarget && setShowLogin(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-charcoal-light border border-gold/20 rounded-lg p-6 w-full max-w-md"
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gold">{isNewUser ? 'Create Account' : 'Demo Login'}</h2>
                <motion.button
                  onClick={() => {
                    setShowLogin(false);
                    setIsNewUser(false);
                    setLoginForm({ email: '', password: '', name: '', role: 'trader' });
                  }}
                  className="text-gray-medium hover:text-white transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  ✕
                </motion.button>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                {isNewUser && (
                  <div>
                    <label className="block text-sm font-medium text-white mb-1">
                      Name
                    </label>
                    <input
                      type="text"
                      value={loginForm.name}
                      onChange={(e) => setLoginForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 bg-charcoal border border-gold/20 rounded-md text-white focus:ring-2 focus:ring-gold focus:border-transparent"
                      placeholder="Your full name"
                      required={isNewUser}
                    />
                  </div>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-white mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2 bg-charcoal border border-gold/20 rounded-md text-white focus:ring-2 focus:ring-gold focus:border-transparent"
                    placeholder="demo@splitrust.local"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-white mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                    className="w-full px-3 py-2 bg-charcoal border border-gold/20 rounded-md text-white focus:ring-2 focus:ring-gold focus:border-transparent"
                    placeholder="Enter password"
                    required
                  />
                </div>

                {isNewUser && (
                  <div>
                    <label className="block text-sm font-medium text-white mb-1">
                      Role
                    </label>
                    <select
                      value={loginForm.role}
                      onChange={(e) => setLoginForm(prev => ({ ...prev, role: e.target.value as 'investor' | 'trader' | 'admin' }))}
                      className="w-full px-3 py-2 bg-charcoal border border-gold/20 rounded-md text-white focus:ring-2 focus:ring-gold focus:border-transparent"
                      required={isNewUser}
                    >
                      <option value="trader">Trader - Execute trades and share profits</option>
                      <option value="investor">Investor - Provide capital and receive returns</option>
                    </select>
                    <p className="text-xs text-gray-medium mt-1">
                      {loginForm.role === 'trader' 
                        ? 'Execute trades with collateral. Share 35% of profits, 50% of losses.'
                        : 'Provide capital for trading. Receive 45% of profits, take 50% of losses.'}
                    </p>
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewUser(!isNewUser);
                      setLoginForm(prev => ({ ...prev, email: '', password: '', name: '', role: 'trader' }));
                      setLoginError('');
                    }}
                    className="text-gold hover:text-gold/80 text-sm transition-colors"
                  >
                    {isNewUser ? 'Already have an account? Sign In' : 'New user? Create Account'}
                  </button>
                </div>

                {loginError && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-red-400 text-sm"
                  >
                    {loginError}
                  </motion.div>
                )}

                <motion.button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full py-2 bg-gradient-to-r from-gold to-gold-light text-charcoal rounded-md font-medium hover:from-gold-light hover:to-gold transition-all duration-200 disabled:opacity-50"
                  whileHover={!isLoggingIn ? { scale: 1.02 } : {}}
                  whileTap={!isLoggingIn ? { scale: 0.98 } : {}}
                >
                  {isLoggingIn 
                    ? (isNewUser ? 'Creating Account...' : 'Logging in...') 
                    : (isNewUser ? 'Create Account' : 'Login')}
                </motion.button>
              </form>

              <div className="mt-4 pt-4 border-t border-gold/20">
                <p className="text-sm text-gray-medium mb-2">Quick Login:</p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => quickLogin('demo')}
                    className="w-full text-left px-3 py-2 bg-charcoal hover:bg-charcoal-lighter text-white text-sm rounded-md transition-colors"
                  >
                    <div className="font-medium">Demo Trader</div>
                    <div className="text-xs text-gray-medium">demo@splitrust.local / DemoUser!2025</div>
                    <div className="text-xs text-gold/70">Role: Trader</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => quickLogin('investor')}
                    className="w-full text-left px-3 py-2 bg-charcoal hover:bg-charcoal-lighter text-white text-sm rounded-md transition-colors"
                  >
                    <div className="font-medium">Sarah Investor</div>
                    <div className="text-xs text-gray-medium">sarah@splitrust.local / Investor!2025</div>
                    <div className="text-xs text-gold/70">Role: Investor</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => quickLogin('trader')}
                    className="w-full text-left px-3 py-2 bg-charcoal hover:bg-charcoal-lighter text-white text-sm rounded-md transition-colors"
                  >
                    <div className="font-medium">John Trader</div>
                    <div className="text-xs text-gray-medium">john@splitrust.local / Trader!2025</div>
                    <div className="text-xs text-gold/70">Role: Trader</div>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}