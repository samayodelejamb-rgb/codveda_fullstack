import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import StatusBanner from "./StatusBanner";

export default function AdminPanel({
  currentUser,
  categories,
  editingProduct,
  onCancelEdit,
  onDataChanged,
}) {
  const [name, setName] = useState(editingProduct?.name ?? "");
  const [price, setPrice] = useState(editingProduct ? String(editingProduct.price) : "");
  const [stock, setStock] = useState(editingProduct ? String(editingProduct.stock) : "10");
  const [categoryId, setCategoryId] = useState(
    editingProduct ? String(editingProduct.categoryId) : String(categories[0]?.id ?? "")
  );

  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [users, setUsers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState({ message: "", type: "" });

  useEffect(() => {
    let ignore = false;
    apiRequest("/api/admin/users")
      .then((data) => {
        if (!ignore) setUsers(data);
      })
      .catch((err) => {
        if (!ignore) setBanner({ message: err.message, type: "error" });
      });
    return () => {
      ignore = true;
    };
  }, []);

  async function handleSaveProduct(e) {
    e.preventDefault();
    setBusy(true);
    setBanner({ message: "Saving product...", type: "loading" });

    try {
      const payload = {
        name: name.trim(),
        price: Number(price),
        stock: Number(stock),
        categoryId: Number(categoryId),
      };

      if (editingProduct) {
        await apiRequest(`/api/products/${editingProduct.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setBanner({ message: "Product updated.", type: "success" });
        onCancelEdit();
      } else {
        await apiRequest("/api/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setName("");
        setPrice("");
        setStock("10");
        setBanner({ message: "Product created.", type: "success" });
      }
      onDataChanged();
    } catch (err) {
      setBanner({ message: err.message, type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    setBusy(true);
    setBanner({ message: "Creating category...", type: "loading" });

    try {
      await apiRequest("/api/categories", {
        method: "POST",
        body: JSON.stringify({ name: catName.trim(), description: catDesc.trim() }),
      });
      setCatName("");
      setCatDesc("");
      setBanner({ message: "Category added.", type: "success" });
      onDataChanged();
    } catch (err) {
      setBanner({ message: err.message, type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteCategory(id) {
    setBusy(true);
    try {
      await apiRequest(`/api/categories/${id}`, { method: "DELETE" });
      setBanner({ message: "Category deleted.", type: "success" });
      onDataChanged();
    } catch (err) {
      setBanner({ message: err.message, type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleRole(user) {
    const nextRole = user.role === "admin" ? "user" : "admin";
    try {
      const updated = await apiRequest(`/api/admin/users/${user.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: nextRole }),
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setBanner({ message: `Changed ${updated.email} to ${updated.role}.`, type: "success" });
    } catch (err) {
      setBanner({ message: err.message, type: "error" });
    }
  }

  return (
    <section className="panel" aria-labelledby="admin-heading">
      <h2 id="admin-heading">Admin Management Panel</h2>
      <StatusBanner message={banner.message} type={banner.type} />

      <div className="admin-split">
        <form onSubmit={handleSaveProduct}>
          <h3>{editingProduct ? `Edit Product #${editingProduct.id}` : "Add Product"}</h3>

          <div className="field">
            <label htmlFor="prod-name">Product Name</label>
            <input
              id="prod-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="prod-cat">Category</label>
            <select
              id="prod-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              <option value="" disabled>
                Select a category
              </option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="prod-price">Price ($)</label>
            <input
              id="prod-price"
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="prod-stock">Stock</label>
            <input
              id="prod-stock"
              type="number"
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" disabled={busy || categories.length === 0}>
              {editingProduct ? "Save Product" : "Create Product"}
            </button>
            {editingProduct && (
              <button type="button" className="btn-secondary" onClick={onCancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <div>
          <form onSubmit={handleCreateCategory}>
            <h3>Add Category</h3>
            <div className="field">
              <label htmlFor="cat-name">Category Name</label>
              <input
                id="cat-name"
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="cat-desc">Description</label>
              <input
                id="cat-desc"
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
              />
            </div>
            <button type="submit" disabled={busy}>
              Add Category
            </button>
          </form>

          <h3 style={{ marginBlockStart: "1.5rem" }}>Existing Categories</h3>
          {categories.length === 0 ? (
            <p>No categories yet—create one first.</p>
          ) : (
            <div className="form-actions">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleDeleteCategory(cat.id)}
                  disabled={busy}
                  title="Delete empty category"
                >
                  {cat.name} ✕
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <h3 style={{ marginBlockStart: "1.5rem" }}>Registered Users</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={u.id === currentUser.id}
                    onClick={() => handleToggleRole(u)}
                  >
                    {u.id === currentUser.id
                      ? "Current Admin"
                      : u.role === "admin"
                        ? "Demote to User"
                        : "Promote to Admin"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}