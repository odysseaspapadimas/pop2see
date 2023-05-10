import * as React from "react";
import { cn } from "src/lib/utils";

const Container = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ children, className }, ref) => {
  return (
    <div ref={ref} className={cn("flex items-center px-4 h-[70px] max-w-5xl mx-auto", className)}>
      {children}
    </div>
  );
});

Container.displayName = "Container";
export default Container;
