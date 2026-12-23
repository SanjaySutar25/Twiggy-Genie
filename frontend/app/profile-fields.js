const DIETS = { veg: "Vegetarian", nonveg: "Non-vegetarian", jain: "Jain", eggetarian: "Eggetarian" };
const ALLERGENS = ["dairy", "gluten", "soy", "peanut", "tree_nut", "egg", "shellfish"];
export const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];
export const EMPTY = { name: "", diet: "veg", allergens: [], city: "Bengaluru", address: "", budget: null };

export default function ProfileFields({ value, onChange }) {
  const set = (key, v) => onChange({ ...value, [key]: v });
  const toggle = (a) => set("allergens", value.allergens.includes(a)
    ? value.allergens.filter((x) => x !== a) : [...value.allergens, a]);
  return (
    <div className="space-y-2">
      <input aria-label="Name" placeholder="Name" value={value.name} onChange={(e) => set("name", e.target.value)} />
      <select aria-label="Diet" value={value.diet} onChange={(e) => set("diet", e.target.value)}>
        {Object.entries(DIETS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </select>
      <select aria-label="City" value={value.city || ""} onChange={(e) => set("city", e.target.value)}>
        {CITIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <input aria-label="Delivery address" placeholder="Delivery address" value={value.address}
        onChange={(e) => set("address", e.target.value)} />
      <input aria-label="Budget" type="number" min="1" placeholder="Usual budget per order (₹)"
        value={value.budget || ""} onChange={(e) => set("budget", Number(e.target.value) || null)} />
      <fieldset className="flex flex-wrap gap-x-3 text-sm">
        <legend className="font-semibold">I’m allergic to</legend>
        {ALLERGENS.map((a) => (
          <label key={a} className="flex items-center gap-1">
            <input type="checkbox" className="!w-auto" checked={value.allergens.includes(a)} onChange={() => toggle(a)} />
            {a.replace("_", " ")}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
