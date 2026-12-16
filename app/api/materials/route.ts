import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const category = String(body.category ?? "Other").trim();
    const unit = String(body.unit ?? "pcs").trim();
    const quantity = Number(body.quantity ?? 0);
    const minQuantity = Number(body.min_quantity ?? 2);
    const description = String(body.description ?? "").trim();

    if (!name || !Number.isInteger(quantity) || quantity < 0) {
      return NextResponse.json(
        { error: "Enter a valid material name and quantity." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(minQuantity) || minQuantity < 0 || !unit) {
      return NextResponse.json(
        { error: "Enter a valid unit and minimum quantity." },
        { status: 400 }
      );
    }

    const { data: material, error } = await supabase
      .from("materials")
      .insert({
        name,
        category,
        unit,
        quantity,
        min_quantity: minQuantity,
        description,
      })
      .select()
      .single();

    if (error) throw error;

    const { error: historyError } = await supabase
      .from("stock_movements")
      .insert({
        material_id: material.id,
        material_name: material.name,
        movement_type: "CREATE",
        quantity,
        note: "Material created",
      });

    if (historyError) throw historyError;

    return NextResponse.json({ material }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not create material.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}