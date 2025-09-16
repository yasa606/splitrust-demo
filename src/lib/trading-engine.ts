import { db, Trade, Wallet, User, Partnership, InvestmentTrade } from './database';

export interface CollateralCalculation {
  requiredAmount: number;
  availableBalance: number;
  canTrade: boolean;
  liquidationPrice?: number;
}

export interface SettlementResult {
  pnl: number;
  collateralUsed: number;
  collateralReturned: number;
  feeCharged: number;
  liquidated: boolean;
  distribution?: {
    investor_share: number;
    trader_share: number;
    platform_share: number;
  };
}

export class TradingEngine {
  // Calculate collateral requirements
  static calculateCollateral(
    amount: number,
    price: number,
    collateralPercent: number
  ): number {
    return (amount * price * collateralPercent) / 100;
  }

  // Calculate profit/loss distribution based on new sharing logic
  static calculateProfitDistribution(pnl: number): { investor_share: number; trader_share: number; platform_share: number } {
    if (pnl > 0) {
      // Profit distribution: 45% Investor, 35% Trader, 20% Platform
      return {
        investor_share: pnl * 0.45,
        trader_share: pnl * 0.35,
        platform_share: pnl * 0.20
      };
    } else {
      // Loss distribution: 50% Investor, 50% Trader, Platform absorbs 10% from collateral
      const absLoss = Math.abs(pnl);
      return {
        investor_share: -absLoss * 0.50,
        trader_share: -absLoss * 0.50,
        platform_share: absLoss * 0.10 // Platform absorbs 10%
      };
    }
  }

  // Check if user has sufficient collateral
  static async canPlaceTrade(
    userId: string,
    amount: number,
    price: number,
    collateralPercent: number,
    currency: string = 'SPLT'
  ): Promise<CollateralCalculation> {
    const wallets = await db.getUserWallets(userId);
    const wallet = wallets.find(w => w.currency === currency);
    
    const requiredAmount = this.calculateCollateral(amount, price, collateralPercent);
    const availableBalance = wallet?.available_balance || 0;
    
    return {
      requiredAmount,
      availableBalance,
      canTrade: availableBalance >= requiredAmount,
      liquidationPrice: this.calculateLiquidationPrice(price, collateralPercent)
    };
  }

  // Calculate liquidation price
  static calculateLiquidationPrice(entryPrice: number, collateralPercent: number): number {
    // Simplified liquidation at 90% of collateral usage
    const liquidationThreshold = 0.9;
    const maxLoss = (collateralPercent / 100) * liquidationThreshold;
    return entryPrice * (1 - maxLoss);
  }

  // Get active partnership for a trader
  static async getActivePartnership(traderId: string): Promise<Partnership | null> {
    const partnerships = await db.getPartnershipsByUser(traderId, 'trader');
    return partnerships.find(p => p.status === 'active') || null;
  }

  // Create trade with partnership support
  static async createPartnershipTrade(
    traderId: string,
    instrument: string,
    side: 'buy' | 'sell',
    amount: number,
    price: number,
    collateralPercent: number,
    partnershipId: string
  ): Promise<{ success: boolean; tradeId?: string; error?: string }> {
    try {
      const partnership = await db.getPartnership(partnershipId);
      if (!partnership || partnership.status !== 'active') {
        return { success: false, error: 'Partnership not found or not active' };
      }

      const requiredAmount = this.calculateCollateral(amount, price, collateralPercent);
      if (requiredAmount > partnership.investment_amount) {
        return { 
          success: false, 
          error: `Insufficient investment funds. Need $${requiredAmount.toFixed(2)}, have $${partnership.investment_amount.toFixed(2)}` 
        };
      }

      const feeAmount = requiredAmount * 0.005; // 0.5% fee

      // Create trade record with partnership reference
      const tradeId = await db.createTrade({
        maker_user_id: traderId,
        instrument,
        side,
        amount,
        price_open: price,
        collateral_amount: requiredAmount,
        fee_amount: feeAmount,
        status: 'open'
      });

      // Note: We don't lock trader's collateral, using investor's money instead
      
      await db.addLog('info', 'Partnership trade created', JSON.stringify({
        tradeId,
        traderId,
        partnershipId,
        instrument,
        side,
        amount,
        investmentUsed: requiredAmount
      }));

      return { success: true, tradeId };

    } catch (error) {
      await db.addLog('error', 'Failed to create partnership trade', JSON.stringify({ error: error.message, traderId, instrument }));
      return { success: false, error: 'Failed to create partnership trade' };
    }
  }

