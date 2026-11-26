import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-pumpkin text-white shadow-[0_4px_0_#9a3412] active:translate-y-[2px] active:shadow-[0_2px_0_#9a3412]",
  secondary: "bg-white text-bark border-2 border-bark/15 shadow-[0_3px_0_rgba(124,45,18,0.15)] active:translate-y-[2px]",
  ghost: "bg-transparent text-bark/80 underline-offset-4 hover:underline",
  danger: "bg-cranberry text-white shadow-[0_4px_0_#881337] active:translate-y-[2px] active:shadow-[0_2px_0_#881337]",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`min-h-[52px] w-full rounded-2xl px-5 text-lg font-semibold transition disabled:opacity-50 disabled:pointer-events-none ${VARIANTS[variant]} ${className}`}
    />
  );
}

export const buttonClass = (variant: Variant = "primary", extra = "") =>
  `flex min-h-[52px] w-full items-center justify-center rounded-2xl px-5 text-lg font-semibold transition ${VARIANTS[variant]} ${extra}`;
