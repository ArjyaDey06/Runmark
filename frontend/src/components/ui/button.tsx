import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
}

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-[#181715] text-[#faf8f5] hover:bg-[#2c2a26] shadow-sm font-medium",
  secondary:
    "bg-[#efeae1] text-[#181715] hover:bg-[#e5dfd3] border border-[#ddd6c9] font-medium",
  outline:
    "bg-white text-[#181715] border border-[#e2ddd3] hover:bg-[#f6f3ec] hover:border-[#cfc8ba] font-medium",
  ghost:
    "bg-transparent text-[#666158] hover:text-[#181715] hover:bg-[#efeae1]/70",
  danger:
    "bg-[#fdf2f0] text-[#b93822] border border-[#f2cbc4] hover:bg-[#fae3df]",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs rounded-md",
  md: "h-9 px-4 text-sm rounded-md",
  lg: "h-11 px-5 text-sm rounded-lg",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center gap-2 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#d95338]/30 disabled:opacity-50 disabled:pointer-events-none",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
