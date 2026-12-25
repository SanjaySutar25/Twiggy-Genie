"use client";
import { useState } from "react";
import { FOOD_CATEGORIES, getCuisineImage, getDishImage } from "../lib/images";

/* ── Icons ───────────────────────────────────────────────── */
function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  );
}
function FilterIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <line x1="4" y1="6" x2="20" y2="6"/>
      <line x1="8" y1="12" x2="16" y2="12"/>
      <line x1="11" y1="18" x2="13" y2="18"/>
    </svg>
  );
}
function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  );
}
function StarIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 12 12" fill="#F4511E">
      <path d="M6 1l1.39 2.81L10.5 4.24l-2.25 2.19.53 3.07L6 7.77l-2.78 1.73.53-3.07L1.5 4.24l3.11-.43z"/>
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  );
}
function SpinIcon() {
  return (
    <svg className="tw-spin" style={{ display:"inline-block" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="12" cy="12" r="10" strokeOpacity=".25"/>
      <path d="M12 2a10 10 0 0 1 10 10"/>
    </svg>
  );
}

/* ── Lazy food image with placeholder ───────────────────── */
function FoodImage({ src, alt, className, style }) {
  const [loaded, setLoaded] = useState(false);
  const [error,  setError]  = useState(false);
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      {!loaded && (
        <div className="img-placeholder" style={{ position:"absolute", inset:0 }} />
      )}
      <img
        src={error ? "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=80" : src}
        alt={alt}
        className="food-img"
        style={{ opacity: loaded ? 1 : 0, transition: "opacity .3s" }}
        onLoad={() => setLoaded(true)}
        onError={() => { setError(true); setLoaded(true); }}
      />
    </div>
  );
}

/* ── Restaurant card ─────────────────────────────────────── */
function RestaurantCard({ restaurant, onSelect }) {
  const { name, cuisine, rating, price_band, is_open, eta_minutes } = restaurant;
  const imgSrc = getCuisineImage(cuisine);

  return (
    <button
      onClick={onSelect}
      style={{
        display: "block",
        width: "100%",
        textAlign: "left",
        background: "#fff",
        border: "1px solid #ECEAE6",
        borderRadius: 16,
        overflow: "hidden",
        transition: "box-shadow .2s, transform .2s",
        cursor: "pointer",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,.12)";
        e.currentTarget.style.transform = "translateY(-2px)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = "none";
        e.currentTarget.style.transform = "translateY(0)";
      }}
    >
      {/* Cover image */}
      <div style={{ position: "relative", height: 140, overflow: "hidden" }}>
        <FoodImage src={imgSrc} alt={name} style={{ height: 140 }} />
        {!is_open && (
          <div style={{
            position:"absolute", inset:0, background:"rgba(0,0,0,.45)",
            display:"flex", alignItems:"center", justifyContent:"center",
          }}>
            <span style={{
              background:"rgba(255,255,255,.92)", borderRadius:99,
              padding:"4px 14px", fontSize:12, fontWeight:700, color:"#555",
            }}>Closed</span>
          </div>
        )}
        {/* Price band pill */}
        <span style={{
          position:"absolute", top:10, right:10,
          background:"rgba(255,255,255,.9)", borderRadius:99,
          padding:"2px 10px", fontSize:11, fontWeight:600, color:"#555",
          backdropFilter:"blur(4px)",
        }}>
          {"₹".repeat(price_band)}
        </span>
      </div>

      {/* Info */}
      <div style={{ padding: "12px 14px 14px" }}>
        <p style={{ fontWeight:700, fontSize:14, color:"#202124", marginBottom:4,
          whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
          {name}
        </p>
        <p style={{ fontSize:12, color:"#777", marginBottom:8 }}>{cuisine}</p>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ display:"flex", alignItems:"center", gap:3, fontSize:12, fontWeight:600, color:"#F4511E" }}>
            <StarIcon /> {rating}
          </span>
          {is_open && eta_minutes && (
            <span style={{ display:"flex", alignItems:"center", gap:3, fontSize:12, color:"#777" }}>
              <ClockIcon /> {eta_minutes} min
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

/* ── Dish row in menu ────────────────────────────────────── */
function DishRow({ dish, onAdd, restaurantOpen }) {
  const { name, price, allowed, blocked_because = [], is_veg } = dish;
  const canAdd = allowed && restaurantOpen;
  const imgSrc = getDishImage(name, dish.cuisine || "");

  return (
    <div style={{
      display:"flex", alignItems:"center", gap:12,
      padding:"12px 0", borderBottom:"1px solid #F5F4F1",
    }}>
      {/* Dish image */}
      <div style={{ width:64, height:64, borderRadius:10, flexShrink:0, overflow:"hidden" }}>
        <FoodImage src={imgSrc} alt={name} style={{ height:64 }} />
      </div>

      {/* Info */}
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:2 }}>
          {is_veg !== undefined && (
            <span style={{
              width:14, height:14, borderRadius:2, flexShrink:0,
              border:`1.5px solid ${is_veg ? "#239B70" : "#D93025"}`,
              display:"flex", alignItems:"center", justifyContent:"center",
            }}>
              <span style={{
                width:7, height:7, borderRadius:"50%",
                background: is_veg ? "#239B70" : "#D93025",
                display:"block",
              }} />
            </span>
          )}
          <p style={{ fontWeight:600, fontSize:13, color:"#202124",
            whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
            {name}
          </p>
        </div>
        {blocked_because.length > 0 && (
          <p style={{ fontSize:11, color:"#D93025", marginBottom:3 }}>
            {blocked_because.join(", ")}
          </p>
        )}
        <p style={{ fontWeight:700, fontSize:14, color:"#FF6B35" }}>₹{price}</p>
      </div>

      {/* Add button */}
      <button
        disabled={!canAdd}
        onClick={() => onAdd(dish.dish_id, 1)}
        style={{
          flexShrink:0,
          padding:"7px 16px",
          borderRadius:8,
          fontSize:12,
          fontWeight:700,
          border:"none",
          cursor: canAdd ? "pointer" : "not-allowed",
          background: canAdd ? "#FF6B35" : "#F5F4F1",
          color: canAdd ? "#fff" : "#BBBBBB",
          transition:"background .15s",
        }}
      >
        {!restaurantOpen ? "Closed" : !allowed ? "N/A" : "Add"}
      </button>
    </div>
  );
}

/* ── Category chip ───────────────────────────────────────── */
function CategoryChip({ cat, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display:"flex", flexDirection:"column", alignItems:"center", gap:6,
        flexShrink:0, width:72, background:"transparent", border:"none", cursor:"pointer",
        padding:"4px 0",
      }}
    >
      <div style={{
        width:60, height:60, borderRadius:"50%", overflow:"hidden",
        border: active ? "2.5px solid #FF6B35" : "2.5px solid transparent",
        boxShadow: active ? "0 0 0 3px rgba(255,107,53,.18)" : "none",
        transition:"all .2s",
      }}>
        <FoodImage src={cat.image} alt={cat.label} style={{ height:60 }} />
      </div>
      <span style={{
        fontSize:11, fontWeight:600,
        color: active ? "#FF6B35" : "#555",
        textAlign:"center", lineHeight:1.3,
      }}>
        {cat.label}
      </span>
    </button>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN BROWSE COMPONENT
═══════════════════════════════════════════════════════ */
export default function Browse({ tool, add, profile }) {
  const [activeCuisine, setActiveCuisine] = useState("");
  const [filters, setFilters]   = useState({ max_price_band:"", min_rating:"", max_eta_minutes:"", open_only:true });
  const [results, setResults]   = useState(null);
  const [menu,    setMenu]      = useState(null);
  const [loading, setLoading]   = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  async function search(overrideCuisine, query) {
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
      setMenu({ ...m, restaurant });
    } catch {}
    setLoading(false);
  }

  const setF = (k) => (e) =>
    setFilters({ ...filters, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  /* ─── Menu view ─────────────────────────────────────── */
  if (menu) {
    return (
      <div className="fade-in">
        {/* Back button */}
        <button
          onClick={() => setMenu(null)}
          style={{ display:"flex", alignItems:"center", gap:6, background:"none", border:"none",
            fontSize:13, fontWeight:600, color:"#777", cursor:"pointer", marginBottom:16, padding:0 }}
        >
          <BackIcon /> Back to restaurants
        </button>

        {/* Restaurant header */}
        <div style={{ borderRadius:16, overflow:"hidden", marginBottom:16, border:"1px solid #ECEAE6" }}>
          <div style={{ position:"relative", height:160 }}>
            <FoodImage
              src={getCuisineImage(menu.restaurant.cuisine)}
              alt={menu.restaurant.name}
              style={{ height:160 }}
            />
            <div style={{
              position:"absolute", inset:0,
              background:"linear-gradient(to top, rgba(0,0,0,.7) 0%, transparent 60%)",
            }} />
            <div style={{ position:"absolute", bottom:0, left:0, right:0, padding:"16px 20px" }}>
              <p style={{ color:"#fff", fontWeight:700, fontSize:18, marginBottom:4 }}>
                {menu.restaurant.name}
              </p>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <span style={{ display:"flex", alignItems:"center", gap:4, fontSize:12, fontWeight:600, color:"#FFD580" }}>
                  <StarIcon /> {menu.restaurant.rating}
                </span>
                <span style={{ fontSize:12, color:"rgba(255,255,255,.8)" }}>
                  {menu.restaurant.cuisine}
                </span>
                {!menu.restaurant.is_open && (
                  <span className="tw-badge tw-badge-red" style={{ fontSize:10 }}>Closed</span>
                )}
              </div>
            </div>
          </div>

          {/* Dishes */}
          <div style={{ padding:"0 16px 4px", background:"#fff" }}>
            {menu.dishes.length === 0 ? (
              <p style={{ padding:"24px 0", textAlign:"center", fontSize:14, color:"#777" }}>
                No dishes available.
              </p>
            ) : (
              menu.dishes.map((d) => (
                <DishRow
                  key={d.dish_id}
                  dish={d}
                  restaurantOpen={menu.restaurant.is_open}
                  onAdd={add}
                />
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ─── Discovery / search view ───────────────────────── */
  return (
    <div>

      {/* Search bar */}
      <div style={{ position:"relative", marginBottom:14 }}>
        <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:"#AAAAAA", pointerEvents:"none" }}>
          <SearchIcon />
        </span>
        <input
          placeholder="Search restaurants or dishes…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") search(); }}
          style={{ paddingLeft:40, paddingRight:16 }}
        />
      </div>

      {/* Category scroll */}
      <div style={{ marginBottom:20 }}>
        <p style={{ fontSize:12, fontWeight:700, color:"#AAAAAA", textTransform:"uppercase",
          letterSpacing:".06em", marginBottom:10 }}>
          Categories
        </p>
        <div style={{ display:"flex", gap:4, overflowX:"auto", paddingBottom:4, scrollbarWidth:"none" }}>
          {FOOD_CATEGORIES.map((cat) => (
            <CategoryChip
              key={cat.cuisine}
              cat={cat}
              active={activeCuisine === cat.cuisine}
              onClick={() => { setActiveCuisine(cat.cuisine); search(cat.cuisine); }}
            />
          ))}
        </div>
      </div>

      {/* Filters toggle */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
        <button
          onClick={() => setShowFilters(!showFilters)}
          style={{ display:"flex", alignItems:"center", gap:5, background:"none", border:"1px solid #ECEAE6",
            borderRadius:8, padding:"5px 10px", fontSize:12, fontWeight:600, color:"#555", cursor:"pointer" }}
        >
          <FilterIcon /> Filters {showFilters ? "▲" : "▼"}
        </button>
        <label style={{ display:"flex", alignItems:"center", gap:6, fontSize:12, color:"#777", cursor:"pointer" }}>
          <input
            type="checkbox"
            style={{ accentColor:"#FF6B35", width:"auto" }}
            checked={filters.open_only}
            onChange={setF("open_only")}
          />
          Open now
        </label>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <div className="fade-in" style={{ background:"#FAF9F6", border:"1px solid #ECEAE6",
          borderRadius:12, padding:14, marginBottom:14, display:"flex", flexDirection:"column", gap:8 }}>
          <select value={filters.max_price_band} onChange={setF("max_price_band")} aria-label="Price band">
            <option value="">Any price</option>
            <option value="1">Budget (₹)</option>
            <option value="2">Moderate (₹₹)</option>
            <option value="3">Premium (₹₹₹)</option>
            <option value="4">Luxury (₹₹₹₹)</option>
          </select>
          <input type="number" step=".1" min="1" max="5" placeholder="Min rating (e.g. 4.0)"
            value={filters.min_rating} onChange={setF("min_rating")} aria-label="Min rating" />
          <input type="number" min="1" placeholder="Max delivery time (min)"
            value={filters.max_eta_minutes} onChange={setF("max_eta_minutes")} aria-label="Max ETA" />
        </div>
      )}

      {/* Search button */}
      <button
        onClick={() => search()}
        disabled={loading}
        className="tw-btn"
        style={{ width:"100%", marginBottom:20, justifyContent:"center" }}
      >
        {loading ? <><SpinIcon /> Searching…</> : <><SearchIcon /> Search Restaurants</>}
      </button>

      {/* Results */}
      {results ? (
        <div className="fade-in">
          {results.restaurants.length === 0 ? (
            <div style={{ textAlign:"center", padding:"32px 0" }}>
              <p style={{ fontSize:32, marginBottom:8 }}>🍽️</p>
              <p style={{ fontSize:14, color:"#777" }}>No restaurants found</p>
              <p style={{ fontSize:12, color:"#AAAAAA", marginTop:4 }}>
                Try a different cuisine or loosen the filters
              </p>
            </div>
          ) : (
            <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:12 }}>
              {results.restaurants.map((r) => (
                <RestaurantCard key={r.restaurant_id} restaurant={r} onSelect={() => openMenu(r)} />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Default: show category banner */
        <div className="fade-in" style={{
          background:"linear-gradient(135deg, #1a0a00 0%, #3d1500 50%, #FF6B35 100%)",
          borderRadius:16, padding:24, textAlign:"center", color:"#fff", position:"relative", overflow:"hidden",
        }}>
          <div style={{ position:"absolute", inset:0, opacity:.08,
            backgroundImage:"radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize:"30px 30px" }} />
          <p style={{ fontSize:22, fontWeight:800, marginBottom:6, position:"relative", lineHeight:1.2 }}>
            Good food.<br />Great mood.
          </p>
          <p style={{ fontSize:13, opacity:.8, position:"relative", marginBottom:16 }}>
            Discover something delicious today
          </p>
          <button
            onClick={() => search("", "")}
            style={{
              background:"#fff", color:"#FF6B35", border:"none", borderRadius:99,
              padding:"10px 24px", fontWeight:700, fontSize:13, cursor:"pointer",
              position:"relative",
            }}
          >
            Explore Restaurants →
          </button>
        </div>
      )}
    </div>
  );
}
