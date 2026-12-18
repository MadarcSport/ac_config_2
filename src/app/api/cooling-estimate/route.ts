import {
  CoolingEstimateInputError,
  estimateCooling,
} from "@/lib/coolingEstimate";

export async function POST(request: Request) {
  try {
    return Response.json(estimateCooling(await request.json()));
  } catch (error) {
    if (error instanceof SyntaxError)
      return Response.json(
        { error: "Invalid JSON request body." },
        { status: 400 },
      );
    if (error instanceof CoolingEstimateInputError)
      return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
