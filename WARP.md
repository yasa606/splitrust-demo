# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Development Commands

### Essential Commands
```bash
npm run dev          # Start development server (localhost:3000)
npm run build        # Production build
npm run start        # Production server
npm run lint         # ESLint checking
```

### Database Management
- Database is stored in browser localStorage as `splitrust_db`
- To reset database: Delete localStorage entry and refresh page
- Demo data is automatically seeded on first run

## High-Level Architecture

### Core System Design
This is a **Next.js 15 demo trading platform** with a sophisticated **investor-trader partnership system**. The architecture consists of:

#### 1. **In-Browser Database (SQL.js)**
- SQLite database running entirely in browser via WebAssembly
- No server-side database - all data stored in localStorage
- Real-time reactive updates across components
- Complete SQL functionality with foreign keys and constraints

#### 2. **Multi-Role Authentication System**
- **Investors**: Browse traders, send investment contracts, monitor performance
- **Traders**: Accept contracts, execute trades with investor funds, earn profit share
- **Admins**: Platform management, user oversight, system monitoring
- Role-based navigation and access control throughout app

#### 3. **Partnership & Contract System**
- Investors choose traders and send investment contracts
- Smart contract-like terms with profit/loss sharing (45/35/20 split)
- Complete contract lifecycle: pending → active → completed
- Investment tracking and performance monitoring

#### 4. **Trading Engine with Profit Sharing**
- Dual trading modes: personal collateral vs investor funds
- Partnership trades use investor money, not trader collateral
- Automatic profit distribution: 45% investor, 35% trader, 20% platform
- Loss sharing: 50% investor, 50% trader
- Complete trade lifecycle with settlement and wallet updates

### Key Data Flow
1. **Contract Creation**: Investor → Trader (via partnerships table)
2. **Trade Execution**: Trader executes trades using investor funds
3. **Settlement**: Profits/losses automatically distributed per contract terms
4. **Monitoring**: Investors get watch-only access to their trader's performance

## Technology Stack

### Frontend
- **Next.js 15** with App Router and TypeScript
- **Tailwind CSS v4** with custom golden theme (#D4AF37 gold, #121212 charcoal)
- **Framer Motion** for animations and micro-interactions
- **Three.js + React Three Fiber** for 3D hero background
- **Recharts** for trading charts and data visualization

### Data Layer
- **sql.js** - SQLite compiled to WebAssembly
- **Browser localStorage** for persistence
- **UUID v4** for unique identifiers
- **Real-time reactivity** through React state management

### Core Libraries
- **@react-three/drei** & **@react-three/fiber** for 3D graphics
- **framer-motion** for animations
- **papaparse** for CSV handling (admin exports)
- **maath** for mathematical operations in 3D space

## Important Architecture Patterns

### Database Operations
- All database operations use **prepared statements** for security
- **No direct SQL strings** - all queries are parameterized
- **Transaction-like operations** for complex multi-table updates
- **Audit logging** for all critical operations

### Component Structure
```
src/
├── app/                    # Next.js App Router pages
│   ├── page.tsx           # Landing page with 3D hero
│   ├── platform/          # Trading platform (traders)
│   ├── investors/         # Investor dashboard & trader browsing
│   ├── traders/           # Contract management for traders
│   ├── admin/             # Platform administration
│   └── feedback/          # User feedback system
├── components/
│   ├── Hero3D.tsx         # 3D animated landing page
│   ├── Navbar.tsx         # Role-based navigation
│   └── trading/           # Trading interface components
└── lib/
    ├── database.ts        # SQLite database layer & schemas
    ├── auth.ts            # Authentication & role management
    └── trading-engine.ts  # Trading logic & profit sharing
```

### State Management Patterns
- **Auth state** propagated via custom subscription pattern
- **Database reactivity** through manual refresh calls after mutations
- **Modal state** managed locally with AnimatePresence for smooth transitions
- **Real-time updates** via periodic polling for demo market data

## Critical Business Logic

### Partnership System
- Investors can only have one active partnership per trader
- Contracts include investment amount and profit-sharing percentages
- All trades executed with partnership funds, not personal collateral
- Complete audit trail from contract → trade → settlement → payout

### Profit Distribution Algorithm
```typescript
// Profits: 45% investor, 35% trader, 20% platform
// Losses: 50% investor, 50% trader, platform keeps fees
if (pnl >= 0) {
  investorPayout = investment + (pnl * 0.45);
  traderPayout = pnl * 0.35;
  platformPayout = pnl * 0.20;
} else {
  investorPayout = investment - (Math.abs(pnl) * 0.5);
  traderPayout = -Math.abs(pnl) * 0.5;
  platformPayout = feeAmount;
}
```

### Demo Credentials
```
Admin:     admin@splitrust.local    / Admin!2025
Demo User: demo@splitrust.local     / DemoUser!2025  
Investor:  sarah@splitrust.local    / Investor!2025
Trader:    john@splitrust.local     / Trader!2025
```

## Development Guidelines

### Database Schema Changes
- Update interfaces in `database.ts` first
- Modify table creation in `createTables()` 
- Update seed data in `seedData()`
- Clear localStorage to force schema recreation

### Adding New Roles
- Update `User` interface role type
- Add role-specific nav items in `Navbar.tsx`
- Create role-based route protection
- Update `shouldShowItem()` logic for navigation

### Trading Features
- New trade types go in `trading-engine.ts`
- Profit sharing logic in `calculateProfitDistribution()`
- Settlement logic handles wallet updates automatically
- All trades automatically logged for audit purposes

## Security Considerations
- Demo only - no real funds or external API calls
- All authentication is client-side for demonstration
- SQL injection protection through prepared statements
- Role-based access control on all sensitive operations

## Performance Notes
- 3D graphics use dynamic imports to avoid SSR issues
- Database operations are synchronous (SQLite in-memory)
- Large datasets handled through pagination and limits
- Memory management for real-time price updates