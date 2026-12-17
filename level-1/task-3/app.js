const API_URL = "http://localhost:3000/api/products";

const form = document.getElementById("product-form");
const submitBtn = document.getElementById("submit-btn");
const refreshBtn = document.getElementById("refresh-btn");
const statusEl = document.getElementById("status");
const productsGrid = document.getElementById("products-grid");

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = type ? `status status--${type}` : "status";
}

function renderProducts(products) {
  productsGrid.replaceChildren();

  if (products.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No products yet. Add one using the form!";
    productsGrid.append(empty);
    return;
  }

  for (const product of products) {
    const card = document.createElement("article");
    card.className = "product-card";

    const badge = document.createElement("span");
    badge.className = "product-badge";
    badge.textContent = product.category || "General";

    const title = document.createElement("h3");
    title.textContent = product.name;

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = `$${Number(product.price).toFixed(2)}`;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteProduct(product.id, deleteBtn));

    card.append(badge, title, price, deleteBtn);
    productsGrid.append(card);
  }
}

async function loadProducts() {
  setStatus("Loading products...");
  refreshBtn.disabled = true;

  try {
    const res = await fetch(API_URL);
    if (!res.ok) {
      throw new Error(`Server returned ${res.status}`);
    }
    const products = await res.json();
    renderProducts(products);
    setStatus(`Loaded ${products.length} product(s).`);
  } catch (err) {
    setStatus(`Could not load products: ${err.message}. Is the Task 2 server running?`, "error");
  } finally {
    refreshBtn.disabled = false;
  }
}

async function deleteProduct(id, btn) {
  btn.disabled = true;
  setStatus("Deleting product...");

  try {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Server returned ${res.status}`);
    }
    await loadProducts();
    setStatus("Product deleted.", "success");
  } catch (err) {
    setStatus(`Delete failed: ${err.message}`, "error");
    btn.disabled = false;
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = form.elements.name.value.trim();
  const price = Number(form.elements.price.value);
  const category = form.elements.category.value.trim();

  submitBtn.disabled = true;
  setStatus("Adding product...");

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, price, category }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Server returned ${res.status}`);
    }

    form.reset();
    await loadProducts();
    setStatus(`Added "${data.name}".`, "success");
  } catch (err) {
    setStatus(`Could not add product: ${err.message}`, "error");
  } finally {
    submitBtn.disabled = false;
  }
});

refreshBtn.addEventListener("click", loadProducts);

loadProducts();