"use client";

import { useState, useEffect, useCallback } from "react";
import { loadXp, addXp as addXpLib } from "@/lib/xp";
import { xpProgress } from "@/lib/utils";

export function useXp() {
  const [total, setTotal] = useState<number>(1240);

  useEffect(() => {
    setTotal(loadXp());
  }, []);

  const addXp = useCallback((amount: number) => {
    const next = addXpLib(amount);
    setTotal(next);
    return next;
  }, []);

  const progress = xpProgress(total);

  return { total, addXp, ...progress };
}