  // Create and execute trade with collateral lock (original method)
  static async createTrade(
    userId: string,
    instrument: string,
    side: 'buy' | 'sell',
    amount: number,
    price: number,
    collateralPercent: number
  ): Promise<{ success: boolean; tradeId?: string; error?: string }> {
    try {
      // Check collateral requirements
      const collateralCheck = await this.canPlaceTrade(userId, amount, price, collateralPercent);
      if (!collateralCheck.canTrade) {
        return {
          success: false,
          error: `Insufficient collateral. Need $${collateralCheck.requiredAmount.toFixed(2)}, have $${collateralCheck.availableBalance.toFixed(2)}`
        };
      }

      const collateralAmount = collateralCheck.requiredAmount;
      const feeAmount = collateralAmount * 0.005; // 0.5% fee

      // Create trade record
      const tradeId = await db.createTrade({
        maker_user_id: userId,
        instrument,
        side,
        amount,
        price_open: price,
        collateral_amount: collateralAmount,
        fee_amount: feeAmount,
        status: 'open'
      });

      // Lock collateral
      await this.lockCollateral(userId, 'SPLT', collateralAmount, tradeId);

      // Log the trade creation
      await db.addLog('info', 'Trade created with collateral lock', JSON.stringify({
        tradeId,
        userId,
        instrument,
        side,
        amount,
        collateralAmount,
        feeAmount
      }));

      return { success: true, tradeId };

    } catch (error) {
      await db.addLog('error', 'Failed to create trade', JSON.stringify({ error: error.message, userId, instrument }));
      return { success: false, error: 'Failed to create trade' };
    }
  }

  // Lock collateral in user wallet
  static async lockCollateral(
    userId: string,
    currency: string,
    amount: number,
    reference: string
  ): Promise<void> {
    const wallets = await db.getUserWallets(userId);
    const wallet = wallets.find(w => w.currency === currency);
    
    if (!wallet) {
      throw new Error(`Wallet not found for currency ${currency}`);
    }

    if (wallet.available_balance < amount) {
      throw new Error('Insufficient balance to lock collateral');
    }

    // Update wallet balances
    await db.updateWalletBalance(
      wallet.id,
      wallet.available_balance - amount,
      wallet.locked_balance + amount
    );

    // Record transaction
    await db.addTransaction({
      wallet_id: wallet.id,
      type: 'lock',
      amount,
      reference: `Collateral lock for trade ${reference}`
    });
  }

  // Release collateral back to available balance
  static async releaseCollateral(
    userId: string,
    currency: string,
    amount: number,
    reference: string
  ): Promise<void> {
    const wallets = await db.getUserWallets(userId);
    const wallet = wallets.find(w => w.currency === currency);
    
    if (!wallet) {
      throw new Error(`Wallet not found for currency ${currency}`);
    }

    // Update wallet balances
    await db.updateWalletBalance(
      wallet.id,
      wallet.available_balance + amount,
      Math.max(0, wallet.locked_balance - amount)
    );

    // Record transaction
    await db.addTransaction({
      wallet_id: wallet.id,
      type: 'unlock',
      amount,
      reference: `Collateral release for ${reference}`
    });
  }

