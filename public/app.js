import { parseIngredients, dietFiltersFromForm } from "../src/utils.js";


const form = document.getElementById("search-form");
const resultsEl = document.getElementById("results");
const statusEl = document.getElementById("status");
const clearBtn = document.getElementById("clear");


function setStatus(msg) {
statusEl.textContent = msg || "";
}


function recipeCard(meal) {
const li = document.createElement("li");
li.className = "card bg-white rounded-2xl shadow overflow-hidden focus-within:ring-2 ring-indigo-400";
li.innerHTML = `
<img src="${meal.strMealThumb}" alt="Photo of ${meal.strMeal}" class="w-full h-44 object-cover" />
<div class="p-4 space-y-2">
<h3 class="font-semibold text-lg">${meal.strMeal}</h3>
${meal.strArea ? `<p class="text-sm text-slate-600">Region: ${meal.strArea}</p>` : ""}
<div class="flex gap-2 flex-wrap text-xs">
${(meal._dietTags || []).map(t => `<span class=\"px-2 py-0.5 rounded-full bg-slate-100 border\">${t}</span>`).join("")}
</div>
<div class="flex gap-2">
${meal.strSource ? `<a class="underline" href="${meal.strSource}" target="_blank" rel="noreferrer noopener">Source</a>` : ""}
${meal.strYoutube ? `<a class="underline" href="${meal.strYoutube}" target="_blank" rel="noreferrer noopener">YouTube</a>` : ""}
</div>
<button class="mt-2 border rounded-lg px-3 py-1 text-sm" data-fav>⭐ Save</button>
</div>
`;
li.querySelector('[data-fav]').addEventListener('click', () => {
const favs = JSON.parse(localStorage.getItem('favs') || '[]');
favs.push({ idMeal: meal.idMeal, strMeal: meal.strMeal, strMealThumb: meal.strMealThumb });
localStorage.setItem('favs', JSON.stringify(favs));
alert('Saved to favorites (local only).');
});
return li;
}


async function search(e) {
e.preventDefault();
const ingredients = parseIngredients(document.getElementById("ingredients").value);
const diets = dietFiltersFromForm(new FormData(form));
if (!ingredients.length) {
setStatus("Please enter at least one ingredient.");
return;
}
setStatus("Searching…");
resultsEl.innerHTML = "";
try {
const params = new URLSearchParams({ ingredients: ingredients.join(','), diets: diets.join(',') });
const res = await fetch(`/\.netlify/functions/recipes?${params.toString()}`);
if (!res.ok) throw new Error(`Server error ${res.status}`);
const data = await res.json();
if (!data.meals || !data.meals.length) {
setStatus("No matching recipes found. Try fewer filters or different ingredients.");
return;
}
setStatus(`Found ${data.meals.length} recipe(s).`);
data.meals.forEach(m => resultsEl.appendChild(recipeCard(m)));
} catch (err) {
console.error(err);
setStatus("Something went wrong. Please try again later.");
}
}


form.addEventListener("submit", search);
clearBtn.addEventListener("click", () => {
form.reset();
resultsEl.innerHTML = "";
setStatus("");
document.getElementById("ingredients").focus();
});