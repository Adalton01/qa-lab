import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ModuleDetailClient } from "./ModuleDetailClient";

async function ModuleContent({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params;
  const id = Number(moduleId);
  if (!Number.isInteger(id)) notFound();
  return <ModuleDetailClient moduleId={id} />;
}

export default function ModulePage({ params }: { params: Promise<{ moduleId: string }> }) {
  return (
    <Suspense fallback={<div className="text-sm text-text-secondary">Carregando módulo...</div>}>
      <ModuleContent params={params} />
    </Suspense>
  );
}
