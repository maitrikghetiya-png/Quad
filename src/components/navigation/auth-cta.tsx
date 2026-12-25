import Link from "next/link";
import type { NavItem } from "@/config";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AuthCtaProps {
  items: NavItem[];
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
  className?: string;
}

/**
 * Data-driven Login and Register CTA group.
 */
export function AuthCta({
  items,
  orientation = "horizontal",
  onNavigate,
  className,
}: AuthCtaProps) {
  const loginItem = items.find((item) => item.href === "/login") ?? items[0];
  const registerItem =
    items.find((item) => item.href === "/register") ?? items[1];

  return (
    <div
      className={cn(
        "flex items-center gap-2",
        orientation === "vertical" && "flex-col items-stretch",
        className
      )}
    >
      {loginItem && (
        <Button
          variant={orientation === "vertical" ? "outline" : "ghost"}
          size="sm"
          nativeButton={false}
          render={
            <Link href={loginItem.href} onClick={onNavigate} />
          }
        >
          {loginItem.label}
        </Button>
      )}
      {registerItem && (
        <Button
          size="sm"
          nativeButton={false}
          render={
            <Link href={registerItem.href} onClick={onNavigate} />
          }
        >
          {registerItem.label}
        </Button>
      )}
    </div>
  );
}
