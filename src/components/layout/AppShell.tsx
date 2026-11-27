import { Suspense } from "react";
import { AccessibilityControls } from "./AccessibilityControls";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg-primary lg:flex">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-text-primary focus:ring-2 focus:ring-focus-ring"
      >
        Pular para o conteúdo principal
      </a>
      <Suspense fallback={<div className="hidden w-72 shrink-0 border-r border-border-subtle bg-bg-secondary lg:block" aria-hidden />}>
        <Sidebar />
      </Suspense>
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="pointer-events-none sticky top-0 z-20 border-b border-border-subtle bg-bg-primary/90 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="pointer-events-none pl-24 lg:pl-0">
              <p className="text-sm font-medium text-text-primary">QA LAB</p>
              <p className="text-xs text-text-secondary">
                Plataforma de formação, simulação profissional e avaliação de competências em Quality Assurance.
              </p>
            </div>
            <div className="pointer-events-auto">
              <AccessibilityControls />
            </div>
          </div>
        </header>
        <main id="conteudo-principal" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
