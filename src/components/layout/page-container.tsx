import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

/**
 * Responsive main content container aligned to the 7xl grid.
 */
export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8",
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * Shared vertical page wrapper for consistent section spacing across viewports.
 */
export function PageWrapper({ children, className }: PageContainerProps) {
  return (
    <PageContainer className={cn("py-6 sm:py-8 lg:py-10", className)}>
      {children}
    </PageContainer>
  );
}
