"use client";
import { useState } from "react";
import { getCuisineImage, getDishImage } from "../lib/images";

/* ── Dataset cuisines (exact case from DB) ─────────────── */
const CATEGORIES = [
  { label: "All",          cuisine: "",             icon: "🍽️" },
  { label: "North Indian", cuisine: "North Indian", icon: "🍛" },
  { label: "South Indian", cuisine: "South Indian", icon: "🫙" },
  { label: "Biryani",      cuisine: "Biryani",      icon: "🍚" },
  { label: "Chinese",      cuisine: "Chinese",      icon: "🥢" },
  { label: "Street Food",  cuisine: "Street Food",  icon: "🌮" },
  { label: "Healthy",      cuisine: "Healthy",      icon: "🥗" },
  { label: "Seafood",      cuisine: "Seafood",      icon: "🦐" },
  { label: "Desserts",     cuisine: "Desserts",     icon: "🍮" },
];

/* ── Tiny inline icons ─────────────────────────────────── */
const StarSVG = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" fill="#D66B45">
    <path d="M6 1l1.39 2.81L10.5 4.24l-2.25 2.19.53 3.07L6 7.77l-2.78 1.73.53-3.07L1.5 4.24l3.11-.43z"/>
  </svg>
);
const ClockSVG = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
  </svg>
);
const BackSVG = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);
const FilterSVG = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/>
  </svg>
);
const SearchSVG = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);
const SpinSVG = () => (
  <svg style={{ display:"inline-block", animation:"tw-spin .8s linear infinite" }}
    width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <circle cx="12" cy="12" r="10" strokeOpacity=".25"/>
    <path d="M12 2a10 10 0 0 1 10 10"/>
  </svg>
);

/* ── veg indicator dot ──────────────────────────────────── */
function VegDot({ vegType }) {
  const isVeg = vegType === "veg" || vegType === "jain";
  return (
    <span style={{
      display:"inline-flex", alignItems:"center", justifyContent:"center",
      width:14, height:14, borderRadius:2, flexShrink:0,
      border:`1.5px solid ${isVeg ? "#2D6A4F" : "#C0392B"}`,
    }}>
      <span style={{
        width:7, height:7, borderRadius:"50%",
        background: isVeg ? "#2D6A4F" : "#C0392B", display:"block",
      }} />
    </span>
  );
}

/* ── Lazy image with shimmer placeholder ────────────────── */
function FoodImg({ src, alt, width, height, style = {} }) {
  const [loaded, setLoaded] = useState(false);
  const [err, setErr]       = useState(false);
  const fallback = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=80";
  return (
    <div style={{ position:"relative", width, height, flexShrink:0, overflow:"hidden", ...style }}>
      {!loaded && (
        <div className="img-placeholder" style={{ position:"absolute", inset:0 }} />
      )}
      <img
        src={err ? fallback : src} alt={alt}
        style={{ width:"100%", height:"100%", objectFit:"cover", display:"block",
                 opacity: loaded ? 1 : 0, transition:"opacity .3s" }}
        onLoad={() => setLoaded(true)}
        onError={() => { setErr(true); setLoaded(true); }}
      />
    </div>
  );
}

