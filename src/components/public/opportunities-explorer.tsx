"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Info, MapPin, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type OpportunityCategory =
  | "Internship"
  | "Full-time job"
  | "Part-time opportunity"
  | "Hackathon"
  | "Workshop"
  | "Competition";

export interface SampleOpportunity {
  id: string;
  roleTitle: string;
  companyName: string;
  category: OpportunityCategory;
  campus: "Bengaluru" | "Patna" | "Mangalore" | "All Campuses";
  programme: "B.Tech" | "BBA" | "All Programmes";
  deadline: string;
  description: string;
}

const OPPORTUNITY_CATEGORIES: OpportunityCategory[] = [
  "Internship",
  "Full-time job",
  "Part-time opportunity",
  "Hackathon",
  "Workshop",
  "Competition",
];

const SAMPLE_OPPORTUNITIES: SampleOpportunity[] = [
  {
    id: "sample-1",
    roleTitle: "Software Engineering Intern (Sample)",
    companyName: "Sample Partner Organization A (Demo)",
    category: "Internship",
    campus: "Bengaluru",
    programme: "B.Tech",
    deadline: "TBD — Sample Date",
    description:
      "Demonstrates how a Standard-tier campus internship listing appears with eligibility, campus scope, and application deadline.",
  },
  {
    id: "sample-2",
    roleTitle: "Graduate Product Analyst (Sample)",
    companyName: "Sample Partner Organization B (Demo)",
    category: "Full-time job",
    campus: "All Campuses",
    programme: "All Programmes",
    deadline: "TBD — Sample Date",
    description:
      "Demonstrates a final-year placement drive card showing fixed CTC tier classification and multi-campus eligibility.",
  },
  {
    id: "sample-3",
    roleTitle: "Campus Tech Ambassador (Sample)",
    companyName: "Sample Partner Organization C (Demo)",
    category: "Part-time opportunity",
    campus: "Patna",
    programme: "BBA",
    deadline: "TBD — Sample Date",
    description:
      "Demonstrates a part-time student engagement opportunity filtered by campus and academic programme.",
  },
  {
    id: "sample-4",
    roleTitle: "AI Systems Buildathon (Sample)",
    companyName: "Sample Partner Organization D (Demo)",
    category: "Hackathon",
    campus: "Bengaluru",
    programme: "B.Tech",
    deadline: "TBD — Sample Date",
    description:
      "Demonstrates an opt-in hackathon team slot listing with 48-hour withdrawal notice policy reminders.",
  },
  {
    id: "sample-5",
    roleTitle: "Industry Resume & Interview Clinic (Sample)",
    companyName: "QuadX Career Prep (Demo)",
    category: "Workshop",
    campus: "Mangalore",
    programme: "All Programmes",
    deadline: "TBD — Sample Date",
    description:
      "Demonstrates a career preparation workshop listing with campus attendance tracking.",
  },
  {
    id: "sample-6",
    roleTitle: "National Case Strategy Challenge (Sample)",
    companyName: "Sample Partner Organization E (Demo)",
    category: "Competition",
    campus: "All Campuses",
    programme: "BBA",
    deadline: "TBD — Sample Date",
    description:
      "Demonstrates an external competition registered through QUAD CSE.",
  },
];

/**
 * Client-side searchable and filterable opportunities explorer (clearly labelled sample data).
 */
