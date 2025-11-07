import { parseIngredients, inferDietTagsFromIngredients } from "../../src/utils.js";


test("parseIngredients trims and lowercases", () => {
expect(parseIngredients(" Chicken, Rice , ")).toEqual(["chicken", "rice"]);
});


test("infer diet tags (naive)", () => {
expect(inferDietTagsFromIngredients(["tomato", "onion"]))
.toEqual(expect.arrayContaining(["vegetarian", "vegan", "gluten-free"]));
expect(inferDietTagsFromIngredients(["chicken", "flour"]))
.toEqual(expect.not.arrayContaining(["vegetarian", "vegan"]));
});