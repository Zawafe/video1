
import PageHeader from "../components/ui/PageHeader";
import { ArrowLeft, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createProduct,
  getAdminCategories,
  getAdminProducts,
  updateProduct,
} from "../lib/adminProducts";
import type { Category, Product, ProductStatus } from "../types";

type FormState = {
  name: string;
  description: string;
  categoryId: string;
  price: string;
  oldPrice: string;
  stock: string;
  sku: string;
  imageUrl: string;
  unit: string;
  status: ProductStatus;
  featured: boolean;
};

const emptyForm: FormState = {
  name: "",
  description: "",
  categoryId: "",
  price: "",
  oldPrice: "",
  stock: "0",
  sku: "",
  imageUrl: "",
  unit: "",
  status: "active",
  featured: false,
};

function toFormState(product: Product): FormState {
  return {
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    price: String(product.price),
    oldPrice: product.oldPrice == null ? "" : String(product.oldPrice),
    stock: String(product.stock),
    sku: product.sku,
    imageUrl: product.imageUrl ?? "",
    unit: product.unit ?? "",
    status: product.status,
    featured: product.featured,
  };
}

export default function ProductForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const editing = Boolean(id && id !== "new");

  const [form, setForm] = useState<FormState>(emptyForm);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function update<K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  useEffect(() => {
    let cancelled = false;

    async function initialise() {
      setLoading(true);
      setError("");

      try {
        const categoryResults = await getAdminCategories();
        let product: Product | undefined;

        if (editing && id) {
          const productResults = await getAdminProducts();
          product = productResults.find((item) => item.id === id);

          if (!product) {
            throw new Error("Product not found.");
          }
        }

        if (!cancelled) {
          setCategories(categoryResults);
          setForm(product ? toFormState(product) : emptyForm);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load the form.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void initialise();

    return () => {
      cancelled = true;
    };
  }, [editing, id]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const price = Number(form.price);
    const stock = Number(form.stock);
    const oldPrice = form.oldPrice.trim() ? Number(form.oldPrice) : null;

    if (!form.name.trim()) {
      setError("Enter a product name.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a valid, non-negative price.");
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a non-negative whole number.");
      return;
    }

    if (
      oldPrice !== null &&
      (!Number.isFinite(oldPrice) || oldPrice < 0)
    ) {
      setError("Enter a valid old price or leave it empty.");
      return;
    }

    if (form.imageUrl.trim()) {
      try {
        const url = new URL(form.imageUrl.trim());
        if (url.protocol !== "https:" && url.protocol !== "http:") {
          throw new Error();
        }
      } catch {
        setError("Enter a valid HTTP or HTTPS image URL.");
        return;
      }
    }

    setSaving(true);

    try {
      const input = {
        name: form.name,
        description: form.description,
        categoryId: form.categoryId,
        price,
        oldPrice,
        stock,
        sku: form.sku,
        imageUrl: form.imageUrl,
        unit: form.unit,
        status: form.status,
        featured: form.featured,
      };

      if (editing && id) {
        await updateProduct(id, input);
      } else {
        await createProduct(input);
      }

      navigate("/products");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save the product.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <section className="panel">Loading product...</section>;
  }

  return (
    <>
      <button className="back" onClick={() => navigate("/products")}>
        <ArrowLeft size={15} /> Back to products
      </button>

      <PageHeader
        title={editing ? "Edit product" : "Add product"}
        description={
          editing ? "Update this product." : "Create a new product for your store."
        }
      />

      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <fieldset disabled={saving} className="product-form-fields">
          <div className="form-grid">
            <section className="form-card">
              <h2>Product information</h2>

              <label>
                Name
                <input
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  rows={5}
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                />
              </label>

              <div className="two">
                <label>
                  Category
                  <select
                    value={form.categoryId}
                    onChange={(e) => update("categoryId", e.target.value)}
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  SKU
                  <input
                    value={form.sku}
                    onChange={(e) => update("sku", e.target.value)}
                  />
                </label>
              </div>

              <label>
                Unit (e.g. Pack, Bottle, Carton)
                <input
                  value={form.unit}
                  onChange={(e) => update("unit", e.target.value)}
                />
              </label>
            </section>

            <section className="form-card">
              <h2>Pricing & inventory</h2>

              <div className="two">
                <label>
                  Price (₦)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => update("price", e.target.value)}
                    required
                  />
                </label>

                <label>
                  Old price (₦)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.oldPrice}
                    onChange={(e) => update("oldPrice", e.target.value)}
                  />
                </label>
              </div>

              <label>
                Stock
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(e) => update("stock", e.target.value)}
                  required
                />
              </label>

              <label>
                Status
                <select
                  value={form.status}
                  onChange={(e) =>
                    update("status", e.target.value as ProductStatus)
                  }
                >
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="out_of_stock">Out of stock</option>
                </select>
              </label>

              <label className="check">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => update("featured", e.target.checked)}
                />
                Featured product
              </label>
            </section>

            <section className="form-card">
              <h2>Product image</h2>
              <label>
                Image URL
                <input
                  type="url"
                  placeholder="https://example.com/product.jpg"
                  value={form.imageUrl}
                  onChange={(e) => update("imageUrl", e.target.value)}
                />
              </label>

              {form.imageUrl && (
                <img
                  src={form.imageUrl}
                  alt="Product preview"
                  style={{
                    width: "100%",
                    maxWidth: 240,
                    maxHeight: 200,
                    objectFit: "contain",
                    marginTop: 12,
                  }}
                />
              )}
            </section>
          </div>
        </fieldset>

        <div className="actions">
          <button
            type="button"
            className="secondary"
            onClick={() => navigate("/products")}
            disabled={saving}
          >
            Cancel
          </button>

          <button className="primary" type="submit" disabled={saving}>
            <Save size={16} />
            {saving ? "Saving..." : "Save product"}
          </button>
        </div>
      </form>
    </>
  );
}
