import { createClient } from '@supabase/supabase-js';

// Supabase Configuration Credentials
const supabaseUrl = 'https://jqtsqhezviyigudggjyb.supabase.co';
const supabaseAnonKey = 'sb_publishable_JbBMTMKa1LjRRUkfKj3e2Q_PtX3GUsP';

// Initialize and Export the Supabase Client Instance
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
