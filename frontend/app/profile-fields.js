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

/* ── Pill button styles — inline to guarantee rendering in Tailwind v4 ── */
const dietPillBase = {
  display: "inline-flex", alignItems: "center", justifyContent: "center",
  padding: "6px 14px", borderRadius: 8, fontSize: 12, fontWeight: 500,
  border: "1.5px solid", cursor: "pointer", transition: "all .15s ease",
  fontFamily: "inherit", lineHeight: 1.4,
};
const dietSelected   = { ...dietPillBase, background: "#FFF0EB", borderColor: "#FF6B35", color: "#FF6B35" };
const dietUnselected = { ...dietPillBase, background: "#fff",    borderColor: "#ECEAE6", color: "#555" };

const allergenPillBase = {
  display: "inline-flex", alignItems: "center", justifyContent: "center",
  padding: "4px 11px", borderRadius: 99, fontSize: 11, fontWeight: 600,
  border: "1.5px solid", cursor: "pointer", transition: "all .15s ease",
  fontFamily: "inherit", lineHeight: 1.5,
};
const allergenSelected   = { ...allergenPillBase, background: "#FDECEA", borderColor: "#D93025", color: "#D93025" };
const allergenUnselected = { ...allergenPillBase, background: "#fff",    borderColor: "#ECEAE6", color: "#777" };

const fieldLabel = {
  display: "block", fontSize: 11, fontWeight: 600, color: "#777",
  marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em",
};

export default function ProfileFields({ value, onChange, compact = false }) {
  const set = (key, v) => onChange({ ...value, [key]: v });
  const toggle = (a) =>
    set("allergens",
      value.allergens.includes(a)
        ? value.allergens.filter((x) => x !== a)
        : [...value.allergens, a]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

      {/* Name + City */}
      <div style={{ display: "grid", gridTemplateColumns: compact ? "1fr" : "1fr 1fr", gap: 10 }}>
        <div>
          <label style={fieldLabel}>Name</label>
          <input
            type="text" placeholder="Your name" value={value.name}
            onChange={(e) => set("name", e.target.value)} aria-label="Name"
          />
        </div>
        <div>
          <label style={fieldLabel}>City</label>
          <select value={value.city || ""} onChange={(e) => set("city", e.target.value)} aria-label="City">
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* Address */}
      <div>
        <label style={fieldLabel}>Delivery Address</label>
        <input
          type="text" placeholder="House / flat, street, landmark"
          value={value.address} onChange={(e) => set("address", e.target.value)}
          aria-label="Delivery address"
        />
      </div>

      {/* ── Dietary Preference — single select ── */}
      <div>
        <label style={fieldLabel}>Dietary Preference</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 2 }}>
          {Object.entries(DIETS).map(([k, text]) => (
            <button
              key={k}
              type="button"
              onClick={() => set("diet", k)}
              data-sel={value.diet === k ? "true" : undefined}
              style={value.diet === k ? dietSelected : dietUnselected}
              onMouseEnter={(e) => {
                if (value.diet !== k) {
                  e.currentTarget.style.borderColor = "#FF6B35";
                  e.currentTarget.style.color = "#FF6B35";
                }
              }}
              onMouseLeave={(e) => {
                if (value.diet !== k) {
                  e.currentTarget.style.borderColor = "#ECEAE6";
                  e.currentTarget.style.color = "#555";
                }
              }}
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      {/* Budget — full mode only */}
      {!compact && (
        <div>
          <label style={fieldLabel}>Default Budget (₹)</label>
          <input
            type="number" min="1" placeholder="e.g. 500"
            value={value.budget || ""}
            onChange={(e) => set("budget", Number(e.target.value) || null)}
            aria-label="Budget"
          />
        </div>
      )}

      {/* ── Allergens — multi select ── */}
      <div>
        <label style={fieldLabel}>Allergens to Avoid</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 2 }}>
          {ALLERGENS.map(({ id, label: allergenLabel }) => {
            const isSelected = value.allergens.includes(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggle(id)}
                data-sel={isSelected ? "allergen" : undefined}
                style={isSelected ? allergenSelected : allergenUnselected}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.borderColor = "rgba(217,48,37,.5)";
                    e.currentTarget.style.color = "#D93025";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.borderColor = "#ECEAE6";
                    e.currentTarget.style.color = "#777";
                  }
                }}
              >
                {allergenLabel}
              </button>
            );
          })}
        </div>
      </div>

    </div>
  );
}
