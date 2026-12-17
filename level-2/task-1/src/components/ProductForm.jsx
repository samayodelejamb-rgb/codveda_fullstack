import { useState } from "react";

export default function ProductForm({ editingProduct, onSubmit, onCancel, isSaving }) {
  const [name, setName] = useState(editingProduct?.name ?? "");
  const [price, setPrice] = useState(
    editingProduct ? String(editingProduct.price) : ""
  );
  const [category, setCategory] = useState(editingProduct?.category ?? "");

  async function handleSubmit(e) {
    e.preventDefault();
    const ok = await onSubmit({
      name: name.trim(),
      price: Number(price),
      category: category.trim(),
    });

    if (ok && !editingProduct) {
      setName("");
      setPrice("");
      setCategory("");
    }
  }

  return (
    <section className="panel" aria-labelledby="form-heading">
      <h2 id="form-heading">
        {editingProduct ? `Edit Product #${editingProduct.id}` : "Add a Product"}
      </h2>

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="name">
            Product Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Mechanical Keyboard"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="price">
            Price ($) <span aria-hidden="true">*</span>
          </label>
          <input
            id="price"
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="e.g. 49.99"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="category">Category</label>
          <input
            id="category"
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="e.g. Electronics"
          />
        </div>

        <div className="form-actions">
          <button type="submit" disabled={isSaving}>
            {isSaving
              ? "Saving..."
              : editingProduct
                ? "Save Changes"
                : "Add Product"}
          </button>

          {editingProduct && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onCancel}
              disabled={isSaving}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}