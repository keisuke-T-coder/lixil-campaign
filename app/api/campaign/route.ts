import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  isSupabaseConfigured
} from "../../lib/supabase/server";

const CAMPAIGN_ID = "2026_SUMMER";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      mock: true,
      message: "Supabase is not configured. The existing UI mock remains active."
    });
  }

  try {
    const supabase = createSupabaseServerClient();
    const [campaigns, rules, staff, products, progress, summaries, ranking, records] =
      await Promise.all([
        supabase.from("campaigns").select("*").order("display_order"),
        supabase.from("campaign_rules").select("*").eq("campaign_id", CAMPAIGN_ID).single(),
        supabase.from("staff").select("*").eq("active", true).order("display_order"),
        supabase.from("products").select("*").eq("active", true).order("display_order"),
        supabase
          .from("v_staff_product_progress")
          .select("*")
          .eq("campaign_id", CAMPAIGN_ID),
        supabase.from("v_staff_campaign_summary").select("*").eq("campaign_id", CAMPAIGN_ID),
        supabase.from("v_ecoaqua_ranking").select("*").eq("campaign_id", CAMPAIGN_ID),
        supabase
          .from("sales_records")
          .select(
            "id, sold_on, quantity, product_code_snapshot, product_name_snapshot, variant_name_snapshot, list_price_snapshot, discount_rate, sales_amount, usage_period, replacement_reason, notes, created_at, staff(name), products(product_group_id)"
          )
          .eq("campaign_id", CAMPAIGN_ID)
          .order("created_at", { ascending: false })
      ]);

    const firstError = [
      campaigns.error,
      rules.error,
      staff.error,
      products.error,
      progress.error,
      summaries.error,
      ranking.error,
      records.error
    ].find(Boolean);

    if (firstError) {
      throw firstError;
    }

    return NextResponse.json({
      ok: true,
      campaigns: campaigns.data,
      campaignRules: rules.data,
      staff: staff.data,
      products: products.data,
      progress: progress.data,
      summaries: summaries.data,
      ranking: ranking.data,
      records: records.data
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      mock: true,
      message: "Supabase is not configured. No record was saved."
    });
  }

  try {
    const body = await request.json();
    if (body.action !== "create") {
      return NextResponse.json({ ok: false, message: "Unsupported action." }, { status: 400 });
    }

    const data = body.data ?? {};
    const supabase = createSupabaseServerClient();
    const staffName = String(data["担当者名"] ?? "");
    const productCode = String(data["品番"] ?? "");
    const isDeodorant = String(data["商品カテゴリ"] ?? "") === "脱臭";
    const masterCode =
      String(data["マスタ品番"] ?? "") ||
      (productCode.startsWith("CW-") ? productCode : productCode);

    const [staffResult, productResult] = await Promise.all([
      supabase.from("staff").select("id").eq("name", staffName).eq("active", true).single(),
      supabase.from("products").select("*").eq("code", masterCode).eq("active", true).single()
    ]);

    if (staffResult.error) throw staffResult.error;
    if (productResult.error) throw productResult.error;

    const product = productResult.data;
    const discountRateText = String(data["値引率"] ?? "").replace("%", "").trim();
    const discountRate = discountRateText === "" ? null : Number(discountRateText);

    const record = {
      campaign_id: CAMPAIGN_ID,
      staff_id: staffResult.data.id,
      product_id: product.id,
      sold_on: String(data["販売日"] ?? ""),
      quantity: Number(data["数量"] ?? 1),
      product_code_snapshot: productCode,
      product_name_snapshot: String(data["商品名"] ?? product.name),
      variant_name_snapshot: product.variant_name,
      list_price_snapshot: Number(data["商品定価"] ?? product.list_price),
      discount_rate: isDeodorant ? 0 : discountRate,
      sales_amount: isDeodorant ? 0 : Number(data["販売金額"] ?? 0),
      usage_period: isDeodorant ? "5年未満" : String(data["使用年数"] ?? ""),
      replacement_reason: isDeodorant ? "" : String(data["交換理由"] ?? ""),
      notes: String(data["備考"] ?? "")
    };

    const result = await supabase.from("sales_records").insert(record).select().single();
    if (result.error) throw result.error;

    return NextResponse.json({ ok: true, record: result.data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, message: "Supabase is not configured." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const data = body.data ?? {};
    const id = String(body.id ?? "");

    if (!id) {
      return NextResponse.json({ ok: false, message: "Record ID is required." }, { status: 400 });
    }

    const result = await createSupabaseServerClient()
      .from("sales_records")
      .update({
        sold_on: String(data.sold_on ?? ""),
        quantity: Number(data.quantity ?? 1),
        discount_rate: Number(data.discount_rate),
        sales_amount: Number(data.sales_amount ?? 0),
        usage_period: String(data.usage_period ?? ""),
        replacement_reason: String(data.replacement_reason ?? ""),
        notes: String(data.notes ?? ""),
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .eq("campaign_id", CAMPAIGN_ID)
      .select()
      .single();

    if (result.error) throw result.error;
    return NextResponse.json({ ok: true, record: result.data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, message: "Supabase is not configured." }, { status: 400 });
  }

  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ ok: false, message: "Record ID is required." }, { status: 400 });
    }

    const result = await createSupabaseServerClient()
      .from("sales_records")
      .delete()
      .eq("id", id)
      .eq("campaign_id", CAMPAIGN_ID);

    if (result.error) throw result.error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return NextResponse.json({ ok: false, message }, { status: 502 });
}
