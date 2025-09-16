import initSqlJs from 'sql.js';
import { v4 as uuidv4 } from 'uuid';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'trader' | 'investor';
  created_at: string;
}

export interface Wallet {
  id: string;
  user_id: string;
  currency: string;
  available_balance: number;
  locked_balance: number;
  total_balance: number;
}

export interface Trade {
  id: string;
  maker_user_id: string;
  taker_user_id?: string;
  instrument: string;
  side: 'buy' | 'sell';
  amount: number;
  price_open: number;
  price_close?: number;
  collateral_amount: number;
  fee_amount: number;
  status: 'open' | 'matched' | 'settled' | 'cancelled';
  created_at: string;
  settled_at?: string;
}

export interface Transaction {
  id: string;
  wallet_id: string;
  type: 'deposit_demo' | 'withdraw_demo' | 'fee' | 'payout' | 'lock' | 'unlock';
  amount: number;
  reference: string;
  created_at: string;
}

export interface Feedback {
  id: string;
  user_id?: string;
  email?: string;
  rating: number;
  comment: string;
  tags: string;
  created_at: string;
}

export interface Log {
  id: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  meta: string;
  created_at: string;
}

export interface ProfitLossDistribution {
  investor_share: number;
  trader_share: number;
  platform_share: number;
  total_amount: number;
  trade_id: string;
  is_profit: boolean;
}

export interface Partnership {
  id: string;
  investor_id: string;
  trader_id: string;
  investment_amount: number;
  profit_share_investor: number; // 45%
  profit_share_trader: number;   // 35%
  profit_share_platform: number; // 20%
  status: 'pending' | 'active' | 'completed' | 'cancelled';
  contract_terms: string;
  created_at: string;
  accepted_at?: string;
  completed_at?: string;
}

export interface InvestmentTrade {
  id: string;
  partnership_id: string;
  trade_id: string;
  investment_used: number;
  profit_loss: number;
  investor_payout: number;
  trader_payout: number;
  platform_payout: number;
  created_at: string;
}

export interface TraderProfile {
  user_id: string;
  total_trades: number;
  successful_trades: number;
  total_profit: number;
  total_loss: number;
  success_rate: number;
  active_partnerships: number;
  rating: number;
  specialties: string; // JSON array of trading specialties
  bio: string;
}

export interface PlatformStats {
  total_deposits: number;
  total_withdrawals: number;
  platform_profit: number;
  trader_balances: number;
  investor_balances: number;
}

class DatabaseManager {
  private sql: any = null;
  private db: any = null;
  private isInitialized = false;

  async initialize() {
    if (this.isInitialized) return;

    // Initialize SQL.js
    this.sql = await initSqlJs({
      locateFile: (file: string) => `https://sql.js.org/dist/${file}`
    });

    // Try to load existing database from localStorage
    const existingDb = localStorage.getItem('splitrust_db');
    if (existingDb) {
      try {
        const uint8Array = new Uint8Array(JSON.parse(existingDb));
        this.db = new this.sql.Database(uint8Array);
        
        // Check if all required tables exist
        const hasNewTables = this.checkTableExists('partnerships') && 
                           this.checkTableExists('trader_profiles') && 
                           this.checkTableExists('investment_trades');
        
        if (!hasNewTables) {
          console.log('Database schema outdated, recreating with new tables...');
          this.db.close();
          this.db = new this.sql.Database();
          await this.createTables();
          await this.seedData();
        }
      } catch (error) {
        console.error('Error loading existing database, creating new one:', error);
        this.db = new this.sql.Database();
        await this.createTables();
        await this.seedData();
      }
    } else {
      this.db = new this.sql.Database();
      await this.createTables();
      await this.seedData();
    }

    this.isInitialized = true;
    this.addLog('info', 'Database initialized', JSON.stringify({ hasExistingData: !!existingDb }));
  }

  private checkTableExists(tableName: string): boolean {
    try {
      const stmt = this.db.prepare('SELECT name FROM sqlite_master WHERE type="table" AND name=?');
      stmt.bind([tableName]);
      const result = stmt.step();
      stmt.free();
      return result;
    } catch (error) {
      return false;
    }
  }

