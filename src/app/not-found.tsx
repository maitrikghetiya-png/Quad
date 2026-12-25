import Link from "next/link";
import { PageWrapper } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function NotFound() {
  return (
    <PageWrapper className="flex min-h-[60vh] items-center justify-center">
      <Card variant="elevated" className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2">
            <Badge variant="secondary">404 · Page Not Found</Badge>
          </div>
          <CardTitle>This page could not be found</CardTitle>
          <CardDescription>
            The route you requested does not exist or has not been published yet.
          </CardDescription>
        </CardHeader>
        <CardFooter className="gap-2">
          <Button nativeButton={false} render={<Link href="/" />}>
            Return Home
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href="/login" />}>
            Go to Login
          </Button>
        </CardFooter>
      </Card>
    </PageWrapper>
  );
}
