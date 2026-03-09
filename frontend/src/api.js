const BASE_URL = "http://localhost:8000";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed with status ${res.status}`);
  }
  return res.json();
}

export async function login(email, password) {
  return request("/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function getProfile(userId) {
  return request(`/profile?user_id=${encodeURIComponent(userId)}`);
}

export async function getDashboard(userId) {
  return request(`/dashboard?user_id=${encodeURIComponent(userId)}`);
}

export async function getDeductions(userId) {
  return request(`/deductions?user_id=${encodeURIComponent(userId)}`);
}

export async function sendChatMessage(userId, message) {
  return request("/chat", {
    method: "POST",
    body: JSON.stringify({ user_id: userId, message }),
  });
}

