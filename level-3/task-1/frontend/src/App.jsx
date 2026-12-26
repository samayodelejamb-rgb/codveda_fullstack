import { Suspense, lazy, useEffect, useState } from "react";
import { apiRequest, setAuthToken } from "./api/client";
import AuthPanel from "./components/AuthPanel";
import ProductCard from "./components/ProductCard";
import StatusBanner from "./components/StatusBanner";

const AdminPanel = lazy(() => import("./components/AdminPanel"));

export default function App() {
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState({ message: "", type: "" });

  function reloadCatalog() {
    setIsLoading(true);
    setStatus({ message: "Loading catalog...", type: "loading" });
    setRefreshKey((k) => k + 1);
  }

  // Debounce search so typing doesn't fire an API call on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Restore session if token/cookie already exists
  useEffect(() => {
    apiRequest("/api/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams({ page: String(page), limit: "6" });
    if (selectedCategory) params.set("categoryId", selectedCategory);
    if (debouncedSearch) params.set("search", debouncedSearch);

    Promise.all([
      apiRequest("/api/categories"),
      apiRequest(`/api/products?${params.toString()}`),
    ])
      .then(([cats, catalog]) => {
        if (ignore) return;
        setCategories(cats);
        setProducts(catalog.products);
        setTotalPages(catalog.totalPages);
        setTotalCount(catalog.total);
        setStatus({ message: "", type: "" });
      })
      .catch((err) => {
        if (!ignore) {
          setStatus({ message: `Failed to load catalog: ${err.message}`, type: "error" });
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [page, selectedCategory, debouncedSearch, refreshKey]);

  async function handleLogout() {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } finally {
      setAuthToken("");
      setUser(null);
      setEditingProduct(null);
      setStatus({ message: "Signed out.", type: "success" });
    }
  }

  async function handleDeleteProduct(id) {
    setDeletingId(id);
    try {
      await apiRequest(`/api/products/${id}`, { method: "DELETE" });
      if (editingProduct?.id === id) setEditingProduct(null);
      setStatus({ message: "Product deleted.", type: "success" });
      reloadCatalog();
    } catch (err) {
      setStatus({ message: err.message, type: "error" });
    } finally {
      setDeletingId(null);
    }
  }

  const isAdmin = user?.role === "admin";

  return (
    <>
      <header className="site-header">
        <div className="container header-bar">
          <div>
            <h1>Codveda Store Manager</h1>
            <p>Level 3 Task 1 — React, Express, MySQL &amp; JWT RBAC</p>
          </div>

          <div className="user-pill">
            {user ? (
              <>
                <span>{user.name}</span>
                <span className={`role-badge ${isAdmin ? "role-badge--admin" : ""}`}>
                  {user.role}
                </span>
                <button type="button" className="btn-secondary" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setShowAuth((prev) => !prev)}>
                {showAuth ? "View Catalog" : "Login / Sign Up"}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container main-grid">
        {showAuth && !user ? (
          <AuthPanel
            onAuthSuccess={(loggedInUser) => {
              setUser(loggedInUser);
              setShowAuth(false);
              setStatus({ message: `Welcome, ${loggedInUser.name}!`, type: "success" });
            }}
            onClose={() => setShowAuth(false)}
          />
        ) : (
          <>
            {isAdmin && (
              <Suspense fallback={<StatusBanner message="Loading admin panel..." type="loading" />}>
                <AdminPanel
                  key={`${editingProduct?.id ?? "new"}-${categories.length}`}
                  currentUser={user}
                  categories={categories}
                  editingProduct={editingProduct}
                  onCancelEdit={() => setEditingProduct(null)}
                  onDataChanged={reloadCatalog}
                />
              </Suspense>
            )}

            <section className="panel" aria-labelledby="catalog-heading">
              <h2 id="catalog-heading">Product Catalog ({totalCount})</h2>

              <div className="toolbar">
                <input
                  type="search"
                  placeholder="Search products..."
                  aria-label="Search products"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />

                <select
                  aria-label="Filter by category"
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={reloadCatalog}
                  disabled={isLoading}
                >
                  Refresh
                </button>
              </div>

              <StatusBanner message={status.message} type={status.type} />

              {!isLoading && products.length === 0 ? (
                <p>No matching products found.</p>
              ) : (
                <div className="products-grid">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isAdmin={isAdmin}
                      onEdit={setEditingProduct}
                      onDelete={handleDeleteProduct}
                      isDeleting={deletingId === product.id}
                    />
                  ))}
                </div>
              )}

              <div className="pagination">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={page <= 1 || isLoading}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <span>
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={page >= totalPages || isLoading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}