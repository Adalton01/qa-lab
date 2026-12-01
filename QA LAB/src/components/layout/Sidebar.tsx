"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const activeHref = NAV_ITEMS.reduce<string | null>((best, item) => {
    const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (!matches) return best;
    if (!best || item.href.length > best.length) return item.href;
    return best;
  }, null);

  return (
    <>
      <button
        type="button"
        className="fixed left-4 top-4 z-50 inline-flex items-center gap-2 rounded-md border border-border-strong bg-surface px-3 py-2 text-sm font-medium text-text-primary shadow-sm lg:hidden"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="sidebar-nav"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
      >
        {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        Menu
      </button>

      {open && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          aria-label="Fechar menu"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        id="sidebar-nav"
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-72 border-r border-border-subtle bg-bg-secondary/98 backdrop-blur transition-transform duration-200 lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-full flex-col">
          <div className="border-b border-border-subtle px-5 py-5 pt-16 lg:pt-5">
            <Link
              href="/dashboard"
              className="block rounded-md focus-visible:outline-none"
              onClick={() => setOpen(false)}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-blue">
                QA LAB
              </p>
              <p className="mt-1 text-lg font-semibold text-text-primary">
                Formação em Quality Assurance
              </p>
              <p className="mt-1 text-sm text-text-secondary">
                Aprender, praticar e demonstrar competência.
              </p>
            </Link>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Menu principal">
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeHref === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm transition",
                        active
                          ? "bg-accent-blue-soft text-text-primary ring-1 ring-inset ring-accent-blue/40"
                          : "text-text-secondary hover:bg-surface hover:text-text-primary",
                      )}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          active ? "text-accent-blue" : "text-text-muted",
                        )}
                        aria-hidden="true"
                      />
                      <span>
                        <span className="block font-medium">{item.label}</span>
                        <span className="mt-0.5 block text-xs text-text-muted">
                          {item.description}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="border-t border-border-subtle px-4 py-4 text-xs text-text-muted">
            <p>Ambiente de aprendizagem e simulação profissional em QA.</p>
          </div>
        </div>
      </aside>
    </>
  );
}
