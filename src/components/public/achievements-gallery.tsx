"use client";

import { useMemo, useState } from "react";
import { Info } from "lucide-react";
import {
  AchievementCard,
  type AchievementCategory,
  type AchievementItem,
} from "./achievement-card";
import { Button } from "@/components/ui/button";

const CATEGORIES: AchievementCategory[] = [
  "Hackathons",
  "Technical competitions",
  "Projects",
  "Internships",
  "Certifications",
  "Placements",
  "Other achievements",
];

const DEMO_ACHIEVEMENTS: AchievementItem[] = [
  {
    id: "demo-ach-1",
    title: "National Hackathon Finalist (Demo)",
    category: "Hackathons",
    campus: "bengaluru",
    date: "Demo Date",
    studentConsentApproved: false,
    certificateLabel: "Demo Certificate Slot",
    isDemo: true,
  },
  {
    id: "demo-ach-2",
    title: "Algorithmic Programming Contest Rank (Demo)",
    category: "Technical competitions",
    campus: "bengaluru",
    date: "Demo Date",
    studentConsentApproved: false,
    certificateLabel: "Demo Certificate Slot",
    isDemo: true,
  },
  {
    id: "demo-ach-3",
    title: "Open-Source Capstone Systems Project (Demo)",
    category: "Projects",
    campus: "patna",
    date: "Demo Date",
    studentConsentApproved: false,
    certificateLabel: "Demo Project Link",
    isDemo: true,
  },
  {
    id: "demo-ach-4",
    title: "Summer Engineering Internship Completion (Demo)",
    category: "Internships",
    campus: "bengaluru",
    date: "Demo Date",
    studentConsentApproved: false,
    certificateLabel: "Demo Completion Record",
    isDemo: true,
  },
  {
    id: "demo-ach-5",
    title: "Cloud Architecture Certification (Demo)",
    category: "Certifications",
    campus: "mangalore",
    date: "Demo Date",
    studentConsentApproved: false,
    certificateLabel: "Demo Credential",
    isDemo: true,
  },
  {
    id: "demo-ach-6",
    title: "Final Placement Milestone (Demo)",
    category: "Placements",
    campus: "bengaluru",
    date: "Demo Date",
    studentConsentApproved: false,
    certificateLabel: "Demo Verification",
    isDemo: true,
  },
  {
    id: "demo-ach-7",
    title: "QuadX Peer Mentorship Recognition (Demo)",
    category: "Other achievements",
    campus: "bengaluru",
    date: "Demo Date",
    studentConsentApproved: false,
    certificateLabel: "Demo Recognition",
    isDemo: true,
  },
];

/**
 * Filterable student achievements gallery (visibly labelled demo records only).
 */
export function AchievementsGallery() {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const items = useMemo(() => {
    if (selectedCategory === "All") return DEMO_ACHIEVEMENTS;
    return DEMO_ACHIEVEMENTS.filter((i) => i.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="space-y-8">
      <div
        role="note"
        className="flex items-start gap-3 rounded-lg border border-dashed border-border bg-muted/40 p-4 text-sm"
      >
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">Demo Content Only:</span>{" "}
          Cards below are visibly labelled demo placeholders. Verified student
          achievements and names are published only after institutional
          verification and explicit student consent.
        </p>
      </div>

      {/* Category filter pills */}
      <div
        role="group"
        aria-label="Filter achievements by category"
        className="flex flex-wrap gap-2"
      >
        {["All", ...CATEGORIES].map((cat) => (
          <Button
            key={cat}
            size="sm"
            variant={selectedCategory === cat ? "default" : "outline"}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <AchievementCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
