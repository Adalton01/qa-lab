import type { HTMLAttributes } from "react";

type AlertTone = "info" | "success" | "warning" | "danger" | "complementary";

const tones: Record<AlertTone, string> = {
  info: "border-accent-blue/30 bg-accent-blue-soft text-text-primary",
  success: "border-accent-green/30 bg-accent-green-soft text-text-primary",
  warning: "border-accent-orange/30 bg-accent-orange-soft text-text-primary",
  danger: "border-accent-red/30 bg-accent-red-soft text-text-primary",
  complementary: "border-accent-purple/30 bg-accent-purple-soft text-text-primary",
};

interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  title?: string;
}

export function Alert({ tone = "info", title, className = "", children, ...props }: AlertProps) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`rounded-lg border px-4 py-3 text-sm ${tones[tone]} ${className}`.trim()}
      {...props}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <div className={title ? "mt-1 text-text-secondary" : "text-text-secondary"}>{children}</div> : null}
    </div>
  );
}
