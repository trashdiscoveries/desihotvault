import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const featured = [
  { id: '101', title: 'Dhurandhar', year: 2026, language: 'Hindi', quality: 'HDTC', format: 'HDTC', description: "As rival gangs close in, Hamza's mission spirals into a bloody war.", banner: 'https://picsum.photos/seed/hero1/1200/500', is_featured: true },
  { id: '102', title: 'Bhooth Bangla', year: 2026, language: 'Hindi', quality: '4K', format: 'WEB-DL', description: 'A supernatural comedy in a haunted mansion.', banner: 'https://picsum.photos/seed/hero2/1200/500', is_featured: true },
  { id: '103', title: 'FROM Season 4', year: 2026, language: 'Dual Audio', quality: '4K', format: 'WEB-DL', description: 'Residents of Fromville uncover terrifying new mysteries.', banner: 'https://picsum.photos/seed/hero3/1200/500', is_featured: true },
  { id: '104', title: 'Obsession', year: 2026, language: 'English', quality: 'HDTC', format: 'HDTC', description: 'Some desires come at a sinister price.', banner: 'https://picsum.photos/seed/hero4/1200/500', is_featured: true },
  { id: '105', title: 'Peddi', year: 2026, language: 'Multi Audio', quality: 'HDTC', format: 'HDTC', description: 'A villager unites his community through sports.', banner: 'https://picsum.photos/seed/hero5/1200/500', is_featured: true },
];

(async () => {
  try {
    console.log('Upserting featured movies into adult_series...');
    const { data, error } = await admin.from('adult_series').upsert(featured, { onConflict: ['id'] }).select();
    if (error) {
      console.error('Upsert error:', error);
      process.exit(1);
    }
    console.log('Upsert complete. Rows:', data?.length);
    process.exit(0);
  } catch (err) {
    console.error('Script error', err);
    process.exit(1);
  }
})();
