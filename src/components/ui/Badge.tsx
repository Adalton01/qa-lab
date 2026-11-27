import type { HTMLAttributes } from "react";

type BadgeTone = "blue" | "green" | "orange" | "red" | "purple" | "neutral";

const tones: Record<BadgeTone, string> = {
  blue: "bg-accent-blue-soft text-accent-blue",
  green: "bg-accent-green-soft text-accent-green",
  orange: "bg-accent-orange-soft text-accent-orange",
  red: "bg-accent-red-soft text-accent-red",
  purple: "bg-accent-purple-soft text-accent-purple",
  neutral: "bg-surface-elevated text-text-secondary border border-border-strong",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = "neutral", className = "", ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]} ${className}`.trim()}
      {...props}
    />
  );
}
