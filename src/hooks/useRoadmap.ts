// hooks/useRoadmap.ts
// Manages degree roadmap state — loading, alert dismissal, path selection.
// Designed to be swappable: replace the mock import with a real API call
// once you hook up a backend (see comments below).

import { useState, useCallback, useEffect } from "react";
import type { RoadmapPlan, Alert, AlternativePath } from "../types";
import { sampleRoadmap } from "../data/studentData";

interface UseRoadmapReturn {
  plan: RoadmapPlan | null;
  loading: boolean;
  error: string | null;
  alerts: Alert[];
  activePath: AlternativePath | null;
  setActivePath: (path: AlternativePath) => void;
  dismissAlert: (id: string) => void;
  refresh: () => void;
}

// Simulates the delay you'd see from a real API call.
// When you have a backend, replace this with:
//   const res = await fetch(`/api/students/${studentId}/roadmap`);
//   const data = await res.json();
async function fetchRoadmap(): Promise<RoadmapPlan> {
  await new Promise((r) => setTimeout(r, 1000));
  return sampleRoadmap;
}

export function useRoadmap(): UseRoadmapReturn {
  const [plan, setPlan] = useState<RoadmapPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [activePath, setActivePath] = useState<AlternativePath | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRoadmap();
      setPlan(data);
      // Default to the balanced path
      const balanced = data.alternativePaths.find((p) => p.id === "path-balanced");
      if (balanced) setActivePath(balanced);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Couldn't load your degree plan. Please refresh the page."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const alerts = (plan?.alerts ?? []).filter((a) => !dismissedIds.has(a.id));

  const dismissAlert = useCallback((id: string) => {
    setDismissedIds((prev) => new Set([...prev, id]));
  }, []);

  return {
    plan,
    loading,
    error,
    alerts,
    activePath,
    setActivePath,
    dismissAlert,
    refresh: load,
  };
}
