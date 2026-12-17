
import { supabase } from "@/lib/supabase";
import InventoryDashboard from "@/components/inventory-dashboard";

export const instant = false;

export default async function Home() {
  const [
    { data: materials, error: materialsError },
    { data: movements, error: movementsError },
  ] = await Promise.all([
    supabase
      .from("materials")
      .select("*")
      .order("name"),

    supabase
      .from("stock_movements")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  if (materialsError) {
    console.error("Materials query error:", materialsError);
    throw new Error(
      `Could not load materials: ${materialsError.message}`
    );
  }

  if (movementsError) {
    console.error("Movements query error:", movementsError);
    throw new Error(
      `Could not load movements: ${movementsError.message}`
    );
  }

  return (
    <InventoryDashboard
      initialMaterials={materials ?? []}
      initialMovements={movements ?? []}
    />
  );
}
