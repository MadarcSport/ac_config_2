import { climateCatalog } from "@/lib/climateCatalog";

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const invalid = (field: string) =>
    Response.json({ error: `Invalid filter: ${field}` }, { status: 400 });
  for (const key of params.keys()) {
    const value = params.get(key)!.trim();
    if (!value || params.getAll(key).length !== 1) return invalid(key);
    if (key === "id" || key === "brand") continue;
    if (
      !["minCoolingKw", "maxCoolingKw"].includes(key) ||
      !/^(?:\d+\.?\d*|\.\d+)$/.test(value) ||
      !Number.isFinite(Number(value))
    )
      return invalid(key);
  }
  const min = Number(params.get("minCoolingKw") ?? 0);
  const max = Number(params.get("maxCoolingKw") ?? Infinity);
  if (min > max) return invalid("minCoolingKw > maxCoolingKw");
  const brand = params.get("brand")?.trim().toLowerCase();
  const id = params.get("id")?.trim();
  const bounded = params.has("minCoolingKw") || params.has("maxCoolingKw");
  const products = climateCatalog.filter(
    (product) =>
      (!brand || product.brand.toLowerCase() === brand) &&
      (!id || product.id === id) &&
      (!bounded ||
        (product.nominalCoolingKw !== null &&
          product.nominalCoolingKw >= min &&
          product.nominalCoolingKw <= max)),
  );
  return Response.json({
    products,
    brands: [...new Set(climateCatalog.map((p) => p.brand))],
  });
}
