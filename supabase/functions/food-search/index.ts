import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

type SearchResult = {
  fdcId: number;
  description: string;
  dataType?: string;
  brandOwner?: string | null;
};

type NutrientPayload = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar: number;
  sodium: number;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const USDA_API_BASE = "https://api.nal.usda.gov/fdc/v1";

const nutrientIds = {
  calories: [1008, 2047],
  protein: [1003],
  carbs: [1005],
  fat: [1004],
  sugar: [2000, 1063],
  sodium: [1093],
};

const toNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

type FoodNutrient = {
  nutrientId?: number;
  nutrient?: { id?: number; number?: string };
  amount?: number;
  value?: number;
};

const getNutrientId = (item: FoodNutrient) => {
  if (typeof item.nutrientId === "number") {
    return item.nutrientId;
  }

  if (typeof item.nutrient?.id === "number") {
    return item.nutrient.id;
  }

  const numberValue = Number(item.nutrient?.number);
  return Number.isFinite(numberValue) ? numberValue : null;
};

const getNutrientAmount = (item: FoodNutrient) => {
  if (typeof item.amount === "number") {
    return item.amount;
  }

  if (typeof item.value === "number") {
    return item.value;
  }

  return null;
};

const pickNutrient = (foodNutrients: FoodNutrient[], ids: number[]) => {
  for (const id of ids) {
    const match = foodNutrients.find((item) => getNutrientId(item) === id);
    const amount = match ? getNutrientAmount(match) : null;

    if (typeof amount === "number") {
      return amount;
    }
  }

  return 0;
};

serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const apiKey = Deno.env.get("USDA_API_KEY");
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "Missing USDA API key" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await request.json();
    const action = body?.action;

    if (action === "search") {
      const query = String(body?.query ?? "").trim();
      if (!query) {
        return new Response(JSON.stringify({ error: "Query is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const response = await fetch(`${USDA_API_BASE}/foods/search?api_key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          pageSize: 12,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        console.error("USDA search failed", response.status, text);
        return new Response(
          JSON.stringify({
            error: "USDA search failed",
            status: response.status,
            body: text,
          }),
          {
            status: 502,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const payload = await response.json();
      const foods = (payload?.foods ?? []) as Array<SearchResult>;
      const results = foods.map((food) => ({
        fdcId: food.fdcId,
        description: food.description,
        dataType: food.dataType,
        brandOwner: food.brandOwner ?? null,
      }));

      return new Response(JSON.stringify({ results }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "details") {
      const fdcId = Number(body?.fdcId);
      if (!Number.isFinite(fdcId)) {
        return new Response(JSON.stringify({ error: "fdcId is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const response = await fetch(`${USDA_API_BASE}/food/${fdcId}?api_key=${apiKey}`);
      if (!response.ok) {
        const text = await response.text();
        console.error("USDA detail failed", response.status, text);
        return new Response(
          JSON.stringify({
            error: "USDA detail failed",
            status: response.status,
            body: text,
          }),
          {
            status: 502,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const food = await response.json();
      const foodNutrients = (food?.foodNutrients ?? []) as FoodNutrient[];

      const nutrients: NutrientPayload = {
        calories: toNumber(pickNutrient(foodNutrients, nutrientIds.calories)),
        protein: toNumber(pickNutrient(foodNutrients, nutrientIds.protein)),
        carbs: toNumber(pickNutrient(foodNutrients, nutrientIds.carbs)),
        fat: toNumber(pickNutrient(foodNutrients, nutrientIds.fat)),
        sugar: toNumber(pickNutrient(foodNutrients, nutrientIds.sugar)),
        sodium: toNumber(pickNutrient(foodNutrients, nutrientIds.sodium)),
      };

      if (nutrients.calories <= 0) {
        const computedCalories =
          nutrients.protein * 4 + nutrients.carbs * 4 + nutrients.fat * 9;

        if (computedCalories > 0) {
          nutrients.calories = Math.round(computedCalories);
        }
      }

      return new Response(
        JSON.stringify({
          fdcId,
          description: food?.description ?? "",
          nutrients,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ error: "Unsupported action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
