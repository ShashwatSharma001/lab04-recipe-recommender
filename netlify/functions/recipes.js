// Netlify Function: /.netlify/functions/recipes
// Fetches TheMealDB by first ingredient, then narrows by additional ingredients and diet flags.

const THEMEALDB = {
  filterByIngredient: (i) =>
    `https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(i)}`,
  lookupById: (id) =>
    `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${encodeURIComponent(id)}`
};

/** Basic ingredient + diet filter against a meal detail object. */
function applyFiltersToMeal(detail, allIngredients, diets) {
  const ingredients = [];
  for (let k = 1; k <= 20; k++) {
    const ing = detail[`strIngredient${k}`];
    if (ing && ing.trim()) ingredients.push(ing.trim().toLowerCase());
  }

  // Ingredient inclusion: require at least 50% of requested ingredients to appear (rounded up), but never less than 1 match.
  const requested = allIngredients.map(s => s.toLowerCase());
  const matches = ingredients.filter(i => requested.some(req => i.includes(req))).length;
  const atLeast = Math.max(1, Math.ceil(requested.length * 0.5));
  if (matches < atLeast) return false;

  // Diets: naive heuristics
  const meat = ["chicken","beef","pork","lamb","fish","shrimp","bacon","ham","turkey"];
  const gluten = ["wheat","barley","rye","breadcrumbs","pasta","flour"];

  const contains = (list) => list.some(x => ingredients.some(i => i.includes(x)));

  for (const d of diets) {
    if (d === "vegetarian" && contains(meat)) return false;
    if (d === "vegan" && (contains(meat) || contains(["egg","milk","cheese","butter","yogurt","honey"]))) return false;
    if (d === "gluten-free" && contains(gluten)) return false;
  }
  return true;
}

export async function handler(event) {
  try {
    const url = new URL(
      event.rawUrl ||
      `https://dummy${event.path}${
        event.queryStringParameters
          ? "?" + new URLSearchParams(event.queryStringParameters)
          : ""
      }`
    );
    const ingredientsStr = url.searchParams.get("ingredients") || "";
    const dietsStr = url.searchParams.get("diets") || "";

    const ingredients = ingredientsStr.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
    const diets = dietsStr.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);

    if (!ingredients.length) {
      return { statusCode: 400, body: JSON.stringify({ error: "ingredients is required" }) };
    }

    // Start with the first ingredient using TheMealDB filter endpoint for efficiency
    const first = ingredients[0];
    const res = await fetch(THEMEALDB.filterByIngredient(first));
    if (!res.ok) throw new Error(`TheMealDB error ${res.status}`);
    const list = await res.json();
    const meals = list.meals || [];

    // Fetch details for top 20 candidates in parallel
    const pick = meals.slice(0, 20);
    const details = await Promise.all(
      pick.map(async (m) => {
        const r = await fetch(THEMEALDB.lookupById(m.idMeal));
        if (!r.ok) throw new Error(`Lookup failed ${r.status}`);
        const j = await r.json();
        return j.meals ? j.meals[0] : null;
      })
    );

    // Apply additional ingredient + diet filters
    let filtered = details.filter(Boolean).filter(d => applyFiltersToMeal(d, ingredients, diets));

    // Fallbacks: if nothing matched, relax ingredient matching, then diets-only, then raw
    if (filtered.length === 0 && ingredients.length > 1) {
      filtered = details.filter(Boolean).filter(d => applyFiltersToMeal(d, [ingredients[0]], diets));
    }
    if (filtered.length === 0 && diets.length > 0) {
      filtered = details.filter(Boolean).filter(d => applyFiltersToMeal(d, [], diets));
    }
    if (filtered.length === 0) {
      filtered = details.filter(Boolean).slice(0, 8);
    }

    // Add selected diet tags for UI
    const enriched = filtered.map(d => ({
      ...d,
      _dietTags: diets
    }));

    console.log({
      query: { ingredients, diets },
      candidates: details.filter(Boolean).length,
      kept: enriched.length
    });

    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ meals: enriched })
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: "Internal error" }) };
  }
}

export default { handler };
