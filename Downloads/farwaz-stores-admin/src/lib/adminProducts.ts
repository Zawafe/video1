
import { supabase } from "./supabase";
import type { Category, Product, ProductStatus } from "../types";

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string | null;
  price: number | string;
  old_price: number | string | null;
  stock: number;
  sku: string | null;
  image_url: string | null;
  unit: string | null;
  status: ProductStatus;
  featured: boolean;
  popular: boolean;
  created_at: string;
  updated_at: string;
  categories: { name: string } | { name: string }[] | null;
};

type ProductInput = {
  name: string;
  description: string;
  categoryId: string;
  price: number;
  oldPrice?: number | null;
  stock: number;
  sku: string;
  imageUrl?: string;
  unit?: string;
  status: ProductStatus;
  featured: boolean;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function mapProduct(row: ProductRow): Product {
  const category = Array.isArray(row.categories)
    ? row.categories[0]
    : row.categories;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? "",
    categoryId: row.category_id ?? "",
    categoryName: category?.name ?? "Uncategorized",
    price: Number(row.price),
    stock: row.stock,
    sku: row.sku ?? "",
    ...(row.image_url ? { imageUrl: row.image_url } : {}),
    status: row.status,
    featured: row.featured,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const productSelect = `
  id, name, slug, description, category_id, price, old_price,
  stock, sku, image_url, unit, status, featured, popular,
  created_at, updated_at, categories(name)
`;

export async function getAdminProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select(productSelect)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return ((data ?? []) as unknown as ProductRow[]).map(mapProduct);
}

export async function getAdminCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, description, created_at")
    .order("name");

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    productCount: 0,
    createdAt: row.created_at,
  }));
}

export async function createProduct(input: ProductInput): Promise<void> {
  const payload = {
    name: input.name.trim(),
    slug: slugify(input.name),
    description: input.description.trim(),
    category_id: input.categoryId || null,
    price: input.price,
    old_price: input.oldPrice ?? null,
    stock: input.stock,
    sku: input.sku.trim() || null,
    image_url: input.imageUrl?.trim() || null,
    unit: input.unit?.trim() || null,
    status: input.status,
    featured: input.featured,
  };

  const { error } = await supabase.from("products").insert(payload);

  if (error) throw new Error(error.message);
}

export async function updateProduct(
  id: string,
  input: ProductInput,
): Promise<void> {
  const payload = {
    name: input.name.trim(),
    slug: slugify(input.name),
    description: input.description.trim(),
    category_id: input.categoryId || null,
    price: input.price,
    old_price: input.oldPrice ?? null,
    stock: input.stock,
    sku: input.sku.trim() || null,
    image_url: input.imageUrl?.trim() || null,
    unit: input.unit?.trim() || null,
    status: input.status,
    featured: input.featured,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("products")
    .update(payload)
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase.from("products").delete().eq("id", id);

  if (error) throw new Error(error.message);
}
