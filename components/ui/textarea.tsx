import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[96px] w-full rounded-lg border border-[#E5EBEF] bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#172B3A] transition-colors placeholder:text-[#718096]/70 focus-visible:border-[#18A999] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18A999]/20 disabled:cursor-not-allowed disabled:bg-[#F7F9FA] disabled:opacity-60",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

