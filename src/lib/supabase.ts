// The connection to the real server. Without keys in .env this is null and the app runs on sample data.
import 'expo-sqlite/localStorage/install'; // gives phones the same small storage that browsers have
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

export const supabase = url && key
  ? createClient(url, key, { auth: { storage: localStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : null;

/** True when people sign in with real accounts, false in the sample app. */
export const REAL = !!supabase;

// Phones pause apps in the background, so only refresh the login while the app is open.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => { if (s === 'active') supabase.auth.startAutoRefresh(); else supabase.auth.stopAutoRefresh(); });
}
