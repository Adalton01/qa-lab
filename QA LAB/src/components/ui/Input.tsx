import { type InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, className = "", id, ...props },
  ref,
) {
  const inputId = id ?? props.name;
  return (
    <label className="block text-sm" htmlFor={inputId}>
      {label ? <span className="mb-1 block font-medium text-text-primary">{label}</span> : null}
      <input
        ref={ref}
        id={inputId}
        className={`w-full rounded-lg border bg-bg-primary px-3 py-2 text-text-primary placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${error ? "border-accent-red" : "border-border-strong"} ${className}`.trim()}
        {...props}
      />
      {error ? <span className="mt-1 block text-xs text-accent-red">{error}</span> : hint ? <span className="mt-1 block text-xs text-text-muted">{hint}</span> : null}
    </label>
  );
});
