
import { Plus, Search, Trash2, Edit3 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import { deleteProduct, getAdminProducts } from "../lib/adminProducts";
import type { Product } from "../types";

export default function Products() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      setProducts(await getAdminProducts());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load products.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  const filteredProducts = useMemo(
    () =>
      products.filter((item) =>
        `${item.name} ${item.sku}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase()),
      ),
    [products, searchQuery],
  );

  async function handleDelete(product: Product) {
    if (!window.confirm(`Permanently delete ${product.name}?`)) return;

    setDeletingId(product.id);
    setError("");

    try {
      await deleteProduct(product.id);
      setProducts((current) =>
        current.filter((item) => item.id !== product.id),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete product.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Products"
        description="Add, edit and manage everything in your store."
        action={
          <button
            className="primary"
            onClick={() => navigate("/products/new")}
          >
            <Plus size={16} /> Add product
          </button>
        }
      />

      <section className="panel">
        <div className="filters">
          <div className="search">
            <Search size={16} />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search products..."
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="error-message">
            {error}
          </p>
        )}

        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>Loading products...</td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    {searchQuery
                      ? "No products match your search."
                      : "No products found."}
                  </td>
                </tr>
              ) : (
                filteredProducts.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <b>{item.name}</b>
                      <small>{item.sku || "No SKU"}</small>
                    </td>
                    <td>{item.categoryName}</td>
                    <td>₦{item.price.toLocaleString()}</td>
                    <td>{item.stock}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      <button
                        className="icon"
                        aria-label={`Edit ${item.name}`}
                        onClick={() =>
                          navigate(`/products/${item.id}/edit`)
                        }
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        className="icon danger"
                        aria-label={`Delete ${item.name}`}
                        disabled={deletingId === item.id}
                        onClick={() => void handleDelete(item)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
