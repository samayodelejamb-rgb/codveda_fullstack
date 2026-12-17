export default function ProductCard({ product, onEdit, onDelete, isDeleting }) {
  return (
    <article className="product-card">
      <span className="product-badge">{product.category || "General"}</span>
      <h3>{product.name}</h3>
      <p className="product-price">${Number(product.price).toFixed(2)}</p>

      <div className="card-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => onEdit(product)}
          disabled={isDeleting}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn-danger"
          onClick={() => onDelete(product.id)}
          disabled={isDeleting}
        >
          {isDeleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </article>
  );
}