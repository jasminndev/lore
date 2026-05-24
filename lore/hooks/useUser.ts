"use client";

import { useState, useEffect } from "react";
import { getSession } from "@/lib/auth";
import type { User } from "@/types";

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = getSession();
    setUser(u);
    setLoading(false);
  }, []);

  return { user, loading };
}
