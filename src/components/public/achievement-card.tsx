import { Award, Calendar, ExternalLink, ImageIcon, MapPin } from "lucide-react";
import type { CampusCode } from "@/types";
import { CAMPUSES } from "@/config";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type AchievementCategory =
  | "Hackathons"
  | "Technical competitions"
  | "Projects"
  | "Internships"
  | "Certifications"
  | "Placements"
  | "Other achievements";

export interface AchievementItem {
  id: string;
  title: string;
  category: AchievementCategory;
  campus: CampusCode;
  date: string;
  studentName?: string;
  studentConsentApproved: boolean;
  imageUrl?: string;
  certificateLabel?: string;
  isDemo?: boolean;
}

/**
 * Reusable Achievement Card supporting consent-gated student names, campus, date, image, and certificate placeholders.
 */
export function AchievementCard({ item }: { item: AchievementItem }) {
  const campusName = CAMPUSES[item.campus].name;

  return (
    <Card variant="elevated" className="pt-0">
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-1.5 border-b border-border bg-muted/40 px-4 text-center">
        <ImageIcon className="size-5 text-muted-foreground" aria-hidden="true" />
        <span className="text-xs text-muted-foreground">
          {item.imageUrl ? "Achievement Image" : "Achievement Image Placeholder"}
        </span>
      </div>

      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="secondary">{item.category}</Badge>
          {item.isDemo && <Badge variant="outline">Demo</Badge>}
        </div>
        <CardTitle className="pt-1">{item.title}</CardTitle>
        <CardDescription>
          {item.studentConsentApproved && item.studentName
            ? item.studentName
            : "Student Name Withheld (Consent Pending)"}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <MapPin className="size-3.5" aria-hidden="true" />
          <span>{campusName}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Calendar className="size-3.5" aria-hidden="true" />
          <span>{item.date}</span>
        </div>
      </CardContent>

      <CardFooter className="justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Award className="size-3.5" aria-hidden="true" />
          <span>{item.certificateLabel ?? "Certificate Placeholder"}</span>
        </span>
        <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden="true" />
      </CardFooter>
    </Card>
  );
}