export function OpportunitiesExplorer() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedCampus, setSelectedCampus] = useState<string>("all");
  const [selectedProgramme, setSelectedProgramme] = useState<string>("all");
  const [activeItem, setActiveItem] = useState<SampleOpportunity | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SAMPLE_OPPORTUNITIES.filter((item) => {
      const matchesSearch =
        !q ||
        item.roleTitle.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      const matchesType =
        selectedType === "all" || item.category === selectedType;
      const matchesCampus =
        selectedCampus === "all" ||
        item.campus === selectedCampus ||
        item.campus === "All Campuses";
      const matchesProgramme =
        selectedProgramme === "all" ||
        item.programme === selectedProgramme ||
        item.programme === "All Programmes";
      return matchesSearch && matchesType && matchesCampus && matchesProgramme;
    });
  }, [searchQuery, selectedType, selectedCampus, selectedProgramme]);

  return (
    <div className="space-y-8">
      {/* Sample data notice */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-lg border border-dashed border-border bg-muted/40 p-4 text-sm"
      >
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">Sample Data Mode:</span>{" "}
          The listings below are clearly labelled placeholders demonstrating
          search, filtering, and card layout. Live drives and student
          applications connect in Phases 7–8.
        </p>
      </div>

      {/* Search and filters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search opportunities"
            placeholder="Search role, company, or keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>

        <Select
          value={selectedType}
          onValueChange={(v) => setSelectedType(v ?? "all")}
        >
          <SelectTrigger aria-label="Filter by opportunity type" className="w-full">
            <SelectValue placeholder="All opportunity types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Opportunity Types</SelectItem>
            {OPPORTUNITY_CATEGORIES.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={selectedCampus}
          onValueChange={(v) => setSelectedCampus(v ?? "all")}
        >
          <SelectTrigger aria-label="Filter by campus" className="w-full">
            <SelectValue placeholder="All campuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Campuses</SelectItem>
            <SelectItem value="Bengaluru">Bengaluru</SelectItem>
            <SelectItem value="Patna">Patna</SelectItem>
            <SelectItem value="Mangalore">Mangalore</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={selectedProgramme}
          onValueChange={(v) => setSelectedProgramme(v ?? "all")}
        >
          <SelectTrigger aria-label="Filter by programme" className="w-full">
            <SelectValue placeholder="All programmes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Programmes</SelectItem>
            <SelectItem value="B.Tech">B.Tech</SelectItem>
            <SelectItem value="BBA">BBA</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results grid */}
      {filtered.length === 0 ? (
        <Card variant="muted">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              No matching sample opportunities found
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setSelectedType("all");
                setSelectedCampus("all");
                setSelectedProgramme("all");
              }}
            >
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <Card key={item.id} variant="elevated">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="secondary">{item.category}</Badge>
                  <Badge variant="outline">Sample</Badge>
                </div>
                <CardTitle className="pt-1">{item.roleTitle}</CardTitle>
                <CardDescription>{item.companyName}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 space-y-3">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {item.campus}
                  </span>
                  <span>·</span>
                  <span>{item.programme}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Calendar className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>Deadline: {item.deadline}</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setActiveItem(item)}
                >
                  View details
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Details modal (read-only preview; no fake submission) */}
      <Dialog
        open={!!activeItem}
        onOpenChange={(open) => {
          if (!open) setActiveItem(null);
        }}
      >
        <DialogContent>
          {activeItem && (
            <>
              <DialogHeader>
                <div className="mb-1 flex items-center gap-2">
                  <Badge variant="secondary">{activeItem.category}</Badge>
                  <Badge variant="outline">Sample Listing</Badge>
                </div>
                <DialogTitle>{activeItem.roleTitle}</DialogTitle>
                <DialogDescription>{activeItem.companyName}</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>{activeItem.description}</p>
                <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs space-y-1">
                  <p>
                    <strong className="text-foreground">Campus:</strong>{" "}
                    {activeItem.campus}
                  </p>
                  <p>
                    <strong className="text-foreground">Programme:</strong>{" "}
                    {activeItem.programme}
                  </p>
                  <p>
                    <strong className="text-foreground">Deadline:</strong>{" "}
                    {activeItem.deadline}
                  </p>
                </div>
                <p className="text-xs">
                  Applications are submitted inside the authenticated Student
                  Portal once live drives are connected.
                </p>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setActiveItem(null)}
                >
                  Close
                </Button>
                <Button nativeButton={false} render={<Link href="/login" />}>
                  Login to Apply
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
