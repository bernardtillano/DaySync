/* Thin fetch wrapper for the DaySync REST API.
   CRA's "proxy" field forwards /api/* to the Flask backend in dev,
   so we don't need to hardcode a host here. */

async function request(path, { method = "GET", body, headers, isForm } = {}) {
  const init = { method, headers: { ...(headers || {}) } };
  if (body !== undefined) {
    if (isForm) {
      init.body = body;
    } else {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
  }
  const res = await fetch(path, init);
  const text = await res.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = { raw: text };
  }
  if (!res.ok) {
    const err = new Error(
      (payload && payload.error) || `Request failed: ${res.status}`
    );
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

export const api = {
  health: () => request("/api/health"),
  summary: (month) =>
    request(`/api/summary${month ? `?month=${encodeURIComponent(month)}` : ""}`),
  transactions: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/api/transactions${q ? `?${q}` : ""}`);
  },
  updateTransaction: (id, patch) =>
    request(`/api/transactions/${id}`, { method: "PATCH", body: patch }),
  categories: () => request("/api/categories"),
  uploadCsv: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return request("/api/transactions/upload", {
      method: "POST",
      body: fd,
      isForm: true,
    });
  },
  calendarStatus: () => request("/api/calendar/status"),
  calendarAuth: () => request("/api/calendar/auth"),
  calendarEvents: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/api/calendar/events${q ? `?${q}` : ""}`);
  },
};
