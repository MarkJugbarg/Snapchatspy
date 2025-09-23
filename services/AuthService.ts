import { supabase, isSupabaseConfigured } from './SupabaseClient';

export interface User {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatar?: string;
  bio?: string;
  snapScore: number;
  friendsCount: number;
  streaksCount: number;
  createdAt: number;
  lastActive: number;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  isLoading: boolean;
}

class AuthService {
  private currentUser: User | null = null;
  private listeners: ((state: AuthState) => void)[] = [];

  async initialize() {
    // If Supabase is not configured, create a demo user for demo purposes
    if (!isSupabaseConfigured) {
      const demoUser: User = {
        id: 'demo-user',
        username: 'demo_user',
        email: 'demo@example.com',
        displayName: 'Demo User',
        avatar: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=400',
        bio: 'This is a demo user',
        snapScore: 2847,
        friendsCount: 156,
        streaksCount: 12,
        createdAt: Date.now(),
        lastActive: Date.now(),
      };
      this.currentUser = demoUser;
      this.notifyListeners({ isAuthenticated: true, user: demoUser, isLoading: false });
      return;
    }

    try {
      const { data } = await supabase.auth.getUser();
      const user = data?.user || null;
      if (user) {
        const profile = await this.getUserProfile(user.id);
        if (profile) {
          this.currentUser = profile;
          this.notifyListeners({ isAuthenticated: true, user: profile, isLoading: false });
          return;
        }
      }
    } catch (e) {
      // ignore
    }

    this.notifyListeners({ isAuthenticated: false, user: null, isLoading: false });
  }

  private async getUserProfile(userId: string): Promise<User | null> {
    const { data, error } = await supabase.from('users').select('*').eq('id', userId).single();
    if (error || !data) return null;

    return {
      id: data.id,
      username: data.username,
      email: data.email,
      displayName: data.display_name || data.displayName,
      avatar: data.avatar,
      bio: data.bio,
      snapScore: data.snap_score || 0,
      friendsCount: data.friends_count || 0,
      streaksCount: data.streaks_count || 0,
      createdAt: new Date(data.created_at).getTime(),
      lastActive: new Date(data.last_active || data.created_at).getTime(),
    };
  }

  async register(userData: {
    username: string;
    email: string;
    displayName: string;
    password: string;
  }): Promise<{ success: boolean; error?: string; user?: User }> {
    if (!isSupabaseConfigured) {
      return { success: false, error: 'Demo mode: Registration not available' };
    }

    try {
      const { data, error } = await supabase.auth.signUp({ email: userData.email, password: userData.password });
      if (error || !data.user) return { success: false, error: error?.message };

      const userId = data.user.id;
      const now = new Date().toISOString();
      const { error: insertError } = await supabase.from('users').insert([{ id: userId, username: userData.username, email: userData.email, display_name: userData.displayName, created_at: now, last_active: now }]);
      if (insertError) return { success: false, error: insertError.message };

      const profile = await this.getUserProfile(userId);
      this.currentUser = profile;
      this.notifyListeners({ isAuthenticated: true, user: profile, isLoading: false });
      return { success: true, user: profile || undefined };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async login(identifier: string, password: string): Promise<{ success: boolean; error?: string; user?: User }> {
    if (!isSupabaseConfigured) {
      return { success: false, error: 'Demo mode: Login not available' };
    }

    try {
      const attempt = await supabase.auth.signInWithPassword({ email: identifier, password });
      if (attempt.error) {
        // try by username
        const { data: rows, error: qErr } = await supabase.from('users').select('email').ilike('username', identifier).limit(1).single();
        if (qErr || !rows?.email) return { success: false, error: attempt.error.message };

        const retry = await supabase.auth.signInWithPassword({ email: rows.email, password });
        if (retry.error || !retry.data.user) return { success: false, error: retry.error?.message || 'Login failed' };

        const profile = await this.getUserProfile(retry.data.user.id);
        this.currentUser = profile;
        this.notifyListeners({ isAuthenticated: true, user: profile, isLoading: false });
        return { success: true, user: profile || undefined };
      }

      if (!attempt.data.user) return { success: false, error: 'Login failed' };
      const profile = await this.getUserProfile(attempt.data.user.id);
      this.currentUser = profile;
      this.notifyListeners({ isAuthenticated: true, user: profile, isLoading: false });
      return { success: true, user: profile || undefined };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async logout(): Promise<void> {
    await supabase.auth.signOut();
    this.currentUser = null;
    this.notifyListeners({ isAuthenticated: false, user: null, isLoading: false });
  }

  async updateProfile(updates: Partial<User>): Promise<{ success: boolean; error?: string }> {
    if (!this.currentUser) return { success: false, error: 'Not authenticated' };
    try {
      const payload: any = {};
      if (updates.displayName !== undefined) payload.display_name = updates.displayName;
      if (updates.avatar !== undefined) payload.avatar = updates.avatar;
      if (updates.bio !== undefined) payload.bio = updates.bio;

      await supabase.from('users').update(payload).eq('id', this.currentUser.id);
      const profile = await this.getUserProfile(this.currentUser.id);
      this.currentUser = profile;
      this.notifyListeners({ isAuthenticated: true, user: this.currentUser, isLoading: false });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async updateSnapScore(increment: number): Promise<void> {
    if (!this.currentUser) return;
    try {
      await supabase.rpc('increment_snap_score', { user_id: this.currentUser.id, increment });
    } catch (error) {
      // fallback
      const { data: row } = await supabase.from('users').select('snap_score').eq('id', this.currentUser.id).single();
      const newScore = (row?.snap_score || 0) + increment;
      await supabase.from('users').update({ snap_score: newScore }).eq('id', this.currentUser.id);
    }
  }

  subscribe(listener: (state: AuthState) => void): () => void {
    this.listeners.push(listener);
    return () => { this.listeners = this.listeners.filter(l => l !== listener); };
  }

  private notifyListeners(state: AuthState) {
    this.listeners.forEach(listener => listener(state));
  }

  getCurrentUser(): User | null { return this.currentUser; }
  isAuthenticated(): boolean { return this.currentUser !== null; }
}

export const authService = new AuthService();
