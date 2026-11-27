import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLesson, getModule } from "@/content/curriculum";
import { LessonClassroom } from "@/components/classroom/LessonClassroom";
import { formatLessonLabel } from "@/lib/formatters/labels";

async function LessonContent({ params }: { params: Promise<{ moduleId: string; lessonId: string }> }) {
  const { moduleId, lessonId } = await params;
  const id = Number(moduleId);
  if (!Number.isInteger(id)) notFound();
  const mod = getModule(id);
  const lesson = getLesson(id, lessonId);
  if (!mod || !lesson) notFound();

  return (
    <div className="space-y-4">
      <nav className="text-sm text-text-muted">
        <Link href="/formacao" className="text-accent-blue hover:underline">Minha formação</Link>
        <span className="mx-2">/</span>
        <Link href={`/formacao/${mod.id}`} className="text-accent-blue hover:underline">Módulo {mod.id}</Link>
        <span className="mx-2">/</span>
        <span className="text-text-secondary">{formatLessonLabel(lesson.id)}</span>
      </nav>
      <LessonClassroom moduleId={mod.id} moduleTitle={mod.title} lesson={lesson} />
    </div>
  );
}

export default function LessonPage({ params }: { params: Promise<{ moduleId: string; lessonId: string }> }) {
  return (
    <Suspense fallback={<div className="text-sm text-text-secondary">Carregando aula...</div>}>
      <LessonContent params={params} />
    </Suspense>
  );
}
