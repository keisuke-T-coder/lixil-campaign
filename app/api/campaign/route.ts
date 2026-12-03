import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import {
  createSupabaseServerClient,
  isSupabaseConfigured
} from "../../lib/supabase/server";

const CAMPAIGN_ID = "2026_SUMMER";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      mock: true,
      message: "Supabase is not configured. The existing UI mock remains active."
    });
  }

  try {
    const supabase = createSupabaseServerClient();
    const campaignId = request.nextUrl.searchParams.get("campaignId");
    if (!campaignId) {
      const result = await supabase.from("campaigns")
        .select("id, name, start_date, end_date")
        .is("archived_at", null)
        .order("start_date", { ascending: false });
      if (result.error) throw result.error;
      return NextResponse.json({ ok: true, campaigns: result.data });
    }
    const [campaigns, rules, staff, products, progress, summaries, ranking, records, configuration] =
      await Promise.all([
        supabase.from("campaigns").select("*").eq("id", campaignId).is("archived_at", null).single(),
        supabase.from("campaign_rules").select("*").eq("campaign_id", campaignId).maybeSingle(),
        supabase.from("staff").select("*").eq("active", true).order("display_order"),
        supabase.from("products").select("*").eq("active", true).order("display_order"),
        supabase
          .from("v_staff_product_progress")
          .select("*")
          .eq("campaign_id", campaignId),
        supabase.from("v_staff_campaign_summary").select("*").eq("campaign_id", campaignId),
        supabase.from("v_ecoaqua_ranking").select("*").eq("campaign_id", campaignId),
        supabase
          .from("sales_records")
          .select(
            "id, sold_on, quantity, product_code_snapshot, product_name_snapshot, variant_name_snapshot, list_price_snapshot, discount_rate, sales_amount, usage_period, replacement_reason, notes, created_at, staff(name), products(product_group_id)"
          )
          .eq("campaign_id", campaignId)
          .order("created_at", { ascending: false }),
        supabase.from("campaign_configurations").select("catalog,rules").eq("campaign_id", campaignId).maybeSingle()
      ]);

    const firstError = [
      campaigns.error,
      rules.error,
      staff.error,
      products.error,
      progress.error,
      summaries.error,
      ranking.error,
      records.error,
      configuration.error
    ].find(Boolean);

    if (firstError) {
      throw firstError;
    }

    return NextResponse.json({
      ok: true,
      campaignId,
      campaigns: campaigns.data,
      campaignRules: rules.data,
      staff: staff.data,
      products: products.data,
      catalog: configuration.data?.catalog ?? [],
      progressRules: configuration.data?.rules ?? null,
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
    const campaignId = typeof body.campaignId === "string" ? body.campaignId : CAMPAIGN_ID;
    const campaign = await supabase.from("campaigns").select("id,start_date,end_date")
      .eq("id", campaignId).is("archived_at", null).maybeSingle();
    if (campaign.error) throw campaign.error;
    if (!campaign.data) return NextResponse.json({ ok: false, message: "販売先のキャンペーンが見つかりません。" }, { status: 404 });
    const staffName = String(data["担当者名"] ?? "");
    const productCode = String(data["品番"] ?? "");
    const masterCode = String(data["マスタ品番"] || productCode);
    let productResult;
    if (campaignId === CAMPAIGN_ID) {
      productResult = await supabase.from("products").select("*").eq("code", masterCode).eq("active", true).single();
    } else {
      const config = await supabase.from("campaign_configurations").select("catalog").eq("campaign_id", campaignId).maybeSingle();
      if (config.error) throw config.error;
      const item = (config.data?.catalog as { code: string; category: string; name: string; price: number }[] | undefined)
        ?.find((entry) => entry.code === masterCode);
      if (!item || productCode !== masterCode || !Number.isSafeInteger(item.price) || item.price < 0) {
        return NextResponse.json({ ok: false, message: "キャンペーンの対象商品を選び直してください。" }, { status: 400 });
      }
      const group = item.category === "脱臭" ? "deodorant" : item.category === "エコアクア" ? "ecoaqua" :
        item.name.includes("サティス") ? "satis" : item.name.includes("アメージュ") ? "ameju" :
        item.name.includes("プレアス") ? "pleat" : item.name.includes("リフレッシュ") ? "refresh" :
        item.name.includes("シート") ? "seat" : "otherToilet";
      const scopedCode = "campaign:" + createHash("sha256").update(JSON.stringify([campaignId, item.code, item.name, item.price, group])).digest("hex");
      productResult = await supabase.from("products").upsert({
        code: scopedCode, product_group_id: group, name: item.name, variant_name: item.name, list_price: item.price, active: false
      }, { onConflict: "code" }).select("*").single();
    }
    const staffResult = await supabase.from("staff").select("id").eq("name", staffName).eq("active", true).single();

    if (staffResult.error) throw staffResult.error;
    if (productResult.error) throw productResult.error;

    const product = productResult.data;
    const isDeodorant = product.product_group_id === "deodorant";
    const discountRateText = String(data["値引率"] ?? "").replace("%", "").trim();
    const discountRate = discountRateText === "" ? null : Number(discountRateText);

    const soldOn = String(data["販売日"] ?? "");
    const quantity = Number(data["数量"] ?? 1);
    const amount = isDeodorant ? 0 : Number(data["販売金額"]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(soldOn) || (campaignId !== CAMPAIGN_ID && (soldOn < campaign.data.start_date || soldOn > campaign.data.end_date)) ||
        !Number.isInteger(quantity) || quantity < 1 || quantity > 2147483647 ||
        !Number.isSafeInteger(amount) || amount < 0) {
      return NextResponse.json({ ok: false, message: "販売日をキャンペーン期間内に設定し、数量と金額を確認してください。" }, { status: 400 });
    }
    const record = {
      campaign_id: campaignId,
      staff_id: staffResult.data.id,
      product_id: product.id,
      sold_on: soldOn,
      quantity,
      product_code_snapshot: productCode,
      product_name_snapshot: product.name,
      variant_name_snapshot: product.variant_name,
      list_price_snapshot: product.list_price,
      discount_rate: isDeodorant ? 0 : discountRate,
      sales_amount: amount,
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

    const soldOn = String(data.sold_on ?? "");
    const quantity = Number(data.quantity);
    const discountRate = Number(data.discount_rate);
    const salesAmount = Number(data.sales_amount);
    if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(soldOn) ||
        !Number.isInteger(quantity) || quantity < 1 || quantity > 2147483647 ||
        !Number.isFinite(discountRate) || discountRate < 0 || discountRate > 100 ||
        data.sales_amount === "" || !Number.isSafeInteger(salesAmount) || salesAmount < 0 ||
        !["5年未満", "6〜9年", "10年以上"].includes(data.usage_period)) {
      return NextResponse.json({ ok: false, message: "販売日・数量・金額などの入力を確認してください。" }, { status: 400 });
    }

    const result = await createSupabaseServerClient()
      .from("sales_records")
      .update({
        sold_on: soldOn,
        quantity,
        discount_rate: discountRate,
        sales_amount: salesAmount,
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
