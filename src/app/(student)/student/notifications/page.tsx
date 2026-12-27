import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import {
  NotificationsView,
  type StudentNotificationRow,
} from "@/components/student/notifications-view";

export const metadata: Metadata = {
  title: "Notifications",
  description: `In-app notification centre for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentNotificationsPage() {
  const user = await requireAuthenticatedUser();
  const supabase = await createServerSupabaseClient();

  const { data: rowsRaw } = await supabase
    .from("notifications")
    .select("id, category, title, body, action_url, read_at, created_at")
    .eq("recipient_user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const notifications: StudentNotificationRow[] = (
    (rowsRaw ?? []) as Array<{
      id: string;
      category: string;
      title: string;
      body: string;
      action_url: string | null;
      read_at: string | null;
      created_at: string;
    }>
  ).map((n) => ({
    id: n.id,
    category: n.category,
    title: n.title,
    body: n.body,
    actionUrl: n.action_url,
    readAt: n.read_at,
    createdAt: n.created_at,
  }));

  return <NotificationsView initialNotifications={notifications} />;
}
