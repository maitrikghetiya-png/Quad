"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatIstDateTime } from "@/lib/student/dashboard-helpers";

export type StudentDocCategory =
  | "student_cv"
  | "certificate"
  | "academic_document"
  | "identity_document"
  | "placement_document";

export interface StudentDocumentRow {
  id: string;
  documentType: StudentDocCategory;
  storageObjectKey: string;
  mimeType: string;
  fileSizeBytes: number;
  verificationStatus: string;
  createdAt: string;
}

const CATEGORY_LABELS: Record<StudentDocCategory, string> = {
  student_cv: "Resume / CV",
  certificate: "Academic Certificate",
  academic_document: "Mark Sheet / Academic Document",
  identity_document: "Identity Document",
  placement_document: "Approved Placement Document",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isPreviewableMime(mime: string): boolean {
  return (
    mime === "application/pdf" ||
    mime === "image/png" ||
    mime === "image/jpeg"
  );
}

export function DocumentCentreView({
  studentId,
  initialDocuments,
}: {
  studentId: string;
  initialDocuments: StudentDocumentRow[];
}) {
  const [documents, setDocuments] =
    useState<StudentDocumentRow[]>(initialDocuments);
  const [category, setCategory] = useState<StudentDocCategory>("student_cv");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string>("");
  const [loadingDocId, setLoadingDocId] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback({ type: "error", text: "Please choose a file to upload." });
      return;
    }

    setUploading(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("category", category);
      formData.append("ownerEntityId", studentId);
      formData.append("file", selectedFile);
      if (replaceTargetId) {
        formData.append("replaceDocumentId", replaceTargetId);
      }

      const res = await fetch("/api/storage/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        objectKey?: string;
        document?: {
          id: string;
          document_type: StudentDocCategory;
          mime_type: string;
          file_size_bytes: number;
          verification_status: string;
          created_at: string;
        } | null;
      };

      if (!res.ok || !data.objectKey) {
        setFeedback({
          type: "error",
          text: data.error ?? "Upload failed validation or authorization.",
        });
        return;
      }

      const newRow: StudentDocumentRow = {
        id: data.document?.id ?? crypto.randomUUID(),
        documentType: data.document?.document_type ?? category,
        storageObjectKey: data.objectKey,
        mimeType: data.document?.mime_type ?? selectedFile.type,
        fileSizeBytes: data.document?.file_size_bytes ?? selectedFile.size,
        verificationStatus: data.document?.verification_status ?? "pending",
        createdAt: data.document?.created_at ?? new Date().toISOString(),
      };

      setDocuments((prev) => [
        newRow,
        ...prev.filter((d) => d.id !== replaceTargetId),
      ]);
      setSelectedFile(null);
      setReplaceTargetId(null);
      setFeedback({
        type: "success",
        text: replaceTargetId
          ? "Document replaced securely in private storage."
          : "Document uploaded securely to private storage.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while uploading document.",
      });
    } finally {
      setUploading(false);
    }
  }

  async function requestSignedUrl(
    doc: StudentDocumentRow,
    mode: "preview" | "download"
  ) {
    setLoadingDocId(doc.id);
    setFeedback(null);

    try {
      const res = await fetch("/api/storage/signed-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: doc.documentType,
          objectKey: doc.storageObjectKey,
          expiresInSeconds: 60,
        }),
      });
      const data = (await res.json()) as {
        signedUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.signedUrl) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to generate expiring signed URL.",
        });
        return;
      }

      if (mode === "preview") {
        setPreviewMime(doc.mimeType);
        setPreviewUrl(data.signedUrl);
      } else {
        window.open(data.signedUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while requesting document access.",
      });
    } finally {
      setLoadingDocId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Document Centre
        </h1>
        <p className="text-sm text-muted-foreground">
          Upload and manage your private CVs, certificates, mark sheets, and
          placement documents. All files are stored in private buckets and
          accessed via short-lived signed URLs.
        </p>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-border bg-muted/50 text-foreground"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Upload className="size-4" aria-hidden="true" />
            <span>
              {replaceTargetId ? "Replace Document" : "Upload New Document"}
            </span>
          </CardTitle>
          <CardDescription>
            Accepted formats: PDF/DOCX for Resume & Placement documents;
            PDF/PNG/JPEG for Certificates, Mark Sheets & Identity documents (max
            10 MB).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleUpload}
            className="grid gap-4 sm:grid-cols-3 sm:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="docCategory">Document Category</Label>
              <Select
                value={category}
                onValueChange={(val) => {
                  if (val) setCategory(val as StudentDocCategory);
                }}
              >
                <SelectTrigger id="docCategory">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student_cv">Resume / CV</SelectItem>
                  <SelectItem value="certificate">
                    Academic Certificate
                  </SelectItem>
                  <SelectItem value="academic_document">
                    Mark Sheet / Academic Document
                  </SelectItem>
                  <SelectItem value="identity_document">
                    Identity Document (if required)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="docFile">Select File</Label>
              <Input
                id="docFile"
                type="file"
                accept=".pdf,.docx,.png,.jpg,.jpeg"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={uploading}>
                {uploading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : replaceTargetId ? (
                  "Upload Replacement"
                ) : (
                  "Upload Document"
                )}
              </Button>
              {replaceTargetId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReplaceTargetId(null)}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="size-4" aria-hidden="true" />
            <span>Your Uploaded Documents</span>
          </CardTitle>
          <CardDescription>
            Documents are verified by authorized campus staff.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No documents uploaded yet. Use the form above to upload your CV or
              academic records.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Category</TableHead>
                    <TableHead>Type & Size</TableHead>
                    <TableHead>Upload Date (IST)</TableHead>
                    <TableHead>Verification</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documents.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell className="font-medium">
                        {CATEGORY_LABELS[doc.documentType] ?? doc.documentType}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {doc.mimeType} • {formatFileSize(doc.fileSizeBytes)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatIstDateTime(doc.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {doc.verificationStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          {isPreviewableMime(doc.mimeType) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={loadingDocId === doc.id}
                              onClick={() => requestSignedUrl(doc, "preview")}
                            >
                              <Eye className="size-3.5" aria-hidden="true" />
                              <span className="sr-only sm:not-sr-only sm:ml-1">
                                Preview
                              </span>
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={loadingDocId === doc.id}
                            onClick={() => requestSignedUrl(doc, "download")}
                          >
                            <Download className="size-3.5" aria-hidden="true" />
                            <span className="sr-only sm:not-sr-only sm:ml-1">
                              Download
                            </span>
                          </Button>
                          {doc.documentType !== "placement_document" && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setCategory(doc.documentType);
                                setReplaceTargetId(doc.id);
                              }}
                            >
                              <RefreshCw
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              <span className="sr-only sm:not-sr-only sm:ml-1">
                                Replace
                              </span>
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(previewUrl)}
        onOpenChange={(open) => {
          if (!open) setPreviewUrl(null);
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Document Preview</DialogTitle>
            <DialogDescription>
              Temporary 60-second signed preview URL. Never share externally.
            </DialogDescription>
          </DialogHeader>
          {previewUrl &&
            (previewMime === "application/pdf" ? (
              <iframe
                src={previewUrl}
                title="Document preview"
                className="h-[65vh] w-full rounded-md border border-border"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Student document preview"
                className="max-h-[65vh] w-full rounded-md object-contain"
              />
            ))}
        </DialogContent>
      </Dialog>
    </div>
  );
}
