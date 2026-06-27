const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testRpc() {
  // Let's try calling some common RPC names
  const rpcs = ['exec_sql', 'execute_sql', 'run_sql', 'sql'];
  for (const rpc of rpcs) {
    try {
      const { data, error } = await supabase.rpc(rpc, { sql_query: 'SELECT 1;' });
      console.log(`RPC ${rpc} response:`, { data, error });
    } catch (e) {
      console.log(`RPC ${rpc} catch:`, e.message);
    }
  }
}

testRpc();
