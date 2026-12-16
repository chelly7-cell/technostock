import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const materialId = String(body.material_id ?? "");
    const type = body.type;
    const quantity = Number(body.quantity);
    const note = String(body.note ?? "").trim();

    if (
      !materialId ||
      !["IN", "OUT"].includes(type) ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid stock movement information." },
        { status: 400 }
      );
    }

    const { data: material, error: findError } = await supabase
      .from("materials")
      .select("*")
      .eq("id", materialId)
      .single();

    if (findError) throw findError;

    const newQuantity =
      type === "IN"
        ? material.quantity + quantity
        : material.quantity - quantity;

    if (newQuantity < 0) {
      return NextResponse.json(
        { error: "Not enough stock available." },
        { status: 400 }
      );
    }

    const { error: updateError } = await supabase
      .from("materials")
      .update({
        quantity: newQuantity,
        updated_at: new Date().toISOString(),
      })
      .eq("id", materialId);

    if (updateError) throw updateError;

    const { error: historyError } = await supabase
      .from("stock_movements")
      .insert({
        material_id: materialId,
        material_name: material.name,
        movement_type: type,
        quantity,
        note,
      });

    if (historyError) throw historyError;

    return NextResponse.json({ success: true, quantity: newQuantity });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not update stock.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}