const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

async function request(path: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    throw new Error("Unauthorized");
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  auth: {
    register: (body: { email: string; password: string; name: string }) =>
      request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
    login: (body: { email: string; password: string }) =>
      request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
    me: () => request("/auth/me"),
  },
  workspaces: {
    create: (body: { name: string; description?: string }) =>
      request("/workspaces", { method: "POST", body: JSON.stringify(body) }),
    getAll: () => request("/workspaces"),
    getById: (id: string) => request(`/workspaces/${id}`),
    update: (id: string, body: any) =>
      request(`/workspaces/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    remove: (id: string) => request(`/workspaces/${id}`, { method: "DELETE" }),
    removeMember: (id: string, memberId: string) =>
      request(`/workspaces/${id}/members/${memberId}`, { method: "DELETE" }),
  },
  projects: {
    create: (body: { name: string; description?: string; workspaceId: string }) =>
      request("/projects", { method: "POST", body: JSON.stringify(body) }),
    getByWorkspace: (workspaceId: string) => request(`/projects/workspace/${workspaceId}`),
    getById: (id: string) => request(`/projects/${id}`),
    update: (id: string, body: any) =>
      request(`/projects/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    remove: (id: string) => request(`/projects/${id}`, { method: "DELETE" }),
  },
  tasks: {
    create: (body: any) =>
      request("/tasks", { method: "POST", body: JSON.stringify(body) }),
    getByProject: (projectId: string) => request(`/tasks/project/${projectId}`),
    getById: (id: string) => request(`/tasks/${id}`),
    update: (id: string, body: any) =>
      request(`/tasks/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    remove: (id: string) => request(`/tasks/${id}`, { method: "DELETE" }),
    approve: (id: string, body: { status: string; feedback?: string }) =>
      request(`/tasks/${id}/approve`, { method: "POST", body: JSON.stringify(body) }),
  },
  campaigns: {
    create: (body: any) =>
      request("/campaigns", { method: "POST", body: JSON.stringify(body) }),
    getByProject: (projectId: string) => request(`/campaigns/project/${projectId}`),
    getById: (id: string) => request(`/campaigns/${id}`),
    update: (id: string, body: any) =>
      request(`/campaigns/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    remove: (id: string) => request(`/campaigns/${id}`, { method: "DELETE" }),
  },
  assets: {
    upload: (formData: FormData) =>
      request("/assets/upload", { method: "POST", body: formData }),
    getByTask: (taskId: string) => request(`/assets/task/${taskId}`),
    remove: (id: string) => request(`/assets/${id}`, { method: "DELETE" }),
  },
  comments: {
    create: (body: { content: string; taskId: string; parentId?: string }) =>
      request("/comments", { method: "POST", body: JSON.stringify(body) }),
    getByTask: (taskId: string) => request(`/comments/task/${taskId}`),
    remove: (id: string) => request(`/comments/${id}`, { method: "DELETE" }),
  },
  invites: {
    send: (body: { email: string; role?: string; workspaceId: string }) =>
      request("/invites", { method: "POST", body: JSON.stringify(body) }),
    getPending: () => request("/invites/pending"),
    accept: (id: string) => request(`/invites/${id}/accept`, { method: "POST" }),
    decline: (id: string) => request(`/invites/${id}/decline`, { method: "POST" }),
  },
  users: {
    me: () => request("/users/me"),
    update: (body: any) => request("/users/me", { method: "PUT", body: JSON.stringify(body) }),
    getWorkspaceMembers: (workspaceId: string) => request(`/users/workspace/${workspaceId}/members`),
  },
  notifications: {
    getAll: () => request("/notifications"),
    markRead: (id: string) => request(`/notifications/${id}/read`, { method: "PUT" }),
    markAllRead: () => request("/notifications/read-all", { method: "PUT" }),
  },
  messages: {
    send: (body: { content: string; channel?: string }) =>
      request("/messages", { method: "POST", body: JSON.stringify(body) }),
    getByChannel: (channel: string) => request(`/messages/channel/${channel}`),
  },
};

export const getSocket = () => {
  const { io } = require("socket.io-client");
  const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000", {
    auth: { token: typeof window !== "undefined" ? localStorage.getItem("token") : "" },
  });
  return socket;
};
