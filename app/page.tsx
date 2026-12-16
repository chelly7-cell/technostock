
import { supabase } from "@/lib/supabase";
import InventoryDashboard from "@/components/inventory-dashboard";

export const instant = false;

export default async function Home() {
  const [{ data: materials, error: materialsError }, { data: movements }] =
    await Promise.all([
      supabase.from("materials").select("*").order("name"),
      supabase
        .from("stock_movements")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  if (materialsError) {
    throw new Error(`Could not load materials: ${materialsError.message}`);
  }

  return (
    <InventoryDashboard
      initialMaterials={materials ?? []}
      initialMovements={movements ?? []}
    />
  );
}
