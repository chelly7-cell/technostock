import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

type Context = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const category = String(body.category ?? "Other").trim();
    const unit = String(body.unit ?? "pcs").trim();
    const minQuantity = Number(body.min_quantity ?? 2);
    const description = String(body.description ?? "").trim();

    if (
      !name ||
      !unit ||
      !Number.isInteger(minQuantity) ||
      minQuantity < 0
    ) {
      return NextResponse.json(
        { error: "Please check the material information." },
        { status: 400 }
      );
    }

    const { data: material, error } = await supabase
      .from("materials")
      .update({
        name,
        category,
        unit,
        min_quantity: minQuantity,
        description,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await supabase.from("stock_movements").insert({
      material_id: material.id,
      material_name: material.name,
      movement_type: "UPDATE",
      quantity: 0,
      note: "Material details updated",
    });

    return NextResponse.json({ material });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not update material.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_: Request, context: Context) {
  try {
    const { id } = await context.params;

    const { data: material, error: findError } = await supabase
      .from("materials")
      .select("id, name, quantity")
      .eq("id", id)
      .single();

    if (findError) throw findError;

    const { error } = await supabase.from("materials").delete().eq("id", id);

    if (error) throw error;

    await supabase.from("stock_movements").insert({
      material_id: null,
      material_name: material.name,
      movement_type: "DELETE",
      quantity: material.quantity,
      note: "Material deleted",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not delete material.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}