/**
 * Migrate auth.users + product-images bucket into the new Supabase project.
 * Uses OLD public storage URLs + NEW service role / DB password from .env.local
 */
require("dotenv").config({ path: ".env.local" });
const { createClient } = require("@supabase/supabase-js");
const { Client } = require("pg");

const NEW_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DB_PASSWORD = process.env.SUPABASE_DB_PASSWORD;
const OLD_URL = "https://xyooeardwkcheydfxwcr.supabase.co";
const ref = NEW_URL.replace("https://", "").split(".")[0];

const USERS = [
  {
    id: "4f17d595-98dc-4269-88fe-ad35feef757a",
    email: "ugadiharshavardhan@gmail.com",
    encrypted_password: "$2a$10$3tdVkRyQqP0T0oavQPUU8.5kAXYapy9x3EZwa.BeS.5Atd19EheR.",
    email_confirmed_at: "2026-07-10 06:17:55.64712+00",
    raw_app_meta_data: { provider: "email", providers: ["email"] },
    raw_user_meta_data: {
      sub: "4f17d595-98dc-4269-88fe-ad35feef757a",
      email: "ugadiharshavardhan@gmail.com",
      full_name: "ugadi harsha vardhan",
      auth_provider: "email",
      email_verified: true,
      phone_verified: false
    },
    created_at: "2026-07-09 06:01:31.983318+00",
    updated_at: "2026-07-10 16:06:27.850775+00",
    last_sign_in_at: "2026-07-10 07:16:14.125784+00",
    identity_id: "782988fb-e511-4723-be18-83812f67ac81"
  },
  {
    id: "f740dae4-5e3f-47c7-84f2-72a438b466bf",
    email: "ugadiharshavardhan99@gmail.com",
    encrypted_password: "$2a$10$prSlrKBR/mi6hM60zkP2DuaLTNk1UBW.fvwWbHo1jLeUwRfYuv.6u",
    email_confirmed_at: "2026-07-09 08:13:15.12764+00",
    raw_app_meta_data: { provider: "email", providers: ["email"] },
    raw_user_meta_data: {
      full_name: "ugadi harsha vardhan",
      auth_provider: "email",
      email_verified: true
    },
    created_at: "2026-07-09 08:13:15.122823+00",
    updated_at: "2026-07-10 05:32:22.128281+00",
    last_sign_in_at: "2026-07-09 19:02:40.343158+00",
    identity_id: "474e5ea3-4f2b-4b2c-b367-b6d2d1826123"
  },
  {
    id: "2d95a3d6-a9fd-4d93-9c97-d314bad9699e",
    email: "videshthota889@gmail.com",
    encrypted_password: "$2a$10$8teJ2JVXgjZTfSore1W5y.ED59GX2YTZJk74l4QDMEXP/X8J6npSi",
    email_confirmed_at: "2026-07-09 08:25:00.856212+00",
    raw_app_meta_data: { provider: "email", providers: ["email"] },
    raw_user_meta_data: {
      full_name: "Videsh Thota",
      auth_provider: "email",
      email_verified: true
    },
    created_at: "2026-07-09 08:25:00.817265+00",
    updated_at: "2026-07-10 16:48:48.226743+00",
    last_sign_in_at: "2026-07-10 06:51:21.935399+00",
    identity_id: "0509226b-7755-40ba-be4d-01cb8fd37ca4"
  },
  {
    id: "329debbe-2763-4d87-a033-da3b671c77ea",
    email: "manthenakarthikeya1@gmail.com",
    encrypted_password: "$2a$10$73LDYFDRa0jCUK1fH38e7.8ne3MhKC3/G796SCuvQSQxZDQbHEmCi",
    email_confirmed_at: "2026-07-09 10:20:29.25936+00",
    raw_app_meta_data: { provider: "email", providers: ["email"] },
    raw_user_meta_data: {
      full_name: "Karthik",
      auth_provider: "email",
      email_verified: true
    },
    created_at: "2026-07-09 10:20:29.229789+00",
    updated_at: "2026-07-10 09:55:50.490053+00",
    last_sign_in_at: "2026-07-09 10:20:32.085167+00",
    identity_id: "649921f5-d4ed-4c4c-a460-da0095d45c5e"
  },
  {
    id: "4aec019c-ff2a-4e04-87ec-3234c71cf16a",
    email: "sainandhu2406@gmail.com",
    encrypted_password: "$2a$10$bzXk84BhU0TGsnHTIEDMF.Ti548RVYgLVMHLdIvG8YjZ77/ZO2p1K",
    email_confirmed_at: "2026-07-10 12:21:50.665629+00",
    raw_app_meta_data: { provider: "email", providers: ["email"] },
    raw_user_meta_data: {
      full_name: "Sai Nandhu",
      auth_provider: "email",
      email_verified: true
    },
    created_at: "2026-07-09 10:32:29.511209+00",
    updated_at: "2026-07-10 12:21:53.397909+00",
    last_sign_in_at: "2026-07-10 12:21:53.360296+00",
    identity_id: "7ee351da-d3bf-4b71-adad-be5df7909c24"
  },
  {
    id: "fc0139cb-c9ba-485e-ba30-80bfd6a2df44",
    email: "theoh2026hyd@gmail.com",
    encrypted_password: "$2a$10$VMthoOqiSxsP6BgAYC301eVB7whaUtvfR6IAR.TzkU7q.E91N.Yja",
    email_confirmed_at: "2026-07-09 10:41:29.960853+00",
    raw_app_meta_data: { provider: "email", providers: ["email"] },
    raw_user_meta_data: {
      full_name: "The Oh!",
      auth_provider: "email",
      email_verified: true
    },
    created_at: "2026-07-09 10:41:29.940149+00",
    updated_at: "2026-07-10 11:07:28.092139+00",
    last_sign_in_at: "2026-07-10 08:02:37.810756+00",
    identity_id: "b09195e0-0654-49e7-9422-33944c728b56"
  },
  {
    id: "8b516717-7f99-4166-ab90-a5839c76381e",
    email: "h22831796@gmail.com",
    encrypted_password: "$2a$10$MHdEb0vvHnvZXZhuuxdanuEAAERje3MMvHDd.WAwt5hpm.9LsOzLW",
    email_confirmed_at: "2026-07-09 18:40:34.746837+00",
    raw_app_meta_data: { provider: "email", providers: ["email"] },
    raw_user_meta_data: {
      full_name: "Harsha",
      auth_provider: "email",
      email_verified: true
    },
    created_at: "2026-07-09 18:40:34.713769+00",
    updated_at: "2026-07-09 18:40:37.588276+00",
    last_sign_in_at: "2026-07-09 18:40:37.575015+00",
    identity_id: "039579ac-0c0a-4913-ac39-abda3173a739"
  },
  {
    id: "1e5a74a3-0f09-46ab-ade8-774dfd1069dd",
    email: "madhusethusagar576@gmail.com",
    encrypted_password: "$2a$10$vXqKrpMJmf2/HyJiX8V9U./7xRbLBIb9JsOYSfljZ9e4uWm1itBfO",
    email_confirmed_at: "2026-07-09 18:42:28.00814+00",
    raw_app_meta_data: { provider: "email", providers: ["email"] },
    raw_user_meta_data: {
      full_name: "Madhu",
      auth_provider: "email",
      email_verified: true
    },
    created_at: "2026-07-09 18:42:27.993042+00",
    updated_at: "2026-07-09 19:01:19.439849+00",
    last_sign_in_at: "2026-07-09 19:01:19.431304+00",
    identity_id: "b8e873d2-b7be-47a4-9914-c3108b8fe0ab"
  },
  {
    id: "9e702b61-36bf-4b25-9a57-0909c4ceca34",
    email: "ugadiharsha@gmail.com",
    encrypted_password: "$2a$10$Gn88WHW9cpxXg9kTTxLgDecOmBUb5R8kxn4WgtP0oB4/.uJqqwtre",
    email_confirmed_at: "2026-07-09 18:43:46.974934+00",
    raw_app_meta_data: { provider: "email", providers: ["email"] },
    raw_user_meta_data: {
      full_name: "U. HARSHA VARDHAN",
      auth_provider: "google",
      email_verified: true
    },
    created_at: "2026-07-09 18:43:46.969034+00",
    updated_at: "2026-07-09 18:43:48.197322+00",
    last_sign_in_at: "2026-07-09 18:43:48.193702+00",
    identity_id: "2128e625-3f8c-4364-b0ff-10a2dedd8f73"
  },
  {
    id: "44596a51-06a7-4643-9a31-79faa6e6a0e7",
    email: "pooloo@gmail.com",
    encrypted_password: "$2a$10$EeDrhFbzbiIxPcVqHuIx1e.Anj1EUfdkazHXfzQIwFJ6DbkkgnbPW",
    email_confirmed_at: "2026-07-09 18:58:45.671122+00",
    raw_app_meta_data: { provider: "email", providers: ["email"] },
    raw_user_meta_data: {
      full_name: "Praveen",
      auth_provider: "email",
      email_verified: true
    },
    created_at: "2026-07-09 18:58:45.653814+00",
    updated_at: "2026-07-09 18:58:47.529408+00",
    last_sign_in_at: "2026-07-09 18:58:47.518762+00",
    identity_id: "f35fbf93-a9a3-453d-8d31-2a595e836a42"
  }
];

