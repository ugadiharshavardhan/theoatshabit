import { createClient } from "@supabase/supabase-js";
const supabase = createClient(
  "https://kayfumqctqnwjafgxoau.supabase.co",
  "sb_secret_Fz-ugN00GCgfOS7ga_G36A_SLh2EAEt"
);

async function run() {
  const categoryId = 39;

  const productsToInsert = [
    {
      category_id: categoryId,
      name: "Classic Fruit Oats Base",
      price: 150,
      description: "Our signature blend of rolled oats perfect for fruity creations.",
      in_stock: true,
      quantity: 100,
      calories: 300
    },
    {
      category_id: categoryId,
      name: "High Protein Chocolate Oats Base",
      price: 180,
      description: "Rich chocolate infused oats with an extra kick of plant protein.",
      in_stock: true,
      quantity: 100,
      calories: 350
    }
  ];

  const { data: products, error: prodError } = await supabase
    .from("products")
    .insert(productsToInsert)
    .select();

  if (prodError) {
    console.error("Error creating products:", prodError);
    return;
  }
  console.log("Created products:", products.length);
}

run();
