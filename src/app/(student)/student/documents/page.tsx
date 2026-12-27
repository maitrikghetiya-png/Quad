import type { Metadata } from "next";
import { PLATFORM_NAME } from "@/lib/constants";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase";
import { PortalAccessDenied } from "@/components/student/student-portal-states";
import {
  DocumentCentreView,
  type StudentDocCategory,
  type StudentDocumentRow,
} from "@/components/student/document-centre-view";

export const metadata: Metadata = {
  title: "Document Centre",
  description: `Private student document centre for ${PLATFORM_NAME}.`,
  robots: { index: false, follow: false },
};

export default async function StudentDocumentsPage() {
  const user = await requireAuthenticatedUser();
  const supabase = await createServerSupabaseClient();

  const { data: registryRaw } = await supabase
    .from("student_registry")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  const studentId = (registryRaw as { id?: string } | null)?.id;
  if (!studentId) {
    return (
      <PortalAccessDenied
        title="Student record not yet linked"
        description="Your institutional student record must be provisioned before uploading or accessing private documents."
      />
    );
  }

  const { data: docsRaw } = await supabase
    .from("student_documents")
    .select(
      "id, document_type, storage_object_key, mime_type, file_size_bytes, verification_status, created_at"
    )
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });

  const documents: StudentDocumentRow[] = (
    (docsRaw ?? []) as Array<{
      id: string;
      document_type: StudentDocCategory;
      storage_object_key: string;
      mime_type: string;
      file_size_bytes: number;
      verification_status: string;
      created_at: string;
    }>
  ).map((d) => ({
    id: d.id,
    documentType: d.document_type,
    storageObjectKey: d.storage_object_key,
    mimeType: d.mime_type,
    fileSizeBytes: d.file_size_bytes,
    verificationStatus: d.verification_status,
    createdAt: d.created_at,
  }));

  return (
    <DocumentCentreView studentId={studentId} initialDocuments={documents} />
  );
}
