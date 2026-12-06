const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:3000/api" : "/api");

function showToast(message, type = "error") {
  window.dispatchEvent(
    new CustomEvent("app:toast", {
      detail: { message, type, duration: 4000 },
    })
  );
}

function silentError(code) {
  const error = new Error("");
  error.code = code;
  return error;
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("blog_token");
  const headers = { ...options.headers };

  if (token) headers.Authorization = `Bearer ${token}`;

  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;

    showToast(
      "Unable to connect to the server. Please check your connection and try again."
    );

    throw silentError("NETWORK_ERROR");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status >= 500) {
      showToast(
        "We're having trouble completing your request right now. Please try again shortly."
      );

      throw silentError("SERVER_ERROR");
    }

    throw new Error(
      data.message || data.error || `Request failed (${response.status})`
    );
  }

  return data;
}
