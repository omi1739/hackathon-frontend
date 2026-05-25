"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { LogOut, Bell, User } from "lucide-react";
import { Button } from "./ui/Button";

interface NavbarProps {
  userName?: string;
}

export function Navbar({ userName }: NavbarProps) {
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  return (
    <nav className="h-16 border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-[var(--primary)] flex items-center justify-center text-white font-bold text-sm">
          CH
        </div>
        <span className="text-lg font-bold">CreatorHub</span>
      </div>

      <div className="flex items-center gap-3">
        <button className="p-2 rounded-lg hover:bg-[var(--surface-light)] text-[var(--text-muted)] transition-colors">
          <Bell size={18} />
        </button>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--surface-light)]">
          <User size={16} className="text-[var(--text-muted)]" />
          <span className="text-sm">{userName || "User"}</span>
        </div>
        <Button variant="ghost" size="sm" onClick={handleLogout}>
          <LogOut size={16} />
        </Button>
      </div>
    </nav>
  );
}
