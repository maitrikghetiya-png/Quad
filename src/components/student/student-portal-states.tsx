import Link from "next/link";
import { AlertCircle, Inbox, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function PortalLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading portal content">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

export function PortalEmptyState({
  title,
  description,
  ctaLabel,
  ctaHref,
}: {
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Inbox className="size-5" aria-hidden="true" />
        </div>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {ctaLabel && ctaHref && (
        <CardFooter>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={ctaHref} />}
          >
            {ctaLabel}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

export function PortalErrorState({
  title = "Unable to load this section",
  description = "An unexpected error occurred while loading your portal data. Please try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <Card role="alert">
      <CardHeader>
        <div className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
          <AlertCircle className="size-5" aria-hidden="true" />
        </div>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {onRetry && (
        <CardFooter>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

export function PortalAccessDenied({
  title = "Access restricted",
  description = "Your account does not currently have verified student portal access for this resource.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Card role="alert">
      <CardHeader>
        <div className="flex size-10 items-center justify-center rounded-lg bg-muted text-foreground">
          <ShieldAlert className="size-5" aria-hidden="true" />
        </div>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">
        If you believe this is an error, contact your campus Student Success or
        Administration desk.
      </CardContent>
    </Card>
  );
}
