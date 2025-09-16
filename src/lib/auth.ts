import { db, User } from './database';

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export const DEMO_CREDENTIALS = {
  admin: { email: 'admin@splitrust.local', password: 'Admin!2025' },
  demo: { email: 'demo@splitrust.local', password: 'DemoUser!2025' },
  investor: { email: 'sarah@splitrust.local', password: 'Investor!2025' },
  trader: { email: 'john@splitrust.local', password: 'Trader!2025' },
};

export type UserRole = 'admin' | 'trader' | 'investor';

export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

class AuthManager {
  private currentUser: User | null = null;
  private listeners: ((user: User | null) => void)[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      // Try to restore session from localStorage
      const storedUser = localStorage.getItem('splitrust_user');
      if (storedUser) {
        try {
          this.currentUser = JSON.parse(storedUser);
        } catch (error) {
          console.error('Failed to parse stored user:', error);
          localStorage.removeItem('splitrust_user');
        }
      }
    }
  }

  async createUser(userData: CreateUserData): Promise<{ success: boolean; error?: string; user?: User }> {
    try {
      // Check if user already exists
      const existingUser = await db.getUserByEmail(userData.email);
      if (existingUser) {
        return { success: false, error: 'User already exists' };
      }

      // Create new user
      const newUser = await db.createUser({
        name: userData.name,
        email: userData.email,
        password: userData.password,
        role: userData.role
      });

      // Create initial wallets for the user
      await db.createInitialWallets(newUser.id, userData.role);

      await db.addLog('info', 'New user created', JSON.stringify({ userId: newUser.id, email: userData.email, role: userData.role }));

      return { success: true, user: newUser };
    } catch (error) {
      console.error('User creation error:', error);
      return { success: false, error: 'Failed to create user' };
    }
  }

  async login(email: string, password: string): Promise<{ success: boolean; error?: string; user?: User }> {
    try {
      // Get user from database first
      const user = await db.getUserByEmail(email);
      if (!user) {
        return { success: false, error: 'User not found' };
      }

      // Check if it's a demo account with hardcoded credentials
      const validDemoCredentials = Object.values(DEMO_CREDENTIALS).find(
        cred => cred.email === email && cred.password === password
      );

      // Check if it's a custom user with stored password
      const hasStoredPassword = (user as any).password_hash;
      const validCustomCredentials = hasStoredPassword && (user as any).password_hash === password;

      if (!validDemoCredentials && !validCustomCredentials) {
        return { success: false, error: 'Invalid credentials' };
      }

      // Set current user
      this.currentUser = user;
      
      // Store in localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('splitrust_user', JSON.stringify(user));
      }

      // Notify listeners
      this.notifyListeners();

      await db.addLog('info', 'User logged in', JSON.stringify({ userId: user.id, email: user.email }));

      return { success: true, user };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Login failed' };
    }
  }

  async logout() {
    this.currentUser = null;
    
    if (typeof window !== 'undefined') {
      localStorage.removeItem('splitrust_user');
    }

    this.notifyListeners();
    await db.addLog('info', 'User logged out', '');
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  isAuthenticated(): boolean {
    return this.currentUser !== null;
  }

  isAdmin(): boolean {
    return this.currentUser?.role === 'admin';
  }

  subscribe(listener: (user: User | null) => void): () => void {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.currentUser));
  }
}

export const auth = new AuthManager();