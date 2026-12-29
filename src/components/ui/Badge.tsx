import type { ReactNode } from "react";

export type BadgeTone = "teal" | "blue" | "amber" | "emerald" | "rose" | "slate";

interface BadgeProps {
  tone?: BadgeTone;
  className?: string;
  title?: string;
  children: ReactNode;
}

export function Badge({ tone = "slate", className, title, children }: BadgeProps) {
  const classes = ["badge", `badge-${tone}`, className].filter(Boolean).join(" ");
  return (
    <span className={classes} title={title}>
      {children}
    </span>
  );
}
