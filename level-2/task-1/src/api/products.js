const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api/products";

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export function fetchProducts() {
  return request(API_URL);
}

export function createProduct(product) {
  return request(API_URL, {
    method: "POST",
    body: JSON.stringify(product),
  });
}

export function updateProduct(id, product) {
  return request(`${API_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(product),
  });
}

export function deleteProduct(id) {
  return request(`${API_URL}/${id}`, {
    method: "DELETE",
  });
}