import type { Metadata } from "next";
import { Scale } from "lucide-react";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";

export const metadata: Metadata = {
  title: "Policy Centre",
  description: `Institutional policy versions and acknowledgements for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentPolicyCentrePage() {
  const user = await requireAuthenticatedUser();
  const supabase = await createServerSupabaseClient();

  const [{ data: policiesRaw }, { data: acksRaw }] = await Promise.all([
    supabase
      .from("policy_versions")
      .select("id, policy_code, version_label, title, summary, effective_from")
      .eq("is_active", true)
      .order("effective_from", { ascending: false }),
    supabase
      .from("policy_acknowledgements")
      .select("policy_version_id, acknowledged_at")
      .eq("user_id", user.id),
  ]);

  const ackMap = new Map<string, string>();
  for (const a of (acksRaw ?? []) as Array<{
    policy_version_id: string;
    acknowledged_at: string;
  }>) {
    ackMap.set(a.policy_version_id, a.acknowledged_at);
  }

  const policies = (policiesRaw ?? []) as Array<{
    id: string;
    policy_code: string;
    version_label: string;
    title: string;
    summary: string | null;
    effective_from: string;
  }>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Policy Centre</h1>
        <p className="text-sm text-muted-foreground">
          Active global Quad AI placement, attendance, and Trust Score policies.
        </p>
      </div>

      {policies.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">No active policy versions</CardTitle>
            <CardDescription>
              Published institutional policy documents will appear here once
              activated by governance administrators.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="space-y-4">
          {policies.map((p) => {
            const ackAt = ackMap.get(p.id);
            return (
              <Card key={p.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Scale className="size-4" aria-hidden="true" />
                      <span>
                        {p.title} ({p.version_label})
                      </span>
                    </CardTitle>
                    <Badge variant={ackAt ? "default" : "outline"}>
                      {ackAt ? "Acknowledged" : "Active Policy"}
                    </Badge>
                  </div>
                  <CardDescription>
                    Effective {formatIstDateTime(p.effective_from)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p>
                    {p.summary ??
                      "Official institutional policy governed centrally across Bengaluru, Patna, and Mangalore."}
                  </p>
                  {ackAt && (
                    <p className="text-xs">
                      Acknowledged on {formatIstDateTime(ackAt)}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