  // Simulate matching engine
  static async matchTrade(tradeId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const trades = await db.getTrades();
      const trade = trades.find(t => t.id === tradeId);
      
      if (!trade || trade.status !== 'open') {
        return { success: false, error: 'Trade not found or not open' };
      }

      // In a real system, this would find an actual counterparty
      // For demo, we'll simulate matching with a virtual counterparty
      const currentPrice = db.getMarketPrice(trade.instrument);
      
      await db.updateTradeStatus(tradeId, 'matched');
      
      await db.addLog('info', 'Trade matched', JSON.stringify({
        tradeId,
        instrument: trade.instrument,
        matchPrice: currentPrice
      }));

      // Auto-settle after a short delay to simulate market movement
      setTimeout(() => {
        this.settleTrade(tradeId).catch(console.error);
      }, 5000 + Math.random() * 10000); // 5-15 seconds

      return { success: true };

    } catch (error) {
      await db.addLog('error', 'Failed to match trade', JSON.stringify({ error: error.message, tradeId }));
      return { success: false, error: 'Failed to match trade' };
    }
  }

  // Settle partnership trade with profit sharing
  static async settlePartnershipTrade(
    tradeId: string, 
    partnershipId: string
  ): Promise<{ success: boolean; result?: SettlementResult; error?: string }> {
    try {
      const trades = await db.getTrades();
      const trade = trades.find(t => t.id === tradeId);
      const partnership = await db.getPartnership(partnershipId);
      
      if (!trade || trade.status === 'settled') {
        return { success: false, error: 'Trade not found or already settled' };
      }
      
      if (!partnership) {
        return { success: false, error: 'Partnership not found' };
      }

      // Get current market price
      const closePrice = db.getMarketPrice(trade.instrument);
      
      // Calculate P/L
      const pnl = this.calculatePnL(trade.price_open, closePrice, trade.amount, trade.side);
      
      // Calculate profit distribution using partnership terms
      const investmentUsed = trade.collateral_amount;
      let investorPayout = 0;
      let traderPayout = 0;
      let platformPayout = 0;

      if (pnl >= 0) {
        // Profit: 45% investor, 35% trader, 20% platform
        investorPayout = partnership.investment_amount + (pnl * partnership.profit_share_investor / 100);
        traderPayout = pnl * partnership.profit_share_trader / 100;
        platformPayout = pnl * partnership.profit_share_platform / 100;
      } else {
        // Loss: 50% investor, 50% trader (platform gets fees)
        const absLoss = Math.abs(pnl);
        const investorLoss = absLoss * 0.5;
        const traderLoss = absLoss * 0.5;
        
        investorPayout = partnership.investment_amount - investorLoss;
        traderPayout = -traderLoss; // Negative indicates loss
        platformPayout = trade.fee_amount; // Platform keeps fees
      }

      // Update trade status
      await db.updateTradeStatus(tradeId, 'settled', closePrice, new Date().toISOString());

      // Record the investment trade
      await db.createInvestmentTrade({
        partnership_id: partnershipId,
        trade_id: tradeId,
        investment_used: investmentUsed,
        profit_loss: pnl,
        investor_payout: investorPayout,
        trader_payout: traderPayout,
        platform_payout: platformPayout
      });

      // Update investor wallet
      const investorWallets = await db.getUserWallets(partnership.investor_id);
      const investorWallet = investorWallets.find(w => w.currency === 'SPLT');
      if (investorWallet) {
        await db.updateWalletBalance(
          investorWallet.id,
          investorWallet.available_balance + investorPayout - partnership.investment_amount,
          investorWallet.locked_balance
        );
      }

      // Update trader wallet (if profit)
      if (traderPayout > 0) {
        const traderWallets = await db.getUserWallets(partnership.trader_id);
        const traderWallet = traderWallets.find(w => w.currency === 'SPLT');
        if (traderWallet) {
          await db.updateWalletBalance(
            traderWallet.id,
            traderWallet.available_balance + traderPayout,
            traderWallet.locked_balance
          );
        }
      }

      // Log settlement
      await db.addLog('info', 'Partnership trade settled', JSON.stringify({
        tradeId,
        partnershipId,
        pnl,
        investorPayout,
        traderPayout,
        platformPayout
      }));

      const result: SettlementResult = {
        pnl,
        collateralUsed: investmentUsed,
        collateralReturned: investorPayout,
        feeCharged: trade.fee_amount,
        liquidated: false,
        distribution: {
          investor_share: investorPayout - partnership.investment_amount,
          trader_share: traderPayout,
          platform_share: platformPayout
        }
      };

      return { success: true, result };

    } catch (error) {
      await db.addLog('error', 'Failed to settle partnership trade', JSON.stringify({ error: error.message, tradeId, partnershipId }));
      return { success: false, error: 'Failed to settle partnership trade' };
    }
  }

  // Settle trade with P/L calculation (original method)
  static async settleTrade(tradeId: string): Promise<{ success: boolean; result?: SettlementResult; error?: string }> {
    try {
      const trades = await db.getTrades();
      const trade = trades.find(t => t.id === tradeId);
      
      if (!trade || trade.status === 'settled') {
        return { success: false, error: 'Trade not found or already settled' };
      }

      // Get current market price
      const closePrice = db.getMarketPrice(trade.instrument);
      
      // Calculate P/L
      const pnl = this.calculatePnL(trade.price_open, closePrice, trade.amount, trade.side);
      
      // Calculate profit/loss distribution
      const distribution = this.calculateProfitDistribution(pnl);
      
      // Determine settlement outcome
      const maxLoss = trade.collateral_amount * 0.9; // 90% of collateral
      const liquidated = Math.abs(pnl) > maxLoss && pnl < 0;
      
      let collateralUsed = 0;
      let collateralReturned = trade.collateral_amount;
      let feeCharged = trade.fee_amount;

      if (liquidated) {
        // Liquidation: lose most of collateral
        collateralUsed = trade.collateral_amount * 0.9;
        collateralReturned = trade.collateral_amount * 0.1;
      } else {
        // Apply new profit/loss sharing logic
        const totalDistribution = distribution.trader_share; // Only trader's portion affects their balance
        
        if (pnl > 0) {
          // Profit: trader gets their share
          collateralReturned = trade.collateral_amount + distribution.trader_share;
          collateralUsed = feeCharged;
        } else {
          // Loss: trader loses their share from collateral
          const traderLoss = Math.abs(distribution.trader_share);
          collateralUsed = Math.min(traderLoss + feeCharged, trade.collateral_amount * 0.9);
          collateralReturned = trade.collateral_amount - collateralUsed;
        }
      }

      // Update trade status
      await db.updateTradeStatus(tradeId, 'settled', closePrice, new Date().toISOString());

      // Release and settle collateral
      await this.settleCollateral(trade.maker_user_id, collateralReturned, trade.id);

      // Record profit/loss distribution
      if (!liquidated) {
        await db.addProfitLossDistribution({
          trade_id: tradeId,
          investor_share: distribution.investor_share,
          trader_share: distribution.trader_share,
          platform_share: distribution.platform_share,
          total_amount: Math.abs(pnl),
          is_profit: pnl > 0
        });
      }

      // Log settlement
      await db.addLog('info', 'Trade settled', JSON.stringify({
        tradeId,
        pnl,
        liquidated,
        collateralUsed,
        collateralReturned,
        feeCharged,
        distribution
      }));

      const result: SettlementResult = {
        pnl,
        collateralUsed,
        collateralReturned,
        feeCharged,
        liquidated,
        distribution
      };

      return { success: true, result };

    } catch (error) {
      await db.addLog('error', 'Failed to settle trade', JSON.stringify({ error: error.message, tradeId }));
      return { success: false, error: 'Failed to settle trade' };
    }
  }

  // Calculate profit and loss
  static calculatePnL(openPrice: number, closePrice: number, amount: number, side: 'buy' | 'sell'): number {
    const priceChange = closePrice - openPrice;
    const multiplier = side === 'buy' ? 1 : -1;
    return priceChange * amount * multiplier;
  }

  // Settle collateral after trade completion
  static async settleCollateral(
    userId: string,
    returnAmount: number,
    tradeId: string
  ): Promise<void> {
    const wallets = await db.getUserWallets(userId);
    const wallet = wallets.find(w => w.currency === 'SPLT');
    
    if (!wallet) {
      throw new Error('SPLT wallet not found');
    }

    // Release locked collateral and add settled amount
    await db.updateWalletBalance(
      wallet.id,
      wallet.available_balance + returnAmount,
      Math.max(0, wallet.locked_balance - returnAmount)
    );

    // Record payout transaction
    await db.addTransaction({
      wallet_id: wallet.id,
      type: 'payout',
      amount: returnAmount,
      reference: `Settlement for trade ${tradeId}`
    });
  }

  // Auto-match open trades (for admin)
  static async autoMatchOpenTrades(): Promise<{ matched: number; errors: string[] }> {
    const trades = await db.getTrades();
    const openTrades = trades.filter(t => t.status === 'open');
    
    let matched = 0;
    const errors: string[] = [];

    for (const trade of openTrades) {
      const result = await this.matchTrade(trade.id);
      if (result.success) {
        matched++;
      } else {
        errors.push(`Trade ${trade.id}: ${result.error}`);
      }
    }

    return { matched, errors };
  }

  // Force settle trade (for admin)
  static async forceSettleTrade(tradeId: string, customPrice?: number): Promise<{ success: boolean; error?: string }> {
    try {
      const trades = await db.getTrades();
      const trade = trades.find(t => t.id === tradeId);
      
      if (!trade) {
        return { success: false, error: 'Trade not found' };
      }

      // Use custom price if provided, otherwise current market price
      const closePrice = customPrice || db.getMarketPrice(trade.instrument);
      
      // Directly settle with specified price
      await db.updateTradeStatus(tradeId, 'settled', closePrice, new Date().toISOString());
      
      // Calculate and apply settlement
      const pnl = this.calculatePnL(trade.price_open, closePrice, trade.amount, trade.side);
      const collateralReturn = Math.max(0, trade.collateral_amount + pnl - trade.fee_amount);
      
      await this.settleCollateral(trade.maker_user_id, collateralReturn, tradeId);
      
      await db.addLog('info', 'Trade force-settled by admin', JSON.stringify({
        tradeId,
        closePrice,
        pnl
      }));

      return { success: true };

    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

// Auto-start matching engine for demo
if (typeof window !== 'undefined') {
  // Periodically check for open trades and auto-match them
  setInterval(async () => {
    try {
      const trades = await db.getTrades();
      const openTrades = trades.filter(t => t.status === 'open' && 
        Date.now() - new Date(t.created_at).getTime() > 10000 // 10 seconds old
      );
      
      for (const trade of openTrades) {
        await TradingEngine.matchTrade(trade.id);
      }
    } catch (error) {
      console.error('Auto-matching error:', error);
    }
  }, 15000); // Check every 15 seconds
}