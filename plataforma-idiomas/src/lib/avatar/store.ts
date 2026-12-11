"use client";
/** Avatar del estudiante guardado en este navegador (no hace falta cuenta). */
import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_STUDENT, sanitizeAvatar, type AvatarConfig } from "./types";

const KEY = "avatar:v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: AvatarConfig | null } | null = null;

function read(): AvatarConfig | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return null;
  }
  if (cache && cache.raw === raw) return cache.value;
  let value: AvatarConfig | null = null;
  try {
    value = raw ? sanitizeAvatar(JSON.parse(raw)) : null;
  } catch {
    value = null;
  }
  cache = { raw, value };
  return value;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveStudentAvatar(config: AvatarConfig | null) {
  try {
    if (config) localStorage.setItem(KEY, JSON.stringify(config));
    else localStorage.removeItem(KEY);
  } catch {
    /* almacenamiento lleno o bloqueado: el avatar dura lo que la pestaña */
  }
  listeners.forEach((l) => l());
}

/** Devuelve el avatar guardado (o null si aún no se ha creado) y una función para guardarlo. */
export function useStudentAvatar(): [AvatarConfig | null, (c: AvatarConfig | null) => void] {
  const value = useSyncExternalStore(subscribe, read, () => null);
  const save = useCallback((c: AvatarConfig | null) => saveStudentAvatar(c), []);
  return [value, save];
}

/** Avatar a mostrar: el guardado o uno neutro por defecto. */
export function useStudentAvatarOrDefault(): AvatarConfig {
  const [value] = useStudentAvatar();
  return value ?? DEFAULT_STUDENT;
}
