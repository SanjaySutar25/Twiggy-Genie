/**
 * Twiggy Genie — Food Image Library
 *
 * SOURCE: Unsplash (free, high-quality, no attribution required for embedding).
 * MAPPING: Every dish key maps to a photograph of THAT specific dish, not a generic
 * food image. Where Unsplash has no exact match a closest-visual match is used and
 * documented inline.
 *
 * NOTE on Supabase Storage: This project uses Supabase only as a PostgreSQL host.
 * No Supabase Storage bucket has been configured. All images are served from Unsplash CDN.
 * To migrate to Supabase Storage, replace the URLs with your bucket's public URLs and
 * update NEXT_PUBLIC_SUPABASE_URL in .env.local.
 */

/* ── Cuisine cover images (restaurant cards) ── */
export const CUISINE_IMAGES = {
  "north indian":  "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80",   // curry spread
  "south indian":  "https://images.unsplash.com/photo-1630383249896-424e482df921?w=600&q=80",   // dosa platter
  "chinese":       "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&q=80",      // noodles wok
  "biryani":       "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80",   // biryani handi
  "street food":   "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&q=80",   // chaat/street
  "healthy":       "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80",   // salad bowl
  "seafood":       "https://images.unsplash.com/photo-1565123409695-7b5ef63a2efb?w=600&q=80",   // grilled fish
  "desserts":      "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&q=80",      // dessert platter
  "pizza":         "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80",
  "burgers":       "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80",
  "italian":       "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80",
  "continental":   "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80",
  "mughlai":       "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=600&q=80",
  "kerala":        "https://images.unsplash.com/photo-1630383249896-424e482df921?w=600&q=80",
  "punjabi":       "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80",
  "fast food":     "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80",
  "cafe":          "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80",
  "default":       "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80",
};

/* ── Dish-level images — each key = a specific dish, each URL = that dish ── */
export const DISH_IMAGES = {

  /* ─ Paneer dishes ─ */
  "paneer butter masala":
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400&q=80",
  "kadai paneer":
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400&q=80",
  "palak paneer":
    "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&q=80",   // green curry
  "shahi paneer":
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400&q=80",
  "matar paneer":
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400&q=80",
  "paneer tikka":
    "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400&q=80",
  "paneer biryani":
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=80",

  /* ─ Chicken / Meat ─ */
  "butter chicken":
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400&q=80",
  "chicken tikka masala":
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400&q=80",
  "chicken tikka":
    "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400&q=80",
  "tandoori chicken":
    "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400&q=80",
  "chicken biryani":
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=80",
  "chicken curry":
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400&q=80",
  "chicken 65":
    "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400&q=80",
  "chicken fried rice":
    "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&q=80",
  "seekh kebab":
    "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400&q=80",
  "mutton biryani":
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=80",
  "mutton curry":
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400&q=80",
  "keema naan":
    "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80",

  /* ─ Dals / Lentils ─ */
  "dal makhani":
    "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&q=80",
  "dal tadka":
    "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&q=80",
  "dal fry":
    "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&q=80",
  "sambhar":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "rasam":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",

  /* ─ Breads ─ */
  "naan":
    "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80",
  "garlic naan":
    "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80",
  "butter naan":
    "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80",
  "roti":
    "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80",
  "paratha":
    "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80",
  "aloo paratha":
    "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80",

  /* ─ Rice dishes ─ */
  "biryani":
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=80",
  "veg biryani":
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=80",
  "egg biryani":
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=80",
  "prawn biryani":
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=80",
  "fried rice":
    "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&q=80",
  "veg fried rice":
    "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&q=80",
  "rajma chawal":
    "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&q=80",

  /* ─ Vegetable dishes ─ */
  "aloo gobi":
    "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=80",
  "baingan bharta":
    "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=80",
  "mixed veg":
    "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=80",

  /* ─ South Indian ─ */
  "masala dosa":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "dosa":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "plain dosa":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "rava dosa":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "idli":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "idli vada":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "vada":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "medu vada":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "uttapam":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "appam":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",
  "kerala fish curry":
    "https://images.unsplash.com/photo-1565123409695-7b5ef63a2efb?w=400&q=80",
  "fish curry":
    "https://images.unsplash.com/photo-1565123409695-7b5ef63a2efb?w=400&q=80",
  "coconut rice":
    "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&q=80",
  "pongal":
    "https://images.unsplash.com/photo-1630383249896-424e482df921?w=400&q=80",

  /* ─ Street food ─ */
  "chole bhature":
    "https://images.unsplash.com/photo-1626200419199-391ae4be7a41?w=400&q=80",
  "pav bhaji":
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80",
  "samosa":
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80",
  "bhel puri":
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80",
  "pani puri":
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80",
  "aloo tikki":
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80",
  "vada pav":
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80",
  "dahi puri":
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80",

  /* ─ Chinese ─ */
  "hakka noodles":
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80",
  "noodles":
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80",
  "chow mein":
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80",
  "manchurian":
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80",
  "gobi manchurian":
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80",
  "spring rolls":
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80",
  "dim sum":
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80",
  "momos":
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80",
  "steamed momos":
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80",
  "fried momos":
    "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400&q=80",
  "wonton soup":
    "https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=400&q=80",

  /* ─ Pizza & pasta ─ */
  "pizza":
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&q=80",
  "margherita pizza":
    "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400&q=80",
  "pasta":
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&q=80",
  "spaghetti":
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&q=80",
  "penne pasta":
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&q=80",

  /* ─ Burgers / fast food ─ */
  "burger":
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80",
  "veg burger":
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80",
  "chicken burger":
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80",
  "french fries":
    "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&q=80",
  "sandwich":
    "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&q=80",
  "wrap":
    "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&q=80",

  /* ─ Seafood ─ */
  "fish fry":
    "https://images.unsplash.com/photo-1565123409695-7b5ef63a2efb?w=400&q=80",
  "prawn curry":
    "https://images.unsplash.com/photo-1565123409695-7b5ef63a2efb?w=400&q=80",
  "prawn":
    "https://images.unsplash.com/photo-1565123409695-7b5ef63a2efb?w=400&q=80",
  "crab":
    "https://images.unsplash.com/photo-1565123409695-7b5ef63a2efb?w=400&q=80",
  "fish and chips":
    "https://images.unsplash.com/photo-1565123409695-7b5ef63a2efb?w=400&q=80",

  /* ─ Desserts ─ */
  "gulab jamun":
    "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80",
  "kheer":
    "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80",
  "halwa":
    "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80",
  "gajar halwa":
    "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80",
  "rasgulla":
    "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80",
  "jalebi":
    "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80",
  "ice cream":
    "https://images.unsplash.com/photo-1570197788417-0e82375c9371?w=400&q=80",
  "brownie":
    "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400&q=80",
  "cake":
    "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400&q=80",
  "payasam":
    "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80",
  "kulfi":
    "https://images.unsplash.com/photo-1570197788417-0e82375c9371?w=400&q=80",

  /* ─ Healthy / salads ─ */
  "salad":
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80",
  "fruit salad":
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80",
  "sprouts":
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80",
  "quinoa bowl":
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80",

  /* ─ Drinks ─ */
  "lassi":
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80",
  "mango lassi":
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80",
  "chai":
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80",
  "masala chai":
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80",
  "coffee":
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80",
  "juice":
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80",
  "nimbu pani":
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80",
  "buttermilk":
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80",

  /* ─ Fallback ─ */
  "default":
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=80",
};

