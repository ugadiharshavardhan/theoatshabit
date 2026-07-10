require("dotenv").config({ path: ".env.local" });
const { Client } = require("pg");

const ref = "kayfumqctqnwjafgxoau";
const pw = encodeURIComponent(process.env.SUPABASE_DB_PASSWORD);

(async () => {
  const c = new Client({
    connectionString: `postgresql://postgres.${ref}:${pw}@aws-1-ap-northeast-2.pooler.supabase.com:6543/postgres`,
    ssl: { rejectUnauthorized: false }
  });
  await c.connect();
  await c.query(`
    DO $$ BEGIN
      CREATE POLICY "Public read product images"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'product-images');
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
  `);
  await c.query(`
    DO $$ BEGIN
      CREATE POLICY "Authenticated upload product images"
      ON storage.objects FOR INSERT
      WITH CHECK (bucket_id = 'product-images');
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
  `);
  await c.query(`
    DO $$ BEGIN
      CREATE POLICY "Authenticated update product images"
      ON storage.objects FOR UPDATE
      USING (bucket_id = 'product-images');
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
  `);
  console.log("storage policies ok");
  await c.end();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
