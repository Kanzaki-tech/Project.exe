"use client";
import { useLayoutEffect, useRef, useState } from "react";

export type DraftStatus = "" | "saved" | "error";

export function useLocalDraft<T extends object>(
  userId: string | undefined, value: T,
) {
  const [status, setStatus] = useState<DraftStatus>("");
  const fallback = useRef(new Map<string, T | null>());
  const active = useRef<{
    userId: string; key: string; initial: T; last: string;
  } | null>(null);

  const keyFor = (name: string) => `vela-nova-draft-v1:${userId}:${name}`;

  const hasDraft = (name: string) => {
    if (!userId) return false;
    const key = keyFor(name);
    if (fallback.current.has(key))
      return fallback.current.get(key) !== null;
    try { return localStorage.getItem(key) !== null; }
    catch { return false; }
  };

  const start = (name: string, initial: T): T => {
    if (!userId) return initial;
    const key = keyFor(name);
    let restored = initial;
    let state: DraftStatus = "";

    try {
      if (fallback.current.has(key)) {
        restored = fallback.current.get(key) ?? initial;
        state = "error";
      } else {
        const saved = localStorage.getItem(key);
        if (saved !== null) {
          const parsed = JSON.parse(saved);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
            throw new Error("Invalid draft");
          restored = parsed as T;
          state = "saved";
        }
      }
    } catch { state = "error"; }

    active.current = { userId, key, initial, last: JSON.stringify(restored) };
    setStatus(state);
    return restored;
  };

  const remove = (key: string) => {
    try {
      localStorage.removeItem(key);
      fallback.current.delete(key);
      setStatus("");
    } catch {
      fallback.current.set(key, null);
      setStatus("error");
    }
  };

  const finish = () => {
    const draft = active.current;
    if (!draft || draft.userId !== userId) return;
    active.current = null;
    remove(draft.key);
  };

  const discard = () => {
    const draft = active.current;
    if (!draft || draft.userId !== userId) return;
    draft.last = JSON.stringify(draft.initial);
    remove(draft.key);
    return draft.initial;
  };

  useLayoutEffect(() => {
    const draft = active.current;
    if (!draft) return;

    if (draft.userId !== userId) {
      active.current = null;
      setStatus("");
      return;
    }

    const serialized = JSON.stringify(value);
    if (serialized === draft.last) return;
    draft.last = serialized;

    if (serialized === JSON.stringify(draft.initial)) {
      remove(draft.key);
      return;
    }

    try {
      localStorage.setItem(draft.key, serialized);
      fallback.current.delete(draft.key);
      setStatus("saved");
    } catch {
      fallback.current.set(draft.key, value);
      setStatus("error");
    }
  });

  return { status, start, finish, discard, hasDraft };
}
