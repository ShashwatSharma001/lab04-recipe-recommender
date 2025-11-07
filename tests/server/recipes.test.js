/** @jest-environment node */
import { handler } from "../../netlify/functions/recipes.js";


// Mock global fetch
const mockFetch = jest.fn();


beforeAll(() => {
global.fetch = mockFetch;
});


afterEach(() => mockFetch.mockReset());


test("400 when ingredients missing", async () => {
const res = await handler({ rawUrl: "http://x/.netlify/functions/recipes" });
expect(res.statusCode).toBe(400);
});


test("filters by ingredient and returns meals", async () => {
// 1) filter.php response
mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ meals: [ { idMeal: "1" }, { idMeal: "2" } ] }) });
// 2) lookup 1
mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ meals: [ { idMeal: "1", strMeal: "Veg Salad", strIngredient1: "Lettuce" } ] }) });
// 3) lookup 2
mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ meals: [ { idMeal: "2", strMeal: "Chicken Soup", strIngredient1: "Chicken" } ] }) });


const res = await handler({ rawUrl: "http://x/.netlify/functions/recipes?ingredients=lettuce&diets=vegetarian" });
expect(res.statusCode).toBe(200);
const body = JSON.parse(res.body);
expect(body.meals).toHaveLength(1);
expect(body.meals[0].strMeal).toMatch(/Veg/);
});