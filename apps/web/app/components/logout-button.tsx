"use client";

import { useState } from "react";

export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    try {
      await fetch("/api/app/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      window.location.assign("/login");
    }
  }

  return (
    <button
      className="button button-secondary"
      type="button"
      onClick={logout}
      disabled={loading}
    >
      {loading ? "Signing out..." : "Log out"}
    </button>
  );
}
