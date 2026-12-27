"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  MapPin,
  Search,
} from "lucide-react";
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
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";
import {
  formatCompensationInr,
  type OpportunityBoardItem,
} from "@/lib/student/opportunities-helpers";

const PAGE_SIZE = 9;

export function OpportunitiesBoardView({
  campusName,
  initialOpportunities,
}: {
  campusName: string;
  initialOpportunities: OpportunityBoardItem[];
}) {
  const [items, setItems] =
    useState<OpportunityBoardItem[]>(initialOpportunities);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [eligibilityFilter, setEligibilityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [sortBy, setSortBy] = useState<string>("deadline_asc");
  const [page, setPage] = useState(1);
  const [selectedDrive, setSelectedDrive] =
    useState<OpportunityBoardItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => {
        if (q) {
          const hay =
            `${item.title} ${item.companyName} ${item.roleTitle} ${item.location ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (typeFilter !== "all" && item.employmentType !== typeFilter) {
          return false;
        }
        if (tierFilter !== "all" && item.driveTier !== tierFilter) {
          return false;
        }
        if (eligibilityFilter === "eligible" && !item.isStudentEligible) {
          return false;
        }
        if (eligibilityFilter === "bookmarked" && !item.isBookmarked) {
          return false;
        }
        if (statusFilter === "active" && item.isExpired) return false;
        if (statusFilter === "expired" && !item.isExpired) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "ctc_desc") {
          return (b.fixedCtcInr ?? -1) - (a.fixedCtcInr ?? -1);
        }
        if (sortBy === "latest") {
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        }
        return (
          new Date(a.applicationDeadline).getTime() -
          new Date(b.applicationDeadline).getTime()
        );
      });
  }, [
    items,
    search,
    typeFilter,
    tierFilter,
    eligibilityFilter,
    statusFilter,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  async function toggleBookmark(driveId: string, currentlyBookmarked: boolean) {
    setItems((prev) =>
      prev.map((d) =>
        d.id === driveId ? { ...d, isBookmarked: !currentlyBookmarked } : d
      )
    );

    const res = await fetch("/api/student/opportunity-bookmarks", {
      method: currentlyBookmarked ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ driveId }),
    });

    if (!res.ok) {
      setItems((prev) =>
        prev.map((d) =>
          d.id === driveId ? { ...d, isBookmarked: currentlyBookmarked } : d
        )
      );
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Opportunities Board
        </h1>
        <p className="text-sm text-muted-foreground">
          Published internships, full-time roles, and placement drives for{" "}
          {campusName}. Deadlines shown in IST.
        </p>
      </div>

      {/* Search, Filters & Sort */}
      <Card>
        <CardContent className="grid gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              aria-label="Search opportunities"
              placeholder="Search company, role, location..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <Select
            value={typeFilter}
            onValueChange={(v) => {
              if (v) {
                setTypeFilter(v);
                setPage(1);
              }
            }}
          >
            <SelectTrigger aria-label="Filter by employment type">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="internship">Internship</SelectItem>
              <SelectItem value="full_time">Full-time</SelectItem>
              <SelectItem value="ppo_conversion">PPO</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={tierFilter}
            onValueChange={(v) => {
              if (v) {
                setTierFilter(v);
                setPage(1);
              }
            }}
          >
            <SelectTrigger aria-label="Filter by drive tier">
              <SelectValue placeholder="Drive Tier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tiers</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="standard">Standard</SelectItem>
              <SelectItem value="premium">Premium</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={eligibilityFilter}
            onValueChange={(v) => {
              if (v) {
                setEligibilityFilter(v);
                setPage(1);
              }
            }}
          >
            <SelectTrigger aria-label="Filter by eligibility or bookmark">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Drives</SelectItem>
              <SelectItem value="eligible">Eligible Only</SelectItem>
              <SelectItem value="bookmarked">Bookmarked</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={sortBy}
            onValueChange={(v) => {
              if (v) setSortBy(v);
            }}
          >
            <SelectTrigger aria-label="Sort opportunities">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="deadline_asc">Deadline (Soonest)</SelectItem>
              <SelectItem value="latest">Latest Posted</SelectItem>
              <SelectItem value="ctc_desc">Compensation (High–Low)</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
        <div className="flex items-center justify-between border-t border-border px-6 py-2.5 text-xs text-muted-foreground">
          <span>
            Showing {pagedItems.length} of {filtered.length} opportunities
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={statusFilter === "active" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => {
                setStatusFilter("active");
                setPage(1);
              }}
            >
              Active
            </Button>
            <Button
              type="button"
              variant={statusFilter === "expired" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => {
                setStatusFilter("expired");
                setPage(1);
              }}
            >
              Expired
            </Button>
          </div>
        </div>
      </Card>

      {/* Opportunity Cards */}
      {pagedItems.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">No opportunities found</CardTitle>
            <CardDescription>
              {statusFilter === "active"
                ? "No published, active drives match your current filters for this campus."
                : "No expired drives match your filters."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pagedItems.map((drive) => (
            <Card key={drive.id} className="flex flex-col justify-between">
              <CardHeader className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary" className="capitalize">
                      {drive.driveTier}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      {drive.employmentType.replace("_", " ")}
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={
                      drive.isBookmarked
                        ? "Remove bookmark"
                        : "Bookmark opportunity"
                    }
                    onClick={() => toggleBookmark(drive.id, drive.isBookmarked)}
                  >
                    <Bookmark
                      className={`size-4 ${drive.isBookmarked ? "fill-current text-primary" : ""}`}
                    />
                  </Button>
                </div>

                <div>
                  <CardTitle className="text-base">{drive.roleTitle}</CardTitle>
                  <CardDescription className="mt-0.5 flex items-center gap-1.5">
                    <Building2 className="size-3.5" aria-hidden="true" />
                    <span>{drive.companyName}</span>
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent className="space-y-2 text-xs text-muted-foreground">
                {drive.location && (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{drive.location}</span>
                  </p>
                )}
                <p className="flex items-center gap-1.5">
                  <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Compensation: {formatCompensationInr(drive.fixedCtcInr)}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Deadline: {formatIstDateTime(drive.applicationDeadline)}
                  </span>
                </p>
                <p>Eligibility: {drive.eligibilitySummary}</p>
                <div className="pt-1">
                  <Badge
                    variant={
                      drive.isExpired
                        ? "secondary"
                        : drive.isStudentEligible
                          ? "default"
                          : "outline"
                    }
                  >
                    {drive.isExpired
                      ? "Expired"
                      : drive.hasApplied
                        ? "Applied"
                        : drive.isStudentEligible
                          ? "Eligible"
                          : "Not Eligible"}
                  </Badge>
                </div>
              </CardContent>

              <CardFooter className="gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  nativeButton={false}
                  render={<Link href={`/student/opportunities/${drive.id}`} />}
                >
                  View Details
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedDrive(drive)}
                >
                  Quick View
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Page {safePage} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Details Dialog */}
      <Dialog
        open={Boolean(selectedDrive)}
        onOpenChange={(open) => {
          if (!open) setSelectedDrive(null);
        }}
      >
        <DialogContent>
          {selectedDrive && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedDrive.roleTitle}</DialogTitle>
                <DialogDescription>
                  {selectedDrive.companyName} • {selectedDrive.title}
                </DialogDescription>
              </DialogHeader>
              <dl className="space-y-2.5 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Drive Category & Tier
                  </dt>
                  <dd className="capitalize">
                    {selectedDrive.driveTier} •{" "}
                    {selectedDrive.opportunityCategory.replace("_", " ")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Employment Type
                  </dt>
                  <dd className="capitalize">
                    {selectedDrive.employmentType.replace("_", " ")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Location</dt>
                  <dd>{selectedDrive.location ?? "Not specified"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Compensation
                  </dt>
                  <dd>{formatCompensationInr(selectedDrive.fixedCtcInr)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Application Deadline (IST)
                  </dt>
                  <dd>
                    {formatIstDateTime(selectedDrive.applicationDeadline)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Eligibility</dt>
                  <dd>
                    {selectedDrive.eligibilitySummary} (
                    {selectedDrive.eligibilityReason})
                  </dd>
                </div>
              </dl>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
