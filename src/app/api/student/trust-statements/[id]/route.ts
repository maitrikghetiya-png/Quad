import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  requireAuthenticatedUser,
  SupabaseServiceError,
} from "@/lib/supabase";
import { sanitizeSpreadsheetCell } from "@/lib/imports/student-import";

/**
 * GET /api/student/trust-statements/[id]
 * Authorized downloadable Trust Score statement for the owning student only (RLS-enforced).
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();
    const { id } = await context.params;

    const { data: registry } = await supabase
      .from("student_registry")
      .select("id, roll_number, full_name")
      .eq("user_id", user.id)
      .maybeSingle();

    const reg = registry as {
      id: string;
      roll_number: string;
      full_name: string;
    } | null;

    if (!reg) {
      return NextResponse.json(
        { error: "Student record not found." },
        { status: 404 }
      );
    }

    const { data: statementRaw } = await supabase
      .from("trust_statements")
      .select(
        "id, student_id, statement_period_start, statement_period_end, opening_balance, closing_balance, standing_at_close, generated_at"
      )
      .eq("id", id)
      .eq("student_id", reg.id)
      .maybeSingle();

    const st = statementRaw as {
      id: string;
      statement_period_start: string;
      statement_period_end: string;
      opening_balance: number;
      closing_balance: number;
      standing_at_close: string;
      generated_at: string;
    } | null;

    if (!st) {
      return NextResponse.json(
        { error: "Trust statement not found or access denied." },
        { status: 404 }
      );
    }

    const { data: txRaw } = await supabase
      .from("trust_transactions")
      .select(
        "sequence_number, transaction_type, points_delta, balance_after, reason, created_at"
      )
      .eq("student_id", reg.id)
      .gte("created_at", `${st.statement_period_start}T00:00:00.000Z`)
      .lte("created_at", `${st.statement_period_end}T23:59:59.999Z`)
      .order("sequence_number", { ascending: true });

    const header = [
      "student_id",
      "student_name",
      "period_start",
      "period_end",
      "opening_balance",
      "closing_balance",
      "standing_at_close",
      "sequence_number",
      "transaction_type",
      "points_delta",
      "balance_after",
      "reason",
      "created_at_utc",
    ].join(",");

    const txRows = (txRaw ?? []) as Array<{
      sequence_number: number;
      transaction_type: string;
      points_delta: number;
      balance_after: number;
      reason: string;
      created_at: string;
    }>;

    const lines =
      txRows.length === 0
        ? [
            [
              sanitizeSpreadsheetCell(reg.roll_number),
              sanitizeSpreadsheetCell(reg.full_name),
              sanitizeSpreadsheetCell(st.statement_period_start),
              sanitizeSpreadsheetCell(st.statement_period_end),
              sanitizeSpreadsheetCell(st.opening_balance),
              sanitizeSpreadsheetCell(st.closing_balance),
              sanitizeSpreadsheetCell(st.standing_at_close),
              "",
              "no_transactions",
              "0",
              sanitizeSpreadsheetCell(st.closing_balance),
              "No ledger transactions in this statement period",
              sanitizeSpreadsheetCell(st.generated_at),
            ].join(","),
          ]
        : txRows.map((tx) =>
            [
              sanitizeSpreadsheetCell(reg.roll_number),
              sanitizeSpreadsheetCell(reg.full_name),
              sanitizeSpreadsheetCell(st.statement_period_start),
              sanitizeSpreadsheetCell(st.statement_period_end),
              sanitizeSpreadsheetCell(st.opening_balance),
              sanitizeSpreadsheetCell(st.closing_balance),
              sanitizeSpreadsheetCell(st.standing_at_close),
              sanitizeSpreadsheetCell(tx.sequence_number),
              sanitizeSpreadsheetCell(tx.transaction_type),
              sanitizeSpreadsheetCell(tx.points_delta),
              sanitizeSpreadsheetCell(tx.balance_after),
              sanitizeSpreadsheetCell(tx.reason),
              sanitizeSpreadsheetCell(tx.created_at),
            ].join(",")
          );

    const csv = [header, ...lines].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="trust-statement-${st.statement_period_start}-to-${st.statement_period_end}.csv"`,
      },
    });
  } catch (error) {
    if (error instanceof SupabaseServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to export Trust Score statement." },
      { status: 500 }
    );
  }
}
