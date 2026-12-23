import { useState } from "react";

const CUISINES = ["South Indian", "North Indian", "Chinese", "Biryani", "Street Food", "Healthy", "Seafood", "Desserts"];

export default function Browse({ tool, add }) {
  const [filters, setFilters] = useState({ cuisine: "", max_price_band: "", min_rating: "", max_eta_minutes: "", open_only: true });
  const [results, setResults] = useState(null);
  const [menu, setMenu] = useState(null);
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function search() {
    const args = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== "")
      .map(([k, v]) => [k, k.startsWith("m") ? Number(v) : v]));
    setMenu(null);
    setResults(await tool("search_restaurants", args));
  }

  return (
    <div className="space-y-2">
      <select aria-label="Cuisine" value={filters.cuisine} onChange={set("cuisine")}>
        <option value="">Any cuisine</option>
        {CUISINES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <select aria-label="Price" value={filters.max_price_band} onChange={set("max_price_band")}>
        <option value="">Any price</option>
        {[1, 2, 3, 4].map((n) => <option key={n} value={n}>Up to {"₹".repeat(n)}</option>)}
      </select>
      <input aria-label="Minimum rating" type="number" step="0.1" placeholder="Minimum rating" value={filters.min_rating} onChange={set("min_rating")} />
      <input aria-label="Deliver within" type="number" placeholder="Deliver within (minutes)" value={filters.max_eta_minutes} onChange={set("max_eta_minutes")} />
      <label className="flex gap-2 text-sm"><input type="checkbox" className="!w-auto" checked={filters.open_only} onChange={set("open_only")} />Open now only</label>
      <button className="btn w-full" onClick={search}>Search restaurants</button>
      {results && !results.restaurants.length && <p className="text-sm">No matches. Try loosening a filter.</p>}
      {!menu && results?.restaurants.map((r) => (
        <button key={r.restaurant_id} className="btn-quiet block w-full text-left"
          onClick={async () => setMenu(await tool("get_menu", { restaurant_id: r.restaurant_id }))}>
          <b>{r.name}</b><br />{r.cuisine}, rated {r.rating}{r.is_open ? "" : ", closed"}
        </button>
      ))}
      {menu && (
        <div>
          <button className="btn-quiet" onClick={() => setMenu(null)}>Back to results</button>
          <h2 className="mt-2 text-lg">{menu.restaurant.name}</h2>
          {menu.dishes.map((d) => (
            <div key={d.dish_id} className="flex items-center justify-between gap-2 border-b border-leaf/10 py-1 text-sm">
              <span>{d.name}, ₹{d.price}{!d.allowed && <em className="block text-chili">{d.blocked_because.join(", ")}</em>}</span>
              <button className="btn-quiet" disabled={!d.allowed || !menu.restaurant.is_open} onClick={() => add(d.dish_id, 1)}>Add</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