  private async createTables() {
    const createTableQueries = [
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT,
        role TEXT CHECK(role IN ('admin', 'trader', 'investor')) DEFAULT 'trader',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS wallets (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        currency TEXT NOT NULL,
        available_balance REAL DEFAULT 0,
        locked_balance REAL DEFAULT 0,
        total_balance REAL GENERATED ALWAYS AS (available_balance + locked_balance) STORED,
        FOREIGN KEY (user_id) REFERENCES users (id),
        UNIQUE(user_id, currency)
      )`,
      
      `CREATE TABLE IF NOT EXISTS trades (
        id TEXT PRIMARY KEY,
        maker_user_id TEXT NOT NULL,
        taker_user_id TEXT,
        instrument TEXT NOT NULL,
        side TEXT CHECK(side IN ('buy', 'sell')) NOT NULL,
        amount REAL NOT NULL,
        price_open REAL NOT NULL,
        price_close REAL,
        collateral_amount REAL NOT NULL,
        fee_amount REAL DEFAULT 0,
        status TEXT CHECK(status IN ('open', 'matched', 'settled', 'cancelled')) DEFAULT 'open',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        settled_at TEXT,
        FOREIGN KEY (maker_user_id) REFERENCES users (id),
        FOREIGN KEY (taker_user_id) REFERENCES users (id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        wallet_id TEXT NOT NULL,
        type TEXT CHECK(type IN ('deposit_demo', 'withdraw_demo', 'fee', 'payout', 'lock', 'unlock')) NOT NULL,
        amount REAL NOT NULL,
        reference TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (wallet_id) REFERENCES wallets (id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS feedback (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        email TEXT,
        rating INTEGER CHECK(rating >= 1 AND rating <= 5) NOT NULL,
        comment TEXT,
        tags TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS logs (
        id TEXT PRIMARY KEY,
        level TEXT CHECK(level IN ('info', 'warn', 'error')) NOT NULL,
        message TEXT NOT NULL,
        meta TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS profit_loss_distributions (
        id TEXT PRIMARY KEY,
        trade_id TEXT NOT NULL,
        investor_share REAL NOT NULL,
        trader_share REAL NOT NULL,
        platform_share REAL NOT NULL,
        total_amount REAL NOT NULL,
        is_profit BOOLEAN NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (trade_id) REFERENCES trades (id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS partnerships (
        id TEXT PRIMARY KEY,
        investor_id TEXT NOT NULL,
        trader_id TEXT NOT NULL,
        investment_amount REAL NOT NULL,
        profit_share_investor REAL DEFAULT 45,
        profit_share_trader REAL DEFAULT 35,
        profit_share_platform REAL DEFAULT 20,
        status TEXT CHECK(status IN ('pending', 'active', 'completed', 'cancelled')) DEFAULT 'pending',
        contract_terms TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        accepted_at TEXT,
        completed_at TEXT,
        FOREIGN KEY (investor_id) REFERENCES users (id),
        FOREIGN KEY (trader_id) REFERENCES users (id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS investment_trades (
        id TEXT PRIMARY KEY,
        partnership_id TEXT NOT NULL,
        trade_id TEXT NOT NULL,
        investment_used REAL NOT NULL,
        profit_loss REAL NOT NULL,
        investor_payout REAL NOT NULL,
        trader_payout REAL NOT NULL,
        platform_payout REAL NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (partnership_id) REFERENCES partnerships (id),
        FOREIGN KEY (trade_id) REFERENCES trades (id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS trader_profiles (
        user_id TEXT PRIMARY KEY,
        total_trades INTEGER DEFAULT 0,
        successful_trades INTEGER DEFAULT 0,
        total_profit REAL DEFAULT 0,
        total_loss REAL DEFAULT 0,
        success_rate REAL DEFAULT 0,
        active_partnerships INTEGER DEFAULT 0,
        rating REAL DEFAULT 5.0,
        specialties TEXT DEFAULT '[]',
        bio TEXT DEFAULT '',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`
    ];

    for (const query of createTableQueries) {
      this.db.exec(query);
    }
  }

  private async seedData() {
    // Create demo users
    const users = [
      { id: uuidv4(), name: 'Demo Trader', email: 'demo@splitrust.local', role: 'trader' },
      { id: uuidv4(), name: 'Admin User', email: 'admin@splitrust.local', role: 'admin' },
      { id: uuidv4(), name: 'John Trader', email: 'john@splitrust.local', role: 'trader' },
      { id: uuidv4(), name: 'Sarah Investor', email: 'sarah@splitrust.local', role: 'investor' },
    ];

    for (const user of users) {
      const stmt = this.db.prepare('INSERT INTO users (id, name, email, role) VALUES (?, ?, ?, ?)');
      stmt.run([user.id, user.name, user.email, user.role]);
      stmt.free();

      // Create wallets for each user
      const currencies = ['SPLT', 'BTC-TEST', 'ETH-TEST'];
      for (const currency of currencies) {
        const walletId = uuidv4();
        let initialBalance = 0;
        
        // Different initial balances based on role
        if (user.role === 'admin') {
          initialBalance = 100000;
        } else if (user.role === 'trader') {
          initialBalance = 15000 + Math.random() * 5000;
        } else if (user.role === 'investor') {
          initialBalance = 25000 + Math.random() * 10000;
        }
        
        const walletStmt = this.db.prepare('INSERT INTO wallets (id, user_id, currency, available_balance) VALUES (?, ?, ?, ?)');
        walletStmt.run([walletId, user.id, currency, initialBalance]);
        walletStmt.free();
      }
    }

    // Create some demo trades
    const demoTrades = [
      {
        id: uuidv4(),
        maker_user_id: users[0].id,
        instrument: 'BTC-TEST/SPLT',
        side: 'buy',
        amount: 0.5,
        price_open: 45000,
        collateral_amount: 4500,
        status: 'open'
      },
      {
        id: uuidv4(),
        maker_user_id: users[2].id,
        taker_user_id: users[3].id,
        instrument: 'ETH-TEST/SPLT',
        side: 'sell',
        amount: 2.0,
        price_open: 2800,
        price_close: 2850,
        collateral_amount: 1120,
        fee_amount: 14,
        status: 'settled',
        settled_at: new Date(Date.now() - 86400000).toISOString() // 1 day ago
      }
    ];

    for (const trade of demoTrades) {
      const values = [
        trade.id, trade.maker_user_id, trade.taker_user_id || null,
        trade.instrument, trade.side, trade.amount, trade.price_open,
        trade.price_close || null, trade.collateral_amount, trade.fee_amount || 0,
        trade.status, trade.settled_at || null
      ];
      
      const tradeStmt = this.db.prepare('INSERT INTO trades (id, maker_user_id, taker_user_id, instrument, side, amount, price_open, price_close, collateral_amount, fee_amount, status, settled_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      tradeStmt.run(values);
      tradeStmt.free();
    }

    // Add some demo feedback
    const feedbackEntries = [
      { id: uuidv4(), user_id: users[0].id, rating: 5, comment: 'Great demo! UI is intuitive and trading logic is clear.', tags: 'UI,Trading' },
      { id: uuidv4(), user_id: users[2].id, rating: 4, comment: 'Love the golden theme. Would like more chart indicators.', tags: 'UI,Charts' },
      { id: uuidv4(), user_id: null, rating: 3, comment: 'Good concept but collateral mechanics could be explained better.', tags: 'Documentation,Collateral' },
    ];

    for (const feedback of feedbackEntries) {
      const feedbackStmt = this.db.prepare('INSERT INTO feedback (id, user_id, email, rating, comment, tags) VALUES (?, ?, ?, ?, ?, ?)');
      feedbackStmt.run([feedback.id, feedback.user_id, null, feedback.rating, feedback.comment, feedback.tags]);
      feedbackStmt.free();
    }

    // Create trader profiles for traders
    const traderProfiles = [
      {
        user_id: users[0].id, // Demo Trader
        total_trades: 15,
        successful_trades: 12,
        total_profit: 2500,
        total_loss: 800,
        success_rate: 80,
        rating: 4.5,
        specialties: JSON.stringify(['Crypto', 'Forex']),
        bio: 'Experienced crypto trader with 3+ years in the market. Focus on technical analysis and risk management.'
      },
      {
        user_id: users[2].id, // John Trader
        total_trades: 25,
        successful_trades: 20,
        total_profit: 4200,
        total_loss: 1100,
        success_rate: 88,
        rating: 4.8,
        specialties: JSON.stringify(['DeFi', 'Swing Trading']),
        bio: 'Professional trader specializing in DeFi protocols and swing trading strategies. Consistent performance over 2 years.'
      }
    ];

    for (const profile of traderProfiles) {
      const profileStmt = this.db.prepare('INSERT INTO trader_profiles (user_id, total_trades, successful_trades, total_profit, total_loss, success_rate, rating, specialties, bio) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
      profileStmt.run([profile.user_id, profile.total_trades, profile.successful_trades, profile.total_profit, profile.total_loss, profile.success_rate, profile.rating, profile.specialties, profile.bio]);
      profileStmt.free();
    }
  }

  // User operations
  async createUser(userData: { name: string; email: string; password: string; role: string }): Promise<User> {
    const id = uuidv4();
    const stmt = this.db.prepare('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)');
    stmt.run([id, userData.name, userData.email, userData.password, userData.role]);
    stmt.free();
    
    this.saveToLocalStorage();
    return {
      id,
      name: userData.name,
      email: userData.email,
      role: userData.role as 'admin' | 'trader' | 'investor',
      created_at: new Date().toISOString()
    };
  }

  async createInitialWallets(userId: string, role: string): Promise<void> {
    const currencies = ['SPLT', 'BTC-TEST', 'ETH-TEST'];
    
    for (const currency of currencies) {
      const walletId = uuidv4();
      let initialBalance = 0;
      
      // Different initial balances based on role
      if (role === 'admin') {
        initialBalance = 100000;
      } else if (role === 'trader') {
        initialBalance = 15000 + Math.random() * 5000;
      } else if (role === 'investor') {
        initialBalance = 25000 + Math.random() * 10000;
      }
      
      const stmt = this.db.prepare('INSERT INTO wallets (id, user_id, currency, available_balance) VALUES (?, ?, ?, ?)');
      stmt.run([walletId, userId, currency, initialBalance]);
      stmt.free();
    }
    
    this.saveToLocalStorage();
  }

  async getUsers(): Promise<User[]> {
    const stmt = this.db.prepare('SELECT * FROM users ORDER BY created_at DESC');
    const result = [];
    while (stmt.step()) {
      result.push(stmt.getAsObject());
    }
    stmt.free();
    return result as User[];
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const stmt = this.db.prepare('SELECT * FROM users WHERE email = ?');
    stmt.bind([email]);
    const result = stmt.step() ? stmt.getAsObject() : null;
    stmt.free();
    return result as User | null;
  }

  // Wallet operations
  async getUserWallets(userId: string): Promise<Wallet[]> {
    const stmt = this.db.prepare('SELECT * FROM wallets WHERE user_id = ? ORDER BY currency');
    stmt.bind([userId]);
    const result = [];
    while (stmt.step()) {
      result.push(stmt.getAsObject());
    }
    stmt.free();
    return result as Wallet[];
  }

  async updateWalletBalance(walletId: string, availableBalance: number, lockedBalance: number) {
    const stmt = this.db.prepare('UPDATE wallets SET available_balance = ?, locked_balance = ? WHERE id = ?');
    stmt.run([availableBalance, lockedBalance, walletId]);
    stmt.free();
    this.saveToLocalStorage();
  }

  // Trade operations
  async createTrade(trade: Omit<Trade, 'id' | 'created_at'>): Promise<string> {
    const id = uuidv4();
    const values = [
      id, trade.maker_user_id, trade.taker_user_id || null,
      trade.instrument, trade.side, trade.amount, trade.price_open,
      trade.price_close || null, trade.collateral_amount, trade.fee_amount,
      trade.status, trade.settled_at || null
    ];
    
    const stmt = this.db.prepare('INSERT INTO trades (id, maker_user_id, taker_user_id, instrument, side, amount, price_open, price_close, collateral_amount, fee_amount, status, settled_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    stmt.run(values);
    stmt.free();
    
    this.saveToLocalStorage();
    this.addLog('info', 'Trade created', JSON.stringify({ tradeId: id, instrument: trade.instrument }));
    return id;
  }

  async getTrades(limit?: number): Promise<Trade[]> {
    const query = limit ? 
      'SELECT * FROM trades ORDER BY created_at DESC LIMIT ?' : 
      'SELECT * FROM trades ORDER BY created_at DESC';
    
    const stmt = this.db.prepare(query);
    if (limit) stmt.bind([limit]);
    
    const result = [];
    while (stmt.step()) {
      result.push(stmt.getAsObject());
    }
    stmt.free();
    return result as Trade[];
  }

  async updateTradeStatus(tradeId: string, status: Trade['status'], priceClose?: number, settledAt?: string) {
    let query = 'UPDATE trades SET status = ?';
    const params = [status];
    
    if (priceClose !== undefined) {
      query += ', price_close = ?';
      params.push(priceClose);
    }
    
    if (settledAt) {
      query += ', settled_at = ?';
      params.push(settledAt);
    }
    
    query += ' WHERE id = ?';
    params.push(tradeId);
    
    const stmt = this.db.prepare(query);
    stmt.run(params);
    stmt.free();
    this.saveToLocalStorage();
    this.addLog('info', 'Trade updated', JSON.stringify({ tradeId, status, priceClose }));
  }

  // Transaction operations
  async addTransaction(transaction: Omit<Transaction, 'id' | 'created_at'>): Promise<string> {
    const id = uuidv4();
    const stmt = this.db.prepare('INSERT INTO transactions (id, wallet_id, type, amount, reference) VALUES (?, ?, ?, ?, ?)');
    stmt.run([id, transaction.wallet_id, transaction.type, transaction.amount, transaction.reference || '']);
    stmt.free();
    
    this.saveToLocalStorage();
    this.addLog('info', 'Transaction added', JSON.stringify({ transactionId: id, type: transaction.type }));
    return id;
  }

  // Feedback operations
  async addFeedback(feedback: Omit<Feedback, 'id' | 'created_at'>): Promise<string> {
    const id = uuidv4();
    const stmt = this.db.prepare('INSERT INTO feedback (id, user_id, email, rating, comment, tags) VALUES (?, ?, ?, ?, ?, ?)');
    stmt.run([id, feedback.user_id || null, feedback.email || null, feedback.rating, feedback.comment || '', feedback.tags || '']);
    stmt.free();
    
    this.saveToLocalStorage();
    this.addLog('info', 'Feedback added', JSON.stringify({ feedbackId: id, rating: feedback.rating, email: feedback.email }));
    return id;
  }

  async getFeedback(): Promise<Feedback[]> {
    const stmt = this.db.prepare('SELECT f.*, u.name as user_name FROM feedback f LEFT JOIN users u ON f.user_id = u.id ORDER BY f.created_at DESC');
    const result = [];
    while (stmt.step()) {
      result.push(stmt.getAsObject());
    }
    stmt.free();
    return result as Feedback[];
  }

  // Log operations
  async addLog(level: Log['level'], message: string, meta?: string) {
    const id = uuidv4();
    const stmt = this.db.prepare('INSERT INTO logs (id, level, message, meta) VALUES (?, ?, ?, ?)');
    stmt.run([id, level, message, meta || '']);
    stmt.free();
    
    // Don't save to localStorage for every log to avoid performance issues
    // Only save periodically or on important operations
  }

  async getLogs(limit: number = 100): Promise<Log[]> {
    const stmt = this.db.prepare('SELECT * FROM logs ORDER BY created_at DESC LIMIT ?');
    stmt.bind([limit]);
    const result = [];
    while (stmt.step()) {
      result.push(stmt.getAsObject());
    }
    stmt.free();
    return result as Log[];
  }

  // Export/Import operations
  saveToLocalStorage() {
    const data = this.db.export();
    localStorage.setItem('splitrust_db', JSON.stringify(Array.from(data)));
  }

  exportDatabase(): Uint8Array {
    return this.db.export();
  }

  async importDatabase(data: Uint8Array) {
    this.db.close();
    this.db = new this.sql.Database(data);
    this.saveToLocalStorage();
    this.addLog('info', 'Database imported', '');
  }

  // Market data simulation
  getMarketPrice(instrument: string): number {
    const basePrice = {
      'BTC-TEST/SPLT': 45000,
      'ETH-TEST/SPLT': 2800,
      'SPLT/USD': 1.0
    }[instrument] || 1.0;

    // Add some random variation (±5%)
    const variation = (Math.random() - 0.5) * 0.1;
    return basePrice * (1 + variation);
  }

  // Profit/Loss Distribution operations
  async addProfitLossDistribution(distribution: Omit<ProfitLossDistribution, 'id' | 'created_at'>): Promise<string> {
    const id = uuidv4();
    const stmt = this.db.prepare('INSERT INTO profit_loss_distributions (id, trade_id, investor_share, trader_share, platform_share, total_amount, is_profit) VALUES (?, ?, ?, ?, ?, ?, ?)');
    stmt.run([id, distribution.trade_id, distribution.investor_share, distribution.trader_share, distribution.platform_share, distribution.total_amount, distribution.is_profit ? 1 : 0]);
    stmt.free();
    
    this.saveToLocalStorage();
    this.addLog('info', 'Profit/Loss distribution recorded', JSON.stringify({ distributionId: id, tradeId: distribution.trade_id }));
    return id;
  }

  async getProfitLossDistributions(limit?: number): Promise<ProfitLossDistribution[]> {
    const query = limit ? 
      'SELECT * FROM profit_loss_distributions ORDER BY created_at DESC LIMIT ?' : 
      'SELECT * FROM profit_loss_distributions ORDER BY created_at DESC';
    
    const stmt = this.db.prepare(query);
    if (limit) stmt.bind([limit]);
    
    const result = [];
    while (stmt.step()) {
      const row = stmt.getAsObject();
      result.push({
        ...row,
        is_profit: Boolean(row.is_profit)
      });
    }
    stmt.free();
    return result as ProfitLossDistribution[];
  }

  async getPlatformStats(): Promise<PlatformStats> {
    const users = await this.getUsers();
    const wallets = [];
    
    for (const user of users) {
      const userWallets = await this.getUserWallets(user.id);
      wallets.push(...userWallets.map(w => ({ ...w, userRole: user.role })));
    }
    
    const transactions = await this.getAllTransactions();
    
    const totalDeposits = transactions
      .filter(t => t.type === 'deposit_demo')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalWithdrawals = transactions
      .filter(t => t.type === 'withdraw_demo')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const distributions = await this.getProfitLossDistributions();
    const platformProfit = distributions.reduce((sum, d) => sum + d.platform_share, 0);
    
    const traderBalances = wallets
      .filter(w => (w as any).userRole === 'trader')
      .reduce((sum, w) => sum + w.total_balance, 0);
    
    const investorBalances = wallets
      .filter(w => (w as any).userRole === 'investor')
      .reduce((sum, w) => sum + w.total_balance, 0);
    
    return {
      total_deposits: totalDeposits,
      total_withdrawals: totalWithdrawals,
      platform_profit: platformProfit,
      trader_balances: traderBalances,
      investor_balances: investorBalances
    };
  }

  private async getAllTransactions(): Promise<Transaction[]> {
    const stmt = this.db.prepare('SELECT * FROM transactions ORDER BY created_at DESC');
    const result = [];
    while (stmt.step()) {
      result.push(stmt.getAsObject());
    }
    stmt.free();
    return result as Transaction[];
  }

  // Partnership operations
  async createPartnership(partnership: Omit<Partnership, 'id' | 'created_at'>): Promise<string> {
    const id = uuidv4();
    const stmt = this.db.prepare('INSERT INTO partnerships (id, investor_id, trader_id, investment_amount, profit_share_investor, profit_share_trader, profit_share_platform, status, contract_terms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    stmt.run([id, partnership.investor_id, partnership.trader_id, partnership.investment_amount, partnership.profit_share_investor, partnership.profit_share_trader, partnership.profit_share_platform, partnership.status, partnership.contract_terms]);
    stmt.free();
    
    this.saveToLocalStorage();
    this.addLog('info', 'Partnership created', JSON.stringify({ partnershipId: id, investorId: partnership.investor_id, traderId: partnership.trader_id }));
    return id;
  }

  async getPartnership(id: string): Promise<Partnership | null> {
    const stmt = this.db.prepare('SELECT * FROM partnerships WHERE id = ?');
    stmt.bind([id]);
    const result = stmt.step() ? stmt.getAsObject() : null;
    stmt.free();
    return result as Partnership | null;
  }

  async getPartnershipsByUser(userId: string, role: 'investor' | 'trader'): Promise<Partnership[]> {
    const column = role === 'investor' ? 'investor_id' : 'trader_id';
    const stmt = this.db.prepare(`SELECT p.*, u1.name as investor_name, u2.name as trader_name FROM partnerships p JOIN users u1 ON p.investor_id = u1.id JOIN users u2 ON p.trader_id = u2.id WHERE p.${column} = ? ORDER BY p.created_at DESC`);
    stmt.bind([userId]);
    const result = [];
    while (stmt.step()) {
      result.push(stmt.getAsObject());
    }
    stmt.free();
    return result as Partnership[];
  }

  async updatePartnershipStatus(id: string, status: Partnership['status'], acceptedAt?: string): Promise<void> {
    let query = 'UPDATE partnerships SET status = ?';
    const params = [status];
    
    if (acceptedAt && status === 'active') {
      query += ', accepted_at = ?';
      params.push(acceptedAt);
    }
    
    query += ' WHERE id = ?';
    params.push(id);
    
    const stmt = this.db.prepare(query);
    stmt.run(params);
    stmt.free();
    
    this.saveToLocalStorage();
    this.addLog('info', 'Partnership status updated', JSON.stringify({ partnershipId: id, status }));
  }

  // Trader profile operations
  async getTraderProfiles(): Promise<(TraderProfile & { name: string; email: string })[]> {
    try {
      const stmt = this.db.prepare('SELECT tp.*, u.name, u.email FROM trader_profiles tp JOIN users u ON tp.user_id = u.id ORDER BY tp.rating DESC, tp.success_rate DESC');
      const result = [];
      while (stmt.step()) {
        result.push(stmt.getAsObject());
      }
      stmt.free();
      return result as (TraderProfile & { name: string; email: string })[];
    } catch (error) {
      // Fallback to mock data if table doesn't exist
      console.warn('trader_profiles table not found, using mock data');
      return this.getMockTraderProfiles();
    }
  }

  private getMockTraderProfiles(): (TraderProfile & { name: string; email: string })[] {
    return [
      {
        user_id: 'mock-trader-1',
        name: 'Alex Chen',
        email: 'alex.chen@splitrust.local',
        total_trades: 45,
        successful_trades: 38,
        total_profit: 12500,
        total_loss: 3200,
        success_rate: 84.4,
        active_partnerships: 2,
        rating: 4.8,
        specialties: JSON.stringify(['Crypto', 'DeFi', 'Scalping']),
        bio: 'Quantitative trader with 5+ years in crypto markets. Specializes in high-frequency trading strategies and DeFi yield farming. Consistent alpha generation through systematic approaches.'
      },
      {
        user_id: 'mock-trader-2',
        name: 'Sarah Martinez',
        email: 'sarah.martinez@splitrust.local',
        total_trades: 32,
        successful_trades: 28,
        total_profit: 8900,
        total_loss: 1800,
        success_rate: 87.5,
        active_partnerships: 1,
        rating: 4.9,
        specialties: JSON.stringify(['Forex', 'Swing Trading', 'Technical Analysis']),
        bio: 'Former hedge fund analyst turned independent trader. Expert in forex markets and swing trading strategies. Focus on risk-adjusted returns and capital preservation.'
      },
      {
        user_id: 'mock-trader-3',
        name: 'Michael Johnson',
        email: 'michael.johnson@splitrust.local',
        total_trades: 67,
        successful_trades: 52,
        total_profit: 18200,
        total_loss: 5400,
        success_rate: 77.6,
        active_partnerships: 3,
        rating: 4.6,
        specialties: JSON.stringify(['Options', 'Day Trading', 'Momentum']),
        bio: 'Options specialist with expertise in volatility trading. 8+ years of experience in equity markets. Strong focus on momentum strategies and risk management.'
      },
      {
        user_id: 'mock-trader-4',
        name: 'Emma Wilson',
        email: 'emma.wilson@splitrust.local',
        total_trades: 23,
        successful_trades: 21,
        total_profit: 6800,
        total_loss: 900,
        success_rate: 91.3,
        active_partnerships: 0,
        rating: 4.7,
        specialties: JSON.stringify(['Algorithmic Trading', 'Machine Learning', 'Arbitrage']),
        bio: 'AI/ML engineer building algorithmic trading systems. Specializes in statistical arbitrage and cross-market opportunities. Data-driven approach to systematic trading.'
      },
      {
        user_id: 'mock-trader-5',
        name: 'David Kim',
        email: 'david.kim@splitrust.local',
        total_trades: 89,
        successful_trades: 69,
        total_profit: 15600,
        total_loss: 4200,
        success_rate: 77.5,
        active_partnerships: 1,
        rating: 4.5,
        specialties: JSON.stringify(['Futures', 'Commodities', 'Macro Trading']),
        bio: 'Commodities trader with deep understanding of global macro trends. Expertise in futures markets and economic cycle analysis. Long-term strategic positioning.'
      }
    ];
  }

  async getTraderProfile(userId: string): Promise<(TraderProfile & { name: string; email: string }) | null> {
    const stmt = this.db.prepare('SELECT tp.*, u.name, u.email FROM trader_profiles tp JOIN users u ON tp.user_id = u.id WHERE tp.user_id = ?');
    stmt.bind([userId]);
    const result = stmt.step() ? stmt.getAsObject() : null;
    stmt.free();
    return result as (TraderProfile & { name: string; email: string }) | null;
  }

  async updateTraderProfile(userId: string, updates: Partial<TraderProfile>): Promise<void> {
    const fields = [];
    const values = [];
    
    for (const [key, value] of Object.entries(updates)) {
      if (key !== 'user_id') {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }
    
    if (fields.length === 0) return;
    
    values.push(userId);
    const query = `UPDATE trader_profiles SET ${fields.join(', ')} WHERE user_id = ?`;
    
    const stmt = this.db.prepare(query);
    stmt.run(values);
    stmt.free();
    
    this.saveToLocalStorage();
  }

  // Investment trade operations
  async createInvestmentTrade(investmentTrade: Omit<InvestmentTrade, 'id' | 'created_at'>): Promise<string> {
    const id = uuidv4();
    const stmt = this.db.prepare('INSERT INTO investment_trades (id, partnership_id, trade_id, investment_used, profit_loss, investor_payout, trader_payout, platform_payout) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    stmt.run([id, investmentTrade.partnership_id, investmentTrade.trade_id, investmentTrade.investment_used, investmentTrade.profit_loss, investmentTrade.investor_payout, investmentTrade.trader_payout, investmentTrade.platform_payout]);
    stmt.free();
    
    this.saveToLocalStorage();
    this.addLog('info', 'Investment trade recorded', JSON.stringify({ investmentTradeId: id, partnershipId: investmentTrade.partnership_id }));
    return id;
  }

  async getInvestmentTradesByPartnership(partnershipId: string): Promise<InvestmentTrade[]> {
    const stmt = this.db.prepare('SELECT it.*, t.instrument, t.side, t.amount, t.price_open, t.price_close, t.status FROM investment_trades it JOIN trades t ON it.trade_id = t.id WHERE it.partnership_id = ? ORDER BY it.created_at DESC');
    stmt.bind([partnershipId]);
    const result = [];
    while (stmt.step()) {
      result.push(stmt.getAsObject());
    }
    stmt.free();
    return result as InvestmentTrade[];
  }

  async close() {
    if (this.db) {
      this.saveToLocalStorage();
      this.db.close();
    }
  }
}

// Singleton instance
export const db = new DatabaseManager();

// Initialize database when imported
if (typeof window !== 'undefined') {
  db.initialize().catch(console.error);
}