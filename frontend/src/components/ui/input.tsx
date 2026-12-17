import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        "flex h-9 w-full rounded-md border border-[#ded8cc] bg-white px-3 py-2 text-sm text-[#181715] placeholder:text-[#9b9488] transition-colors focus:border-[#d95338] focus:outline-none focus:ring-2 focus:ring-[#d95338]/15 disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
});
Input.displayName = "Input";
