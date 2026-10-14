"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PublicLogoutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onLogout() {
    if (loading) return;
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      /* ignore */
    }
    router.push("/");
    router.refresh();
    setLoading(false);
  }

  return (
    <button
      type="button"
      onClick={onLogout}
      disabled={loading}
      className={className}
    >
      {loading ? "…" : "Déconnexion"}
    </button>
  );
}
