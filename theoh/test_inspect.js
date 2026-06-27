const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function inspect() {
  // Let's try fetching from information_schema or pg_catalog tables via Postgrest
  // Postgrest allows reading tables/views if they are in the exposed schema.
  // Sometimes, people create a view or we can access pg_catalog if RLS is bypassed.
  const tables = ['pg_proc', 'pg_namespace', 'pg_class', 'pg_tables'];
  for (const t of tables) {
    const { data, error } = await supabase.from(t).select('*').limit(5);
    console.log(`Table ${t} access:`, { hasData: !!data, error: error ? error.message : null });
  }
}

inspect();