const STORAGE_FILES = [
  "products/0268c5a6-b1e0-4dce-aba3-d515779cb2e5.png",
  "products/07c89c3f-a151-42a7-962b-2b99c21f76bd.jpg",
  "products/30ad3354-196a-4dcc-b05a-f413d5f66877.jpg",
  "products/4a3adb10-9ea4-4dd1-81c2-5352811a7f4f.jpg",
  "products/4d86d0bf-4c01-4fc7-ac0b-f71a58f8ae66.png",
  "products/662ec380-f7aa-4255-84a9-b930b61df315.jpg",
  "products/73dd7da3-3412-45cf-9807-556833944bd4.webp",
  "products/7c7c265e-4796-41c1-82ba-a96a63fff5a5.jpg",
  "products/841716bb-729b-4344-a196-35f7e8c8673b.jpg",
  "products/89a4e982-6931-405a-8379-7a343a23205d.webp",
  "products/89a7767e-ffda-4ccd-b754-dcc9191b807e.jpg",
  "products/9b5be636-a9e2-4f90-8d3a-a1ef1e83ba46.webp",
  "products/c661a575-627e-45e3-b721-0d0beab81c5c.jpeg",
  "products/d2b07db0-ad97-46dc-b698-62e8d560ca06.jpg",
  "products/ee1a7325-f0b6-4064-937d-842de1ec2d7c.jpg",
  "products/fecbef15-e7b9-48c3-acd8-e750d72d25e6.png"
];

