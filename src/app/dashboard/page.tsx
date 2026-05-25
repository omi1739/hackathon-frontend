"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Users, FolderOpen, ArrowRight, ExternalLink } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { api } from "@/lib/api";

interface Workspace {
  id: string;
  name: string;
  description?: string;
  owner: { id: string; name: string };
  _count: { members: number; projects: number };
}

export default function Dashboard() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);
  const [invites, setInvites] = useState<any[]>([]);

  const load = async () => {
    try {
      const stored = localStorage.getItem("user");
      if (stored) setUser(JSON.parse(stored));

      const [ws, pending] = await Promise.all([api.workspaces.getAll(), api.invites.getPending()]);
      setWorkspaces(ws);
      setInvites(pending);
    } catch {
      router.push("/login");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const ws = await api.workspaces.create({ name: newName, description: newDesc });
      setWorkspaces((prev) => [...prev, ws]);
      setShowCreate(false);
      setNewName("");
      setNewDesc("");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleAcceptInvite = async (id: string) => {
    await api.invites.accept(id);
    load();
  };

  const handleDeclineInvite = async (id: string) => {
    await api.invites.decline(id);
    setInvites((prev) => prev.filter((i) => i.id !== id));
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar userName={user?.name} />

      <main className="max-w-6xl mx-auto px-6 py-8">
        {invites.length > 0 && (
          <div className="mb-8 p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            <h3 className="text-sm font-semibold text-[var(--text-muted)] mb-3">PENDING INVITES</h3>
            <div className="space-y-2">
              {invites.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--surface-light)]">
                  <div>
                    <p className="text-sm font-medium">{inv.workspace.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">Invited by {inv.sender.name}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleAcceptInvite(inv.id)}>Accept</Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDeclineInvite(inv.id)}>Decline</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Workspaces</h1>
            <p className="text-[var(--text-muted)] text-sm mt-1">Manage your creator team workspaces</p>
          </div>
          <Button onClick={() => setShowCreate(true)}>
            <Plus size={18} className="mr-1" /> New Workspace
          </Button>
        </div>

        {workspaces.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-[var(--surface-light)] flex items-center justify-center mx-auto mb-4">
              <Users size={28} className="text-[var(--text-muted)]" />
            </div>
            <h3 className="text-lg font-semibold mb-1">No workspaces yet</h3>
            <p className="text-[var(--text-muted)] text-sm mb-4">Create your first workspace to get started</p>
            <Button onClick={() => setShowCreate(true)}>
              <Plus size={18} className="mr-1" /> Create Workspace
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {workspaces.map((ws) => (
              <div
                key={ws.id}
                onClick={() => router.push(`/workspace/${ws.id}`)}
                className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--primary)] cursor-pointer transition-all group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--primary)] to-[var(--secondary)] flex items-center justify-center text-white font-bold">
                    {ws.name.charAt(0).toUpperCase()}
                  </div>
                  <ArrowRight size={18} className="text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <h3 className="font-semibold mb-1">{ws.name}</h3>
                {ws.description && <p className="text-sm text-[var(--text-muted)] mb-3 line-clamp-2">{ws.description}</p>}
                <div className="flex items-center gap-4 text-xs text-[var(--text-muted)]">
                  <span className="flex items-center gap-1"><Users size={14} /> {ws._count.members}</span>
                  <span className="flex items-center gap-1"><FolderOpen size={14} /> {ws._count.projects}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Workspace">
        <div className="space-y-4">
          <Input label="Workspace Name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="My Creator Team" required />
          <Input label="Description (optional)" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="What's this workspace about?" />
          <Button onClick={handleCreate} loading={creating} className="w-full">Create</Button>
        </div>
      </Modal>
    </div>
  );
}
