"use client";

export const DIETS = {
  veg:        "Vegetarian",
  nonveg:     "Non-vegetarian",
  jain:       "Jain",
  eggetarian: "Eggetarian",
};

export const ALLERGENS = [
  { id: "dairy",     label: "Dairy"    },
  { id: "gluten",    label: "Gluten"   },
  { id: "soy",       label: "Soy"      },
  { id: "peanut",    label: "Peanut"   },
  { id: "tree_nut",  label: "Tree Nut" },
  { id: "egg",       label: "Egg"      },
  { id: "shellfish", label: "Shellfish"},
];

export const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];

export const EMPTY = {
  name: "", diet: "veg", allergens: [], city: "Bengaluru",
  address: "", budget: null,
};

const label = "block text-[11px] font-semibold text-[#777D76] mb-1 uppercase tracking-wide";

export default function ProfileFields({ value, onChange, compact = false }) {
  const set = (key, v) => onChange({ ...value, [key]: v });
  const toggle = (a) =>
    set("allergens",
      value.allergens.includes(a)
        ? value.allergens.filter((x) => x !== a)
        : [...value.allergens, a]);

  return (
    <div className="space-y-3">

      {/* Name + City on one row */}
      <div className={compact ? "space-y-3" : "grid grid-cols-2 gap-3"}>
        <div>
          <label className={label}>Name</label>
          <input
            type="text" placeholder="Your name" value={value.name}
            onChange={(e) => set("name", e.target.value)} aria-label="Name"
          />
        </div>
        <div>
          <label className={label}>City</label>
          <select value={value.city || ""} onChange={(e) => set("city", e.target.value)} aria-label="City">
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* Address */}
      <div>
        <label className={label}>Delivery Address</label>
        <input
          type="text" placeholder="House / flat, street, landmark"
          value={value.address} onChange={(e) => set("address", e.target.value)}
          aria-label="Delivery address"
        />
      </div>

      {/* Diet selector — compact pill row */}
      <div>
        <label className={label}>Dietary Preference</label>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(DIETS).map(([k, text]) => (
            <button
              key={k} type="button" onClick={() => set("diet", k)}
              className={[
                "px-3 py-1.5 rounded-lg border text-xs font-medium transition-all",
                value.diet === k
                  ? "border-[#D66B45] bg-[#F5E8E1] text-[#D66B45]"
                  : "border-[#E8E4DA] bg-white text-[#555] hover:border-[#D66B45]/50",
              ].join(" ")}
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      {/* Budget — only in full mode */}
      {!compact && (
        <div>
          <label className={label}>Default Budget (₹)</label>
          <input
            type="number" min="1" placeholder="e.g. 500"
            value={value.budget || ""}
            onChange={(e) => set("budget", Number(e.target.value) || null)}
            aria-label="Budget"
          />
        </div>
      )}

      {/* Allergens */}
      <div>
        <label className={label}>Allergens to Avoid</label>
        <div className="flex flex-wrap gap-1.5">
          {ALLERGENS.map(({ id, label: allergenLabel }) => (
            <button
              key={id} type="button" onClick={() => toggle(id)}
              className={[
                "px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all",
                value.allergens.includes(id)
                  ? "border-[#C0392B] bg-[#FDECEA] text-[#C0392B]"
                  : "border-[#E8E4DA] bg-white text-[#777D76] hover:border-[#C0392B]/40",
              ].join(" ")}
            >
              {allergenLabel}
            </button>
          ))}
        </div>
      </div>

    </div>
  );
}