/* ── Restaurant card ─────────────────────────────────────── */
function RestaurantCard({ r, onClick }) {
  /* search_restaurants returns travel_minutes (not eta_minutes) */
  const eta = r.eta_minutes ?? r.travel_minutes;
  return (
    <button onClick={onClick} style={{
      display:"block", width:"100%", textAlign:"left", padding:0,
      background:"#fff", border:"1px solid #E8E4DA", borderRadius:16,
      overflow:"hidden", cursor:"pointer", transition:"box-shadow .2s, transform .2s",
    }}
      onMouseEnter={(e) => { e.currentTarget.style.boxShadow="0 8px 24px rgba(0,0,0,.1)"; e.currentTarget.style.transform="translateY(-2px)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.boxShadow="none"; e.currentTarget.style.transform="translateY(0)"; }}
    >
      {/* Cover */}
      <div style={{ position:"relative", height:130 }}>
        <FoodImg src={getCuisineImage(r.cuisine)} alt={r.name} width="100%" height={130} />
        {!r.is_open && (
          <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,.45)",
            display:"flex", alignItems:"center", justifyContent:"center" }}>
            <span style={{ background:"rgba(255,255,255,.92)", borderRadius:99,
              padding:"3px 14px", fontSize:11, fontWeight:700, color:"#555" }}>Closed</span>
          </div>
        )}
        <span style={{ position:"absolute", top:10, right:10, background:"rgba(255,255,255,.88)",
          borderRadius:99, padding:"2px 10px", fontSize:11, fontWeight:600, color:"#555",
          backdropFilter:"blur(4px)" }}>
          {"₹".repeat(r.price_band)}
        </span>
      </div>
      {/* Info */}
      <div style={{ padding:"10px 14px 14px" }}>
        <p style={{ fontWeight:700, fontSize:14, color:"#242B27", marginBottom:3,
          whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{r.name}</p>
        <p style={{ fontSize:12, color:"#777", marginBottom:7 }}>{r.cuisine}</p>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ display:"flex", alignItems:"center", gap:3,
            fontSize:12, fontWeight:600, color:"#D66B45" }}>
            <StarSVG /> {r.rating}
          </span>
          {r.is_open && eta != null && (
            <span style={{ display:"flex", alignItems:"center", gap:3,
              fontSize:12, color:"#777" }}>
              <ClockSVG /> {eta} min
            </span>
          )}
        </div>
        {/* Top matching dish snippet */}
        {r.matching_dishes?.[0] && (
          <p style={{ marginTop:7, fontSize:11, color:"#A8A8A0",
            whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
            e.g. {r.matching_dishes[0].name} · ₹{r.matching_dishes[0].price}
          </p>
        )}
      </div>
    </button>
  );
}

/* ── Dish row in menu view ───────────────────────────────── */
function DishRow({ dish, restaurantOpen, onAdd }) {
  const { name, price, allowed, blocked_because = [], veg_type, spice_level } = dish;
  const canAdd = allowed && restaurantOpen;
  const spiceLabel = spice_level > 3 ? "🌶️🌶️" : spice_level > 1 ? "🌶️" : "";

  return (
    <div style={{ display:"flex", alignItems:"center", gap:12,
      padding:"12px 0", borderBottom:"1px solid #F3F0EA" }}>
      {/* Thumbnail */}
      <FoodImg src={getDishImage(name)} alt={name} width={60} height={60}
        style={{ borderRadius:10 }} />
      {/* Info */}
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:2 }}>
          {veg_type && <VegDot vegType={veg_type} />}
          <p style={{ fontWeight:600, fontSize:13, color:"#242B27",
            whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
            {name} {spiceLabel}
          </p>
        </div>
        {blocked_because.length > 0 && (
          <p style={{ fontSize:11, color:"#C0392B", marginBottom:2 }}>
            {blocked_because.join(", ")}
          </p>
        )}
        <p style={{ fontWeight:700, fontSize:14, color:"#D66B45" }}>₹{price}</p>
      </div>
      {/* Add button */}
      <button disabled={!canAdd} onClick={() => onAdd(dish.dish_id, 1)}
        style={{
          flexShrink:0, padding:"7px 16px", borderRadius:8, fontSize:12,
          fontWeight:700, border:"none",
          cursor: canAdd ? "pointer" : "not-allowed",
          background: canAdd ? "#D66B45" : "#F3F0EA",
          color: canAdd ? "#fff" : "#BBBBBB",
          transition:"background .15s",
        }}>
        {!restaurantOpen ? "Closed" : !allowed ? "N/A" : "+ Add"}
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN BROWSE COMPONENT
═══════════════════════════════════════════════════════ */
export default function Browse({ tool, add }) {
  const [activeCuisine, setActiveCuisine] = useState("");
  const [filters, setFilters] = useState({
    max_price_band: "", min_rating: "", max_eta_minutes: "", open_only: true,
  });
  const [results,     setResults]     = useState(null);
  const [menu,        setMenu]        = useState(null);
  const [loading,     setLoading]     = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const setF = (k) => (e) =>
    setFilters({ ...filters, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function search(overrideCuisine) {
    setLoading(true);
    setMenu(null);
    const cuisine = overrideCuisine !== undefined ? overrideCuisine : activeCuisine;
    try {
      const args = Object.fromEntries(
        Object.entries({ ...filters, cuisine })
          .filter(([, v]) => v !== "" && v !== false)
          .map(([k, v]) => [k, typeof v === "string" && /^(max_|min_)/.test(k) ? Number(v) : v])
      );
      setResults(await tool("search_restaurants", args));
    } catch {}
    setLoading(false);
  }

  async function openMenu(restaurant) {
    setLoading(true);
    try {
      const m = await tool("get_menu", { restaurant_id: restaurant.restaurant_id });
      setMenu({ ...m, _restaurant: restaurant });
    } catch {}
    setLoading(false);
  }

  /* ─── MENU VIEW ──────────────────────────────────────── */
  if (menu) {
    const r = menu.restaurant;        /* from get_menu */
    const parentR = menu._restaurant; /* from search result — has travel_minutes */
    const eta = r.eta_minutes ?? r.travel_minutes ?? parentR?.travel_minutes;
    return (
      <div className="fade-in">
        <button onClick={() => setMenu(null)}
          style={{ display:"flex", alignItems:"center", gap:6, background:"none", border:"none",
            fontSize:13, fontWeight:600, color:"#777", cursor:"pointer", marginBottom:14, padding:0 }}>
          <BackSVG /> Back to restaurants
        </button>

        <div style={{ background:"#fff", border:"1px solid #E8E4DA", borderRadius:16, overflow:"hidden" }}>
          {/* Header photo */}
          <div style={{ position:"relative", height:148 }}>
            <FoodImg src={getCuisineImage(r.cuisine)} alt={r.name} width="100%" height={148} />
            <div style={{ position:"absolute", inset:0,
              background:"linear-gradient(to top, rgba(0,0,0,.7) 0%, transparent 55%)" }} />
            <div style={{ position:"absolute", bottom:0, left:0, right:0, padding:"16px 20px" }}>
              <p style={{ color:"#fff", fontWeight:700, fontSize:17, marginBottom:4 }}>{r.name}</p>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <span style={{ display:"flex", alignItems:"center", gap:3,
                  fontSize:12, fontWeight:600, color:"#FFD580" }}>
                  <StarSVG /> {r.rating}
                </span>
                <span style={{ fontSize:12, color:"rgba(255,255,255,.8)" }}>{r.cuisine}</span>
                {eta != null && (
                  <span style={{ fontSize:12, color:"rgba(255,255,255,.75)",
                    display:"flex", alignItems:"center", gap:3 }}>
                    <ClockSVG /> {eta} min
                  </span>
                )}
                {!r.is_open && (
                  <span style={{ background:"rgba(217,48,37,.85)", color:"#fff",
                    borderRadius:99, padding:"2px 10px", fontSize:10, fontWeight:700 }}>Closed</span>
                )}
              </div>
            </div>
          </div>

          {/* Dishes */}
          <div style={{ padding:"0 16px 4px" }}>
            {menu.dishes.length === 0 ? (
              <p style={{ padding:"24px 0", textAlign:"center", fontSize:14, color:"#777" }}>
                No dishes available.
              </p>
            ) : (
              menu.dishes.map((d) => (
                <DishRow key={d.dish_id} dish={d} restaurantOpen={r.is_open} onAdd={add} />
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ─── DISCOVERY VIEW ─────────────────────────────────── */
  return (
    <div>

      {/* Category scroll */}
      <div style={{ marginBottom:16 }}>
        <p style={{ fontSize:11, fontWeight:700, color:"#A8A8A0", textTransform:"uppercase",
          letterSpacing:".07em", marginBottom:8 }}>Categories</p>
        <div style={{ display:"flex", gap:6, overflowX:"auto", paddingBottom:4,
          scrollbarWidth:"none", WebkitOverflowScrolling:"touch" }}>
          {CATEGORIES.map((cat) => {
            const active = activeCuisine === cat.cuisine;
            return (
              <button key={cat.cuisine} onClick={() => {
                  setActiveCuisine(cat.cuisine);
                  search(cat.cuisine);
                }}
                style={{
                  display:"flex", flexDirection:"column", alignItems:"center", gap:5,
                  flexShrink:0, width:68, background:"transparent", border:"none", cursor:"pointer",
                  padding:"2px 0",
                }}>
                <div style={{
                  width:56, height:56, borderRadius:"50%", overflow:"hidden",
                  border: active ? "2.5px solid #D66B45" : "2.5px solid transparent",
                  boxShadow: active ? "0 0 0 3px rgba(214,107,69,.18)" : "none",
                  transition:"all .2s", background:"#F3F0EA",
                }}>
                  {cat.cuisine ? (
                    <FoodImg src={getCuisineImage(cat.cuisine)} alt={cat.label} width={56} height={56} />
                  ) : (
                    <div style={{ width:56, height:56, display:"flex", alignItems:"center",
                      justifyContent:"center", fontSize:22 }}>{cat.icon}</div>
                  )}
                </div>
                <span style={{ fontSize:10, fontWeight:600, textAlign:"center", lineHeight:1.3,
                  color: active ? "#D66B45" : "#555" }}>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter row */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
        <button onClick={() => setShowFilters(!showFilters)}
          style={{ display:"flex", alignItems:"center", gap:5, background:"none",
            border:"1px solid #E8E4DA", borderRadius:8, padding:"5px 10px",
            fontSize:12, fontWeight:600, color:"#555", cursor:"pointer" }}>
          <FilterSVG /> Filters {showFilters ? "▲" : "▼"}
        </button>
        <label style={{ display:"flex", alignItems:"center", gap:6, fontSize:12,
          color:"#777", cursor:"pointer", userSelect:"none" }}>
          <input type="checkbox" style={{ accentColor:"#D66B45", width:"auto" }}
            checked={filters.open_only} onChange={setF("open_only")} />
          Open now
        </label>
      </div>

      {showFilters && (
        <div className="fade-in" style={{ background:"#F8F5EF", border:"1px solid #E8E4DA",
          borderRadius:12, padding:14, marginBottom:12,
          display:"flex", flexDirection:"column", gap:8 }}>
          <select value={filters.max_price_band} onChange={setF("max_price_band")} aria-label="Price">
            <option value="">Any price</option>
            <option value="1">Budget (₹)</option>
            <option value="2">Moderate (₹₹)</option>
            <option value="3">Premium (₹₹₹)</option>
            <option value="4">Luxury (₹₹₹₹)</option>
          </select>
          <input type="number" step=".1" min="1" max="5" placeholder="Min rating (1–5)"
            value={filters.min_rating} onChange={setF("min_rating")} aria-label="Min rating" />
          <input type="number" min="1" placeholder="Max delivery time (min)"
            value={filters.max_eta_minutes} onChange={setF("max_eta_minutes")} aria-label="Max ETA" />
        </div>
      )}

      {/* Search button */}
      <button onClick={() => search()} disabled={loading}
        className="tw-btn" style={{ width:"100%", marginBottom:16, justifyContent:"center" }}>
        {loading
          ? <><SpinSVG />&nbsp;Searching…</>
          : <><SearchSVG />&nbsp;Search Restaurants</>}
      </button>

      {/* Results */}
      {results ? (
        <div className="fade-in">
          {results.restaurants.length === 0 ? (
            <div style={{ textAlign:"center", padding:"32px 0" }}>
              <p style={{ fontSize:28, marginBottom:8 }}>🍽️</p>
              <p style={{ fontSize:14, fontWeight:600, color:"#555" }}>No restaurants found</p>
              <p style={{ fontSize:12, color:"#A8A8A0", marginTop:4 }}>
                Try a different cuisine, turn off "Open now", or loosen the filters.
              </p>
            </div>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {results.restaurants.map((r) => (
                <RestaurantCard key={r.restaurant_id} r={r} onClick={() => openMenu(r)} />
              ))}
              <p style={{ textAlign:"center", fontSize:11, color:"#A8A8A0", padding:"4px 0" }}>
                Showing {results.restaurants.length} of {results.total_matches} matches
              </p>
            </div>
          )}
        </div>
      ) : (
        /* Hero banner shown before first search */
        <div className="fade-in" style={{
          background:"linear-gradient(135deg,#1a0a00 0%,#3d1500 50%,#D66B45 100%)",
          borderRadius:16, padding:24, textAlign:"center", color:"#fff", position:"relative", overflow:"hidden",
        }}>
          <div style={{ position:"absolute", inset:0, opacity:.07,
            backgroundImage:"radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize:"28px 28px" }} />
          <p style={{ fontSize:21, fontWeight:800, marginBottom:6,
            position:"relative", lineHeight:1.25 }}>
            Good food.<br />Great mood.
          </p>
          <p style={{ fontSize:13, opacity:.8, position:"relative", marginBottom:16 }}>
            Discover something delicious today
          </p>
          <button onClick={() => search("")}
            style={{ background:"#fff", color:"#D66B45", border:"none", borderRadius:99,
              padding:"10px 24px", fontWeight:700, fontSize:13, cursor:"pointer",
              position:"relative" }}>
            Explore Restaurants →
          </button>
        </div>
      )}
    </div>
  );
}
