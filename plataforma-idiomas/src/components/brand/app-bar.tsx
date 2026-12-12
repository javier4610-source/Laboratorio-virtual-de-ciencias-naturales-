"use client";
/**
 * Barra superior común: marca, módulos con icono (el actual resaltado) y tema claro/oscuro.
 * Los enlaces conservan el idioma (y el nivel, donde aplica) que el estudiante tiene elegido.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/brand/logo";
import { AvatarPortrait } from "@/components/avatar/portrait";
import { useStudentAvatar } from "@/lib/avatar/store";
import { DEFAULT_STUDENT } from "@/lib/avatar/types";
import { accentStyle, MODULES, type ModuleKey } from "@/lib/modules";
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";
import { cn } from "@/lib/utils";

export function AppBar({ language, level, inScene = false, className }: {
  language?: TargetLanguage; level?: CefrLevel; inScene?: boolean; className?: string;
}) {
  const pathname = usePathname() ?? "/";
  const { resolvedTheme, setTheme } = useTheme();
  const [avatar] = useStudentAvatar();
  const current = MODULES.find((m) => pathname.replace(/\/$/, "").endsWith(`/${m.key}`))?.key as ModuleKey | undefined;

  return (
    <div className={cn("sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md", className)} role="region" aria-label="Barra superior" data-testid="app-bar">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2">
        <Link href="/" className="mr-2 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Academia Lía · inicio">
          <Wordmark className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
        </Link>
        <nav aria-label="Módulos" className="-mx-1 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
          {MODULES.map((m) => {
            const active = m.key === current;
            const Icon = m.icon;
            const testId = m.key === "roleplay" && inScene ? "scenarios-link" : m.testId;
            return (
              <Link
                key={m.key}
                href={m.href(language, m.key === "aula" || m.key === "vocabulario" || m.key === "curso" ? level : undefined)}
                style={accentStyle(m.accent)}
                aria-current={active ? "page" : undefined}
                title={m.label}
                data-testid={testId}
                className={cn(
                  "group flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors",
                  active ? "accent-chip" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className={cn("size-4", !active && "accent-text opacity-80 group-hover:opacity-100")} />
                <span className={cn(active ? "inline" : "hidden lg:inline")}>{m.short}</span>
              </Link>
            );
          })}
        </nav>
        <Link
          href={language ? `/avatar?lang=${language}` : "/avatar"}
          aria-current={pathname.replace(/\/$/, "").endsWith("/avatar") ? "page" : undefined}
          title={avatar ? `Tu avatar: ${avatar.name || "editar"}` : "Crea tu avatar"}
          data-testid="avatar-link"
          className="relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="sr-only">{avatar ? "Editar tu avatar" : "Crear tu avatar"}</span>
          <AvatarPortrait config={avatar ?? DEFAULT_STUDENT} size={34} className={cn("ring-2 ring-border", !avatar && "opacity-70 grayscale")} />
          {!avatar && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-brand-gradient ring-2 ring-background" aria-hidden />}
        </Link>
        <Button variant="ghost" size="icon-sm" aria-label="Cambiar tema claro/oscuro" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          <Sun className="hidden dark:block" />
          <Moon className="dark:hidden" />
        </Button>
      </div>
    </div>
  );
}
