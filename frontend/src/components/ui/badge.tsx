import * as React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | "emerald" | "amber" | "rose" | "sky";
}

const tones: Record<NonNullable<BadgeProps["tone"]>, string> = {
  neutral: "bg-[#f3efe7] text-[#5e5950] border-[#e4ded2]",
  emerald: "bg-[#eef7f1] text-[#286646] border-[#c8e4d3]",
  amber: "bg-[#fdf6e9] text-[#9a6315] border-[#f0dcb4]",
  rose: "bg-[#fdf1ee] text-[#b93822] border-[#f2cbc3]",
  sky: "bg-[#eef5fb] text-[#245e8f] border-[#c7def2]",
};

export function Badge({
  className,
  tone = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}