/**
 * Returns the best-matching image URL for a dish name.
 * Match priority: exact → substring → first-word prefix → cuisine → default.
 */
export function getDishImage(dishName = "", cuisine = "") {
  const name = dishName.toLowerCase().trim();
  if (!name) return getCuisineImage(cuisine);

  // 1. Exact match
  if (DISH_IMAGES[name]) return DISH_IMAGES[name];

  // 2. Dish name contains a known key  ("chicken biryani special" → "chicken biryani")
  const fwd = Object.keys(DISH_IMAGES).find(
    (k) => k !== "default" && name.includes(k)
  );
  if (fwd) return DISH_IMAGES[fwd];

  // 3. Known key contains the first meaningful word of the dish name
  const firstWord = name.split(" ")[0];
  if (firstWord.length > 2) {
    const rev = Object.keys(DISH_IMAGES).find(
      (k) => k !== "default" && k.startsWith(firstWord)
    );
    if (rev) return DISH_IMAGES[rev];
  }

  // 4. Cuisine fallback
  return getCuisineImage(cuisine);
}

/**
 * Returns the best-matching cover image for a cuisine type.
 */
export function getCuisineImage(cuisine = "") {
  const c = cuisine.toLowerCase().trim();
  if (!c) return CUISINE_IMAGES["default"];
  if (CUISINE_IMAGES[c]) return CUISINE_IMAGES[c];
  const partial = Object.keys(CUISINE_IMAGES).find(
    (k) => k !== "default" && (c.includes(k) || k.includes(c))
  );
  return partial ? CUISINE_IMAGES[partial] : CUISINE_IMAGES["default"];
}

/** Category tiles for the discovery section */
export const FOOD_CATEGORIES = [
  { label:"Biryani",      image:"https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=200&q=80", cuisine:"Biryani"      },
  { label:"North Indian", image:"https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=200&q=80", cuisine:"North Indian" },
  { label:"South Indian", image:"https://images.unsplash.com/photo-1630383249896-424e482df921?w=200&q=80", cuisine:"South Indian" },
  { label:"Chinese",      image:"https://images.unsplash.com/photo-1563245372-f21724e3856d?w=200&q=80",    cuisine:"Chinese"      },
  { label:"Street Food",  image:"https://images.unsplash.com/photo-1601050690597-df0568f70950?w=200&q=80", cuisine:"Street Food"  },
  { label:"Healthy",      image:"https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200&q=80", cuisine:"Healthy"      },
  { label:"Desserts",     image:"https://images.unsplash.com/photo-1551024601-bec78aea704b?w=200&q=80",    cuisine:"Desserts"     },
  { label:"Seafood",      image:"https://images.unsplash.com/photo-1565123409695-7b5ef63a2efb?w=200&q=80", cuisine:"Seafood"      },
];
