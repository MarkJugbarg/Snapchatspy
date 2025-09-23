import { createClient, SupabaseClient } from '@supabase/supabase-js';

import Constants from 'expo-constants';

// Prefer environment variables injected at build time, then Expo constants (app.config), then fallbacks
const expoEnv = (Constants && (Constants.manifest?.extra || (Constants.expoConfig && Constants.expoConfig.extra))) || {};
const SUPABASE_URL = process.env.SUPABASE_URL || (expoEnv.SUPABASE_URL as string) || '<REPLACE_WITH_YOUR_SUPABASE_URL>';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || (expoEnv.SUPABASE_ANON_KEY as string) || '<REPLACE_WITH_YOUR_SUPABASE_ANON_KEY>';

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export default supabase;
