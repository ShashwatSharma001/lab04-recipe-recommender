/** Parse a comma-separated ingredient string into a clean array. */
export function parseIngredients(input) {
return (input || "")
.split(",")
.map(s => s.trim().toLowerCase())
.filter(Boolean);
}


/** Extract diet filters from a submitted FormData (values: vegetarian, vegan, gluten-free). */
export function dietFiltersFromForm(fd) {
const diets = fd.getAll("diet");
return diets.map(String);
}


/**
* Infer basic diet tags from a list of ingredients.
* This is a naive heuristic intended only for demo-level filtering.
*/
export function inferDietTagsFromIngredients(ingredients) {
const set = new Set(ingredients.map(s => s.toLowerCase()));
const meat = ["chicken", "beef", "pork", "lamb", "fish", "shrimp", "bacon", "ham", "turkey"]; // basic
const gluten = ["wheat", "barley", "rye", "breadcrumbs", "pasta", "flour"];


const isVegetarian = !meat.some(m => Array.from(set).some(i => i.includes(m)));
const isVegan = isVegetarian && !Array.from(set).some(i => /egg|milk|cheese|butter|yogurt|honey/.test(i));
const isGlutenFree = !gluten.some(g => Array.from(set).some(i => i.includes(g)));


const tags = [];
if (isVegetarian) tags.push("vegetarian");
if (isVegan) tags.push("vegan");
if (isGlutenFree) tags.push("gluten-free");
return tags;
}