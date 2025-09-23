import { supabase } from '../services/SupabaseClient';

async function main() {
  console.log('Checking Supabase connectivity...');
  try {
    const { data, error } = await supabase.from('users').select('id').limit(1);
    if (error) {
      console.error('Supabase query error:', error.message || error);
      process.exit(2);
    }

    console.log('Supabase OK. Sample rows:', data?.length || 0);
  } catch (e) {
    console.error('Unexpected error:', e);
    process.exit(3);
  }
}

main();