async function connectPg() {
  const password = encodeURIComponent(DB_PASSWORD);
  const cs = `postgresql://postgres.${ref}:${password}@aws-1-ap-northeast-2.pooler.supabase.com:6543/postgres`;
  const client = new Client({
    connectionString: cs,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();
  return client;
}

async function migrateAuth(client) {
  console.log("Migrating auth.users...");
  const { rows: instances } = await client.query(
    "SELECT id FROM auth.instances LIMIT 1"
  );
  const instanceId = instances[0]?.id || "00000000-0000-0000-0000-000000000000";

  for (const user of USERS) {
    await client.query(
      `INSERT INTO auth.users (
        id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change,
        last_sign_in_at, is_sso_user
      ) VALUES (
        $1, $2, 'authenticated', 'authenticated', $3, $4, $5,
        $6::jsonb, $7::jsonb, $8, $9,
        '', '', '', '',
        $10, false
      )
      ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        encrypted_password = EXCLUDED.encrypted_password,
        email_confirmed_at = EXCLUDED.email_confirmed_at,
        raw_app_meta_data = EXCLUDED.raw_app_meta_data,
        raw_user_meta_data = EXCLUDED.raw_user_meta_data,
        updated_at = EXCLUDED.updated_at,
        last_sign_in_at = EXCLUDED.last_sign_in_at`,
      [
        user.id,
        instanceId,
        user.email,
        user.encrypted_password,
        user.email_confirmed_at,
        JSON.stringify(user.raw_app_meta_data),
        JSON.stringify(user.raw_user_meta_data),
        user.created_at,
        user.updated_at,
        user.last_sign_in_at
      ]
    );

    await client.query(
      `INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
      ) VALUES (
        $1::uuid, $2::uuid, $3::jsonb, 'email', $4::text, $5::timestamptz, $6::timestamptz, $7::timestamptz
      )
      ON CONFLICT (id) DO NOTHING`,
      [
        user.identity_id,
        user.id,
        JSON.stringify({
          sub: user.id,
          email: user.email,
          email_verified: true,
          phone_verified: false
        }),
        user.id,
        user.last_sign_in_at,
        user.created_at,
        user.updated_at
      ]
    );
    console.log("  user", user.email);
  }

  // Re-link user_details.user_id by email
  await client.query(`
    UPDATE user_details ud
    SET user_id = u.id
    FROM auth.users u
    WHERE lower(ud.email) = lower(u.email)
  `);
  console.log("Linked user_details.user_id by email");
}

async function migrateStorage(supabase) {
  console.log("Creating product-images bucket...");
  const { error: bucketError } = await supabase.storage.createBucket("product-images", {
    public: true,
    fileSizeLimit: 5242880,
    allowedMimeTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp"]
  });
  if (bucketError && !/already exists/i.test(bucketError.message)) {
    // try update
    await supabase.storage.updateBucket("product-images", {
      public: true,
      fileSizeLimit: 5242880,
      allowedMimeTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp"]
    });
  }

  let copied = 0;
  for (const path of STORAGE_FILES) {
    const oldUrl = `${OLD_URL}/storage/v1/object/public/product-images/${path}`;
    try {
      const res = await fetch(oldUrl);
      if (!res.ok) {
        console.log("  skip missing", path, res.status);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const contentType = res.headers.get("content-type") || "application/octet-stream";
      const { error } = await supabase.storage.from("product-images").upload(path, buf, {
        contentType,
        upsert: true
      });
      if (error) {
        console.log("  upload fail", path, error.message);
      } else {
        copied += 1;
        console.log("  copied", path);
      }
    } catch (err) {
      console.log("  error", path, err.message);
    }
  }
  console.log(`Copied ${copied}/${STORAGE_FILES.length} files`);

  // Rewrite image URLs in products / upcoming_items
  const { data: products } = await supabase.from("products").select("id, image");
  for (const p of products || []) {
    if (p.image && String(p.image).includes("xyooeardwkcheydfxwcr.supabase.co")) {
      const next = String(p.image).replace(
        "https://xyooeardwkcheydfxwcr.supabase.co",
        NEW_URL
      );
      await supabase.from("products").update({ image: next }).eq("id", p.id);
    }
  }
  const { data: upcoming } = await supabase.from("upcoming_items").select("id, image");
  for (const item of upcoming || []) {
    if (item.image && String(item.image).includes("xyooeardwkcheydfxwcr.supabase.co")) {
      const next = String(item.image).replace(
        "https://xyooeardwkcheydfxwcr.supabase.co",
        NEW_URL
      );
      await supabase.from("upcoming_items").update({ image: next }).eq("id", item.id);
    }
  }
  console.log("Updated image URLs to new project");
}

async function main() {
  if (!NEW_URL || !SERVICE_KEY || !DB_PASSWORD) {
    throw new Error("Missing NEW_URL / SERVICE_KEY / SUPABASE_DB_PASSWORD");
  }
  const client = await connectPg();
  await migrateAuth(client);
  await client.end();

  const supabase = createClient(NEW_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  await migrateStorage(supabase);

  const { data: users } = await supabase.auth.admin.listUsers({ perPage: 100 });
  console.log("\nAuth users on new project:", users?.users?.length || 0);
  const { data: files } = await supabase.storage.from("product-images").list("products");
  console.log("Storage files in products/:", files?.length || 0);
  console.log("\nDone.");
}

main().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});
