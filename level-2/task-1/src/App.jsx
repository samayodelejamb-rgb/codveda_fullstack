import { useEffect, useState } from "react";
import {
  createProduct,
  deleteProduct,
  fetchProducts,
  updateProduct,
} from "./api/products";
import ProductCard from "./components/ProductCard";
import ProductForm from "./components/ProductForm";
import StatusBanner from "./components/StatusBanner";

export default function App() {
  const [products, setProducts] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [status, setStatus] = useState({ message: "", type: "" });

  async function loadProducts() {
    setIsLoading(true);
    setStatus({ message: "Loading products...", type: "loading" });

    try {
      const data = await fetchProducts();
      setProducts(data);
      setStatus({ message: `Loaded ${data.length} product(s).`, type: "" });
    } catch (err) {
      setStatus({
        message: `Could not load products: ${err.message}. Is the Level 1 Task 2 API running?`,
        type: "error",
      });
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;

    async function init() {
      setIsLoading(true);
      setStatus({ message: "Loading products...", type: "loading" });

      try {
        const data = await fetchProducts();
        if (!ignore) {
          setProducts(data);
          setStatus({ message: `Loaded ${data.length} product(s).`, type: "" });
        }
      } catch (err) {
        if (!ignore) {
          setStatus({
            message: `Could not load products: ${err.message}. Is the Level 1 Task 2 API running?`,
            type: "error",
          });
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    init();
    return () => {
      ignore = true;
    };
  }, []);

  async function handleSaveProduct(payload) {
    setIsSaving(true);
    setStatus({
      message: editingProduct ? "Saving changes..." : "Adding product...",
      type: "loading",
    });

    try {
      if (editingProduct) {
        const updated = await updateProduct(editingProduct.id, payload);
        setProducts((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p))
        );
        setEditingProduct(null);
        setStatus({ message: `Updated "${updated.name}".`, type: "success" });
      } else {
        const created = await createProduct(payload);
        setProducts((prev) => [...prev, created]);
        setStatus({ message: `Added "${created.name}".`, type: "success" });
      }
      return true;
    } catch (err) {
      setStatus({ message: `Save failed: ${err.message}`, type: "error" });
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteProduct(id) {
    setDeletingId(id);
    setStatus({ message: "Deleting product...", type: "loading" });

    try {
      await deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      if (editingProduct?.id === id) {
        setEditingProduct(null);
      }
      setStatus({ message: "Product deleted.", type: "success" });
    } catch (err) {
      setStatus({ message: `Delete failed: ${err.message}`, type: "error" });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <header className="site-header">
        <div className="container">
          <h1>Products Manager</h1>
          <p>Level 2 Task 1 — React Components, State &amp; Express REST API</p>
        </div>
      </header>

      <main className="container layout">
        <ProductForm
          key={editingProduct?.id ?? "new"}
          editingProduct={editingProduct}
          onSubmit={handleSaveProduct}
          onCancel={() => setEditingProduct(null)}
          isSaving={isSaving}
        />

        <section className="panel" aria-labelledby="list-heading">
          <div className="list-header">
            <h2 id="list-heading">Products ({products.length})</h2>
            <button
              type="button"
              className="btn-secondary"
              onClick={loadProducts}
              disabled={isLoading}
            >
              {isLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          <StatusBanner message={status.message} type={status.type} />

          {!isLoading && products.length === 0 ? (
            <p>No products yet. Add one using the form!</p>
          ) : (
            <div className="products-grid">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onEdit={setEditingProduct}
                  onDelete={handleDeleteProduct}
                  isDeleting={deletingId === product.id}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}