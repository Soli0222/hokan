import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variantClasses: Record<Variant, string> = {
  primary: "bg-brand text-on-brand shadow-rim hover:bg-brand-hover",
  secondary: "bg-surface-1 text-ink shadow-rim hover:bg-stripe",
  ghost: "text-ink-2 hover:bg-surface-2 hover:text-ink",
  danger: "bg-surface-1 text-critical shadow-rim hover:bg-critical/10",
};

const baseClass =
  "inline-flex max-w-full min-w-0 min-h-11 items-center justify-center gap-2 rounded-s px-4 py-2 text-center text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }
>(function Button({ className, variant = "primary", ...props }, ref) {
  return (
    <button
      ref={ref}
      className={cn(
        baseClass,
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
});

export const IconButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; "aria-label": string }
>(function IconButton({ className, variant = "ghost", "aria-label": ariaLabel, ...props }, ref) {
  return (
    <button
      ref={ref}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius-s)] transition disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
});
