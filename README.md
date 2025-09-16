# Splitrust Demo - Collateralized Trading Platform

A comprehensive demo of a collateralized trading platform built with Next.js, featuring real-time price simulation, Three.js visualizations, and complete trade lifecycle management.

## 🚀 Quick Start

1. **Clone and Install**
   ```bash
   git clone <repo>
   cd splitrust-demo
   npm install
   ```

2. **Run Development Server**
   ```bash
   npm run dev
   ```

3. **Open Application**
   ```
   http://localhost:3000
   ```

## 🔑 Demo Credentials

### User Accounts
- **Demo User**: `demo@splitrust.local` / `DemoUser!2025`
- **Admin User**: `admin@splitrust.local` / `Admin!2025`

### Quick Login
The login modal includes quick login buttons for both accounts.

## ✨ Features

### 🎯 Core Trading Features
- **Collateralized Trading**: Lock collateral before opening positions
- **Real-time Price Feeds**: Simulated market data with 3-second updates
- **Trade Matching**: Automatic order matching simulation
- **Settlement Engine**: Complete trade lifecycle from creation to settlement
- **Multi-Currency Wallets**: Support for SPLT, BTC-TEST, ETH-TEST

### 🎨 User Interface
- **Three.js Hero Animation**: Interactive 3D visualization with golden particles
- **Responsive Design**: Optimized for desktop and mobile
- **Framer Motion Animations**: Smooth transitions and micro-interactions
- **Golden Theme**: Charcoal (#121212), Gold (#D4AF37), and White palette

### 🔧 Admin Features
- **User Management**: View and manage all demo users
- **Trade Control**: Monitor, cancel, and force-settle trades
- **Market Control**: Adjust simulated prices and matching engine
- **Analytics Dashboard**: Platform metrics and activity logs
- **Data Export**: Export feedback and database snapshots

### 💾 Data Persistence
- **SQLite in Browser**: Full SQL database running in browser via sql.js
- **Local Storage**: Automatic persistence between sessions
- **Export/Import**: Download and restore database files
- **Demo Data**: Pre-populated with sample users and trades

## 🏗️ Technical Architecture

### Frontend Stack
- **Next.js 15** with TypeScript
- **Tailwind CSS v4** with custom theme
- **Framer Motion** for animations
- **Three.js + React Three Fiber** for 3D graphics
- **Recharts** for trading charts

### Data Layer
- **sql.js**: SQLite compiled to WebAssembly
- **Local Persistence**: Browser localStorage integration
- **Real-time Updates**: Reactive data layer with automatic UI updates

### Key Components
```
src/
├── app/                    # Next.js app directory
│   ├── platform/          # Trading platform (auth required)
│   ├── admin/             # Admin dashboard (admin only)
│   └── feedback/          # Feedback collection
├── components/
│   ├── Hero3D.tsx         # Three.js animated hero
│   ├── Navbar.tsx         # Navigation with login
│   └── trading/           # Trading interface components
├── lib/
│   ├── database.ts        # SQLite database layer
│   └── auth.ts            # Authentication system
```

## 📊 Database Schema

### Core Tables
- **users**: Demo user accounts and roles
- **wallets**: Multi-currency balances and collateral
- **trades**: Complete trade lifecycle tracking
- **transactions**: All wallet movements and history
- **feedback**: User feedback with ratings and export
- **logs**: System activity and audit trail

### Sample Data
- 4 demo users with different roles
- Pre-funded wallets with various currencies
- Historical trades showing different statuses
- Sample feedback entries

## 🎮 Usage Guide

### For Traders (Demo Users)
1. **Login**: Use demo credentials or quick login
2. **Deposit Funds**: Click "Fake Deposit" to add demo funds
3. **Select Market**: Choose from BTC-TEST, ETH-TEST, or SPLT pairs
4. **Place Orders**: 
   - Set amount and collateral percentage
   - Choose Buy or Sell
   - Confirm order placement
5. **Monitor Trades**: View status in trade history panel
6. **Track Balances**: See available and locked collateral

### For Admins
1. **Admin Login**: Use admin credentials
2. **User Management**: View all users and wallets
3. **Trade Control**: 
   - Monitor all platform trades
   - Force-settle or cancel trades
   - Adjust market prices
4. **Export Data**: Download feedback and database exports
5. **System Logs**: View platform activity and errors

## 🛡️ Security & Disclaimers

### Demo Limitations
- **No Real Funds**: All currencies and trades are simulated
- **Local Only**: Data stored in browser, not on servers
- **Demo Credentials**: Fixed passwords for demonstration
- **No Real Blockchain**: Simulated on-chain interactions

### Security Features
- **Non-Custodial Design**: Users control their demo wallets
- **Collateral Protection**: Automatic collateral locking
- **Transaction Logging**: Complete audit trail
- **Role-Based Access**: Admin vs user permissions

## 🔄 Trade Lifecycle

1. **Order Creation**
   - User specifies amount, instrument, and collateral %
   - System calculates required collateral
   - Collateral locked in user wallet

2. **Matching**
   - Simulated matching engine
   - Auto-match after configurable delay
   - Counterparty assignment

3. **Settlement**
   - Price movement simulation
   - P/L calculation based on price change
   - Collateral release or liquidation
   - Fee deduction (0.5% of collateral)

## 🎨 Customization

### Theme Colors
```css
--charcoal: #121212      /* Primary background */
--gold: #D4AF37          /* Primary accent */
--white: #ffffff         /* Text and content */
```

### Market Configuration
Edit `TradingWorkspace.tsx` to modify:
- Available instruments
- Base prices
- Price volatility
- Update intervals

### Animation Settings
Framer Motion configurations in component props:
- Transition durations
- Animation delays
- Hover effects
- Loading states

## 📈 Performance

- **Fast Loading**: Dynamic imports for Three.js components
- **Efficient Rendering**: Optimized chart updates
- **Memory Management**: Limited trade history and price points
- **Mobile Optimized**: Responsive layouts and touch interactions

## 🔧 Development

### Available Scripts
```bash
npm run dev          # Development server
npm run build        # Production build
npm run start        # Production server
npm run lint         # ESLint checking
```

### Adding Features
1. **New Markets**: Add to instruments array in TradingWorkspace
2. **Custom Animations**: Extend Framer Motion configurations
3. **Database Schema**: Modify createTables() in database.ts
4. **UI Components**: Follow existing component patterns

### Debugging
- **Database**: Check browser DevTools Application > Local Storage
- **SQL Queries**: Enable database logging in database.ts
- **3D Performance**: Monitor frame rates in DevTools Performance

## 🤝 Contributing

This is a demo project showcasing:
- Modern React/Next.js development
- In-browser database usage
- 3D web graphics with Three.js
- Financial application patterns
- Responsive design principles

## ⚠️ Important Notes

- **Demo Only**: This is a demonstration platform with no real financial functionality
- **Local Storage**: All data is stored locally in your browser
- **No Servers**: Everything runs client-side for cost-free operation
- **Educational**: Intended for learning and feedback collection only

---

**Built with ❤️ for demonstration and educational purposes**

*Splitrust Demo Platform - Secure, Transparent, Educational*
