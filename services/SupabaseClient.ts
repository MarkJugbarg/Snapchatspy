import { createClient, SupabaseClient } from '@supabase/supabase-js';

import Constants from 'expo-constants';

// Prefer environment variables injected at build time, then Expo constants (app.config), then fallbacks
const expoEnv = (Constants && (Constants.manifest?.extra || (Constants.expoConfig && Constants.expoConfig.extra))) || {};
const SUPABASE_URL = process.env.SUPABASE_URL || (expoEnv.SUPABASE_URL as string) || 'https://placeholder.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || (expoEnv.SUPABASE_ANON_KEY as string) || 'placeholder-key';

// Check if we have valid Supabase credentials
const isValidSupabaseConfig = SUPABASE_URL !== 'https://placeholder.supabase.co' && SUPABASE_ANON_KEY !== 'placeholder-key';

// Create client with fallback values to prevent build errors
export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Export a flag to check if Supabase is properly configured
export const isSupabaseConfigured = isValidSupabaseConfig;

export default supabase;
