import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing env');
const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

(async ()=>{
  const { data, error } = await admin.from('adult_series').select('*').in('id', ['101','102','103','104','105']);
  if(error) { console.error('error', error); process.exit(1); }
  console.log('rows:', data?.length);
  console.log(data);
})();
