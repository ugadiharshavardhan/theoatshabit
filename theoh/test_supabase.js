const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkTable() {
  const { data, error } = await supabase.from('products').select('*, product_addons(*)').limit(1);
  if (error) {
    console.error('Error fetching products:', error);
  } else {
    console.log('Success fetching products:', data);
  }
}

checkTable();
