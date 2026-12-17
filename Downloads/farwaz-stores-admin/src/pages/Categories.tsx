import { useState, useEffect, useCallback, FormEvent } from "react";
import { Plus, Trash2, Pencil, X, Save, Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import PageHeader from "../components/ui/PageHeader";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  productCount: number;
}

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Clear feedback messages when user interacts
  const clearStatus = () => {
    setError(null);
    setSuccess(null);
  };

  const loadCategories = useCallback(async () => {
    setLoading(true);

    try {
      // Fetch categories
      const { data: categoryData, error: categoryError } = await supabase
        .from("categories")
        .select("id, name, slug, description, is_active")
        .order("name");

      if (categoryError) throw categoryError;

      // Fetch product count grouped by category_id
      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("category_id");

      if (productsError) throw productsError;

      const counts: Record<string, number> = {};
      productsData?.forEach((p) => {
        if (p.category_id) {
          counts[p.category_id] = (counts[p.category_id] ?? 0) + 1;
        }
      });

      const formattedCategories: Category[] = (categoryData ?? []).map((cat) => ({
        ...cat,
        productCount: counts[cat.id] ?? 0,
      }));

      setCategories(formattedCategories);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load categories.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setEditingId(null);
    clearStatus();
  };

  const handleEdit = (category: Category) => {
    setEditingId(category.id);
    setName(category.name);
    setDescription(category.description ?? "");
    clearStatus();

    // Scroll form into view for smoother editing on longer lists
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearStatus();

    const cleanName = name.trim();
    const cleanDescription = description.trim();

    if (!cleanName) {
      setError("Category name is required.");
      return;
    }

    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    if (!slug) {
      setError("Please enter a valid category name.");
      return;
    }

    setSaving(true);

    try {
      // Check for duplicate slug
      const { data: existing, error: duplicateError } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", slug)
        .neq("id", editingId ?? "00000000-0000-0000-0000-000000000000");

      if (duplicateError) throw duplicateError;

      if (existing && existing.length > 0) {
        setError("A category with this name already exists.");
        setSaving(false);
        return;
      }

      const payload = {
        name: cleanName,
        slug,
        description: cleanDescription || null,
      };

      if (editingId) {
        const { data, error: updateError } = await supabase
          .from("categories")
          .update(payload)
          .eq("id", editingId)
          .select("id")
          .maybeSingle();

        if (updateError) throw updateError;
        if (!data) throw new Error("No changes were saved. Check your admin permissions.");
      } else {
        const { data, error: insertError } = await supabase
          .from("categories")
          .insert({ ...payload, is_active: true })
          .select("id")
          .single();

        if (insertError) throw insertError;
        if (!data) throw new Error("Failed to create category. Check your permissions.");
      }

      setSuccess(editingId ? "Category updated successfully." : "Category added successfully.");
      resetForm();
      await loadCategories();
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category: Category) => {
    clearStatus();

    if (category.productCount > 0) {
      setError(
        `Cannot delete "${category.name}" because it contains ${category.productCount} product(s). Please reassign or remove those products first.`
      );
      return;
    }

    if (!window.confirm(`Are you sure you want to delete "${category.name}"?`)) {
      return;
    }

    setDeletingId(category.id);

    try {
      const { data, error: deleteError } = await supabase
        .from("categories")
        .delete()
        .eq("id", category.id)
        .select("id");

      if (deleteError) throw deleteError;

      if (!data || data.length === 0) {
        throw new Error("Category was not deleted. Check your admin permissions.");
      }

      setSuccess("Category deleted successfully.");
      await loadCategories();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete category.";
      setError(message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Categories"
        description="Create, edit, update, and manage your product categories."
      />

      {/* Category Editor Form */}
      <section className="category-editor">
        <h2>{editingId ? "Edit Category" : "Add New Category"}</h2>

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label htmlFor="category-name">Category Name</label>
            <input
              id="category-name"
              className="category-add"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearStatus();
              }}
              placeholder="e.g., Electronics, Footwear"
              maxLength={100}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="category-description">Description</label>
            <textarea
              id="category-description"
              className="category-add"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clearStatus();
              }}
              placeholder="Brief description of products in this category"
              rows={3}
              maxLength={500}
            />
          </div>

          <div className="category-actions">
            <button className="primary" type="submit" disabled={saving}>
              {saving ? <Loader2 size={16} className="animate-spin" /> : editingId ? <Save size={16} /> : <Plus size={16} />}
              {saving ? "Saving..." : editingId ? "Update Category" : "Add Category"}
            </button>

            {editingId && (
              <button className="icon" type="button" onClick={resetForm} disabled={saving}>
                <X size={16} />
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Feedback Alerts */}
      {error && (
        <p role="alert" className="category-error">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="category-success">
          {success}
        </p>
      )}

      {/* Category Cards / List */}
      <div className="cards">
        {loading ? (
          <p className="loading-state">Loading categories...</p>
        ) : categories.length === 0 ? (
          <p className="empty-state">No categories found. Add your first category above.</p>
        ) : (
          categories.map((category) => (
            <div className="category" key={category.id}>
              <div>
                <h3>{category.name}</h3>
                <p>{category.description || "No description provided."}</p>
                <small>
                  {category.productCount} {category.productCount === 1 ? "product" : "products"}
                  {" · "}
                  <span className={category.is_active ? "status-active" : "status-inactive"}>
                    {category.is_active ? "Active" : "Inactive"}
                  </span>
                </small>
              </div>

              <div className="category-actions">
                <button
                  className="icon"
                  type="button"
                  title="Edit category"
                  aria-label={`Edit ${category.name}`}
                  onClick={() => handleEdit(category)}
                  disabled={saving || deletingId === category.id}
                >
                  <Pencil size={15} />
                </button>

                <button
                  className="icon danger"
                  type="button"
                  title="Delete category"
                  aria-label={`Delete ${category.name}`}
                  onClick={() => void handleDelete(category)}
                  disabled={saving || deletingId === category.id}
                >
                  {deletingId === category.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}