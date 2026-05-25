"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, Plus, Users, FolderOpen, Calendar, CheckCircle2,
  Clock, MessageSquare, Paperclip, MoreHorizontal, Trash2, Edit3,
  Send, X, ChevronDown, Loader2, BarChart3, UserPlus
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { api, getSocket } from "@/lib/api";

interface Member { id: string; name: string; email: string; role: string; avatar?: string; }
interface Project { id: string; name: string; description?: string; status: string; _count: { tasks: number }; }
interface Task { id: string; title: string; description?: string; status: string; priority: string; dueDate?: string; assignee?: { id: string; name: string; avatar?: string }; _count?: { comments: number; assets: number }; }
interface Message { id: string; content: string; sender: { id: string; name: string; avatar?: string }; createdAt: string; }

export default function WorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [workspace, setWorkspace] = useState<any>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"projects" | "members" | "chat">("projects");
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [user, setUser] = useState<any>(null);

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("EDITOR");

  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [projectTasks, setProjectTasks] = useState<Task[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskPriority, setTaskPriority] = useState("MEDIUM");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskDue, setTaskDue] = useState("");

  const loadData = useCallback(async () => {
    try {
      const stored = localStorage.getItem("user");
      if (stored) setUser(JSON.parse(stored));

      const [ws, proj, mem] = await Promise.all([
        api.workspaces.getById(id),
        api.projects.getByWorkspace(id),
        api.users.getWorkspaceMembers(id),
      ]);
      setWorkspace(ws);
      setProjects(proj);
      setMembers(mem);
    } catch {
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    const socket = getSocket();
    socket.emit("join-workspace", id);

    socket.on("new-message", (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("task-changed", (data: any) => {
      if (selectedProject?.id) loadProjectTasks(selectedProject.id);
    });

    return () => {
      socket.emit("leave-workspace", id);
      socket.disconnect();
    };
  }, [id, selectedProject?.id]);

  const loadProjectTasks = async (projectId: string) => {
    setLoadingTasks(true);
    try {
      const [tasks, proj] = await Promise.all([
        api.tasks.getByProject(projectId),
        api.projects.getById(projectId),
      ]);
      setProjectTasks(tasks);
      setSelectedProject(proj);
    } finally {
      setLoadingTasks(false);
    }
  };

  const loadChat = async () => {
    try {
      const msgs = await api.messages.getByChannel(`workspace:${id}`);
      setMessages(msgs);
    } catch {}
  };

  useEffect(() => {
    if (activeTab === "chat") loadChat();
  }, [activeTab, id]);

  const handleCreateProject = async () => {
    if (!projectName.trim()) return;
    setCreatingProject(true);
    try {
      const proj = await api.projects.create({ name: projectName, description: projectDesc, workspaceId: id });
      setProjects((prev) => [...prev, proj]);
      setShowProjectModal(false);
      setProjectName("");
      setProjectDesc("");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setCreatingProject(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    try {
      await api.invites.send({ email: inviteEmail, role: inviteRole, workspaceId: id });
      setShowInviteModal(false);
      setInviteEmail("");
      alert("Invite sent!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateTask = async () => {
    if (!taskTitle.trim() || !selectedProject) return;
    try {
      const task = await api.tasks.create({
        title: taskTitle,
        description: taskDesc,
        priority: taskPriority,
        projectId: selectedProject.id,
        assigneeId: taskAssignee || undefined,
        dueDate: taskDue || undefined,
      });
      setProjectTasks((prev) => [...prev, task]);
      setShowTaskModal(false);
      setTaskTitle("");
      setTaskDesc("");
      setTaskPriority("MEDIUM");
      setTaskAssignee("");
      setTaskDue("");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, status: string) => {
    await api.tasks.update(taskId, { status });
    setProjectTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
  };

  const handleDeleteTask = async (taskId: string) => {
    await api.tasks.remove(taskId);
    setProjectTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    try {
      await api.messages.send({ content: chatInput, channel: `workspace:${id}` });
      setChatInput("");
    } catch {}
  };

  const priorityColor: Record<string, string> = {
    LOW: "bg-gray-500/20 text-gray-400",
    MEDIUM: "bg-yellow-500/20 text-yellow-400",
    HIGH: "bg-orange-500/20 text-orange-400",
    URGENT: "bg-red-500/20 text-red-400",
  };

  const statusColor: Record<string, string> = {
    TODO: "bg-gray-500/20 text-gray-400",
    IN_PROGRESS: "bg-blue-500/20 text-blue-400",
    IN_REVIEW: "bg-purple-500/20 text-purple-400",
    APPROVED: "bg-green-500/20 text-green-400",
    CHANGES_REQUESTED: "bg-red-500/20 text-red-400",
    DONE: "bg-emerald-500/20 text-emerald-400",
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar userName={user?.name} />

      <div className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <button onClick={() => router.push("/dashboard")} className="flex items-center gap-1 text-sm text-[var(--text-muted)] hover:text-[var(--text)] mb-3 transition-colors">
            <ArrowLeft size={16} /> Back to workspaces
          </button>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold">{workspace?.name}</h1>
              {workspace?.description && <p className="text-[var(--text-muted)] text-sm mt-1">{workspace.description}</p>}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowInviteModal(true)}>
                <UserPlus size={16} className="mr-1" /> Invite
              </Button>
              <Button size="sm" onClick={() => setShowProjectModal(true)}>
                <Plus size={16} className="mr-1" /> Project
              </Button>
            </div>
          </div>

          <div className="flex gap-6 mt-4 border-t border-[var(--border)] pt-3">
            {[
              { key: "projects", label: "Projects", icon: FolderOpen },
              { key: "members", label: "Members", icon: Users },
              { key: "chat", label: "Chat", icon: MessageSquare },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key as any)}
                className={`flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors ${
                  activeTab === key ? "bg-[var(--primary)] text-white" : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-light)]"
                }`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-6">
        {activeTab === "projects" && (
          <div className="flex gap-6 h-[calc(100vh-280px)]">
            <div className={`${selectedProject ? "w-80" : "w-full"} space-y-3 overflow-y-auto`}>
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  onClick={() => loadProjectTasks(proj.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    selectedProject?.id === proj.id
                      ? "bg-[var(--surface)] border-[var(--primary)]"
                      : "bg-[var(--surface)] border-[var(--border)] hover:border-[var(--primary)]"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center text-white text-xs font-bold">
                      {proj.name.charAt(0)}
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/20 text-green-400">{proj.status}</span>
                  </div>
                  <h3 className="font-medium text-sm mb-1">{proj.name}</h3>
                  {proj.description && <p className="text-xs text-[var(--text-muted)] mb-2 line-clamp-1">{proj.description}</p>}
                  <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                    <span className="flex items-center gap-1"><CheckCircle2 size={12} /> {proj._count.tasks} tasks</span>
                  </div>
                </div>
              ))}
            </div>

            {selectedProject && (
              <div className="flex-1 bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
                  <div>
                    <h2 className="font-semibold">{selectedProject.name}</h2>
                    {selectedProject.description && <p className="text-xs text-[var(--text-muted)] mt-0.5">{selectedProject.description}</p>}
                  </div>
                  <Button size="sm" onClick={() => setShowTaskModal(true)}>
                    <Plus size={16} className="mr-1" /> Add Task
                  </Button>
                </div>

                <div className="overflow-y-auto h-full p-4 space-y-3">
                  {loadingTasks ? (
                    <div className="flex justify-center py-10"><Loader2 size={24} className="animate-spin text-[var(--text-muted)]" /></div>
                  ) : projectTasks.length === 0 ? (
                    <div className="text-center py-10 text-[var(--text-muted)] text-sm">No tasks yet. Create one!</div>
                  ) : (
                    projectTasks.map((task) => (
                      <div key={task.id} className="p-4 rounded-lg bg-[var(--surface-light)] border border-[var(--border)] group">
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-medium text-sm">{task.title}</h4>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleDeleteTask(task.id)} className="p-1 rounded hover:bg-red-500/20 text-[var(--text-muted)] hover:text-red-400">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        {task.description && <p className="text-xs text-[var(--text-muted)] mb-3">{task.description}</p>}
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={task.status}
                            onChange={(e) => handleUpdateTaskStatus(task.id, e.target.value)}
                            className={`text-xs px-2 py-1 rounded-full border-none cursor-pointer ${statusColor[task.status] || "bg-gray-500/20 text-gray-400"}`}
                          >
                            <option value="TODO">Todo</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="IN_REVIEW">In Review</option>
                            <option value="APPROVED">Approved</option>
                            <option value="DONE">Done</option>
                          </select>
                          <span className={`text-xs px-2 py-1 rounded-full ${priorityColor[task.priority]}`}>{task.priority}</span>
                          {task.assignee && (
                            <span className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                              <Users size={12} /> {task.assignee.name}
                            </span>
                          )}
                          {task.dueDate && (
                            <span className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                              <Calendar size={12} /> {new Date(task.dueDate).toLocaleDateString()}
                            </span>
                          )}
                          {task._count && (
                            <>
                              {task._count.comments > 0 && <span className="text-xs text-[var(--text-muted)] flex items-center gap-1"><MessageSquare size={12} /> {task._count.comments}</span>}
                              {task._count.assets > 0 && <span className="text-xs text-[var(--text-muted)] flex items-center gap-1"><Paperclip size={12} /> {task._count.assets}</span>}
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "members" && (
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
              <h2 className="font-semibold">Team Members ({members.length})</h2>
              <Button size="sm" variant="secondary" onClick={() => setShowInviteModal(true)}>
                <UserPlus size={16} className="mr-1" /> Invite
              </Button>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {members.map((member) => (
                <div key={member.id} className="flex items-center justify-between px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center text-white text-sm font-bold">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{member.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{member.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2.5 py-1 rounded-full bg-[var(--surface-light)] text-[var(--text-muted)]">
                      {member.role}
                    </span>
                    {member.id === workspace?.ownerId && (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-yellow-500/20 text-yellow-400">Owner</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "chat" && (
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden flex flex-col h-[calc(100vh-280px)]">
            <div className="px-5 py-4 border-b border-[var(--border)]">
              <h2 className="font-semibold">Team Chat</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex items-start gap-3 ${msg.sender.id === user?.id ? "flex-row-reverse" : ""}`}>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {msg.sender.name.charAt(0).toUpperCase()}
                  </div>
                  <div className={`max-w-[70%] ${msg.sender.id === user?.id ? "items-end" : ""}`}>
                    <div className={`p-3 rounded-xl text-sm ${
                      msg.sender.id === user?.id
                        ? "bg-[var(--primary)] text-white"
                        : "bg-[var(--surface-light)] text-[var(--text)]"
                    }`}>
                      {msg.content}
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)] mt-1">
                      {msg.sender.id !== user?.id && <span className="font-medium">{msg.sender.name} · </span>}
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-[var(--border)]">
              <div className="flex gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2.5 bg-[var(--surface-light)] border border-[var(--border)] rounded-lg text-sm text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                <Button onClick={handleSendMessage} disabled={!chatInput.trim()}>
                  <Send size={16} />
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Modal open={showProjectModal} onClose={() => setShowProjectModal(false)} title="Create Project">
        <div className="space-y-4">
          <Input label="Project Name" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Q3 Campaign" required />
          <Input label="Description (optional)" value={projectDesc} onChange={(e) => setProjectDesc(e.target.value)} placeholder="What's this project about?" />
          <Button onClick={handleCreateProject} loading={creatingProject} className="w-full">Create Project</Button>
        </div>
      </Modal>

      <Modal open={showTaskModal} onClose={() => setShowTaskModal(false)} title="Create Task">
        <div className="space-y-4">
          <Input label="Task Title" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Design thumbnail" required />
          <Input label="Description" value={taskDesc} onChange={(e) => setTaskDesc(e.target.value)} placeholder="Details about this task" />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--text-muted)]">Priority</label>
            <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)} className="w-full px-3 py-2.5 bg-[var(--surface-light)] border border-[var(--border)] rounded-lg text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--text-muted)]">Assignee</label>
            <select value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)} className="w-full px-3 py-2.5 bg-[var(--surface-light)] border border-[var(--border)] rounded-lg text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
              <option value="">Unassigned</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <Input label="Due Date" type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
          <Button onClick={handleCreateTask} className="w-full">Create Task</Button>
        </div>
      </Modal>

      <Modal open={showInviteModal} onClose={() => setShowInviteModal(false)} title="Invite Member">
        <div className="space-y-4">
          <Input label="Email Address" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="collaborator@example.com" required />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--text-muted)]">Role</label>
            <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="w-full px-3 py-2.5 bg-[var(--surface-light)] border border-[var(--border)] rounded-lg text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
              <option value="ADMIN">Admin</option>
              <option value="MANAGER">Manager</option>
              <option value="EDITOR">Editor</option>
              <option value="VIEWER">Viewer</option>
              <option value="CLIENT">Client</option>
            </select>
          </div>
          <Button onClick={handleInvite} className="w-full">Send Invite</Button>
        </div>
      </Modal>
    </div>
  );
}
