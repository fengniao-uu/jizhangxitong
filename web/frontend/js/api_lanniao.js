// Add to api.js

const lanApi = `

  // ========== 局域网访问控制 ==========

  lanGetStatus: () => api("/api/lanniao/status"),

  lanToggle: (enabled) => api("/api/lanniao/toggle", { method: "POST", body: JSON.stringify({ enabled }) }),

  lanRefresh: () => api("/api/lanniao/refresh", { method: "POST" }),

`;

