import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY_LISTS = "menu-hebdo-lists-v2";
const STORAGE_KEY_MENU = "menu-hebdo-menu-v2";

const DEFAULT_LISTS = {
  petitDej: [
    "Bouillie + Paté",
    "Thé + Omelette",
    "Omelette + Pain",
    "Bouillie de maïs + Pain",
    "Pâte Recyclée",
    "Riz Couché",
  ],
  dejeuner: [
    "Riz Gras",
    "Riz blanc + Sauce",
    "Riz + Friture",
    "Couscous",
    "Spaghetti",
    "Macaroni + Oeuf Bouilli",
    "Pâte rouge",
    "Salade",
    "Igname Bouillie",
    "Igname Frite + Omelette",
    "Gali Yiyan + Omelette",
    "Atassi",
    "Pâte blanche + Piment",
    "Haricot",
  ],
  diner: [
    "Pâte noire + Sauce d'arachide + Poisson frais",
    "Akassa + Monyo",
    "Pâte Blanche + sauce arachide + crincrin",
    "Kom + Fretin",
    "Igname Bouillie + Oeuf brouillé",
    "Pâte Rouge + Piment + Viande",
    "Pâte blanche + Piment + Poisson Frit",
    "Pâte blanche + sauce légumes",
    "Couscous + Aileron",
    "Riz Gras + Viande/Poisson Frit",
    "Riz blanc + Sauce",
    "Spaghetti + Omelette",
    "Agbéli + Sauce tomate",
    "Igname Pilée + Sauce d'arachide + Poisson frais",
    "Cossette de manioc + Sauce Gombo",
    "Pâte blanche + sauce graine + gombo",
    "Agbéli + sauce graine + gombo",
    "Salade",
  ],
  fruit: ["Orange", "Banane", "Ananas", "Pomme", "Pastèque", "Raisin", "Papaye"],
};

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

const EMOJI_JOUR = ["🌙", "🌤️", "☀️", "🌈", "🎉", "✨", "🌺"];

function pickRandom(arr, exclude = []) {
  const filtered = arr.filter((x) => !exclude.includes(x));
  if (filtered.length === 0) return arr[Math.floor(Math.random() * arr.length)];
  return filtered[Math.floor(Math.random() * filtered.length)];
}

function inferPetitDej(dinerVeille, lists) {
  if (!dinerVeille) return pickRandom(lists.petitDej);
  if (dinerVeille.toLowerCase().includes("pâte")) return "Pâte Recyclée";
  if (dinerVeille.toLowerCase().includes("riz")) return "Riz Couché";
  return pickRandom(lists.petitDej, ["Pâte Recyclée", "Riz Couché"]);
}

function generateMenu(lists, locked = {}) {
  const menu = [];
  for (let i = 0; i < 7; i++) {
    const prev = menu[i - 1] || {};
    const dinerVeille = prev.diner || null;
    const dejVeille = prev.dejeuner || null;
    const fruitVeille = prev.fruit || null;

    const petitDej = locked[i]?.petitDej ?? inferPetitDej(dinerVeille, lists);
    const dejeuner = locked[i]?.dejeuner ?? pickRandom(lists.dejeuner, [dejVeille].filter(Boolean));
    const diner = locked[i]?.diner ?? pickRandom(lists.diner, [dejeuner, dinerVeille].filter(Boolean));
    const fruit = locked[i]?.fruit ?? pickRandom(lists.fruit, [fruitVeille].filter(Boolean));

    menu.push({ petitDej, dejeuner, diner, fruit });
  }
  return menu;
}

const CATEGORIES = [
  { key: "petitDej", label: "Petit-déj", icon: "☕", color: "#f59e0b" },
  { key: "dejeuner", label: "Déjeuner", icon: "🍛", color: "#10b981" },
  { key: "diner", label: "Dîner", icon: "🌙", color: "#6366f1" },
  { key: "fruit", label: "Fruit", icon: "🍎", color: "#ef4444" },
];

const INGREDIENT_RULES = [
  { keywords: ["riz","couscous","spaghetti","macaroni","pâte","agbéli","gari","igname","akassa","bouillie","gbaoungba","pain","atassi","alloco"], cat: "🌾 Féculents & Céréales" },
  { keywords: ["poisson","viande","aileron","fretin","oeuf","omelette","monyo","poulet","boeuf"], cat: "🥩 Protéines" },
  { keywords: ["tomate","gombo","légumes","crincrin","piment","graine","oignon","ail","feuilles","sauce"], cat: "🥬 Légumes & Condiments" },
  { keywords: ["arachide","palme","friture","huile"], cat: "🫙 Huiles & Sauces" },
  { keywords: ["orange","banane","ananas","pomme","pastèque","raisin","papaye"], cat: "🍎 Fruits" },
];

function extractIngredients(menu) {
  if (!menu) return {};
  const allMeals = menu.flatMap((day) =>
    [day.petitDej, day.dejeuner, day.diner, day.fruit].filter(Boolean)
  );
  const ingredientSet = {};
  allMeals.forEach((meal) => {
    const parts = meal.split(/[+,\/·]/);
    parts.forEach((part) => {
      const clean = part.trim().toLowerCase();
      if (clean.length < 3) return;
      let foundCat = "🛒 Divers";
      for (const rule of INGREDIENT_RULES) {
        if (rule.keywords.some((kw) => clean.includes(kw))) {
          foundCat = rule.cat;
          break;
        }
      }
      const key = clean.replace(/\s+/g, " ");
      if (!ingredientSet[key]) {
        ingredientSet[key] = { label: part.trim(), cat: foundCat, count: 0 };
      }
      ingredientSet[key].count++;
    });
  });
  const grouped = {};
  Object.values(ingredientSet).forEach(({ label, cat, count }) => {
    if (!grouped[cat]) grouped[cat] = [];
    if (!grouped[cat].find((x) => x.label.toLowerCase() === label.toLowerCase())) {
      grouped[cat].push({ label, count });
    }
  });
  return grouped;
}

export default function App() {
  const [view, setView] = useState("menu"); // "menu" | "listes" | "courses"
  const [lists, setLists] = useState(DEFAULT_LISTS);
  const [menu, setMenu] = useState(null);
  const [locked, setLocked] = useState({});
  const [editCat, setEditCat] = useState("petitDej");
  const [newItem, setNewItem] = useState("");
  const [animating, setAnimating] = useState(false);
  const [toast, setToast] = useState(null);
  const [checked, setChecked] = useState({});

  // Load saved lists and menu on startup
  useEffect(() => {
    try {
      const savedLists = JSON.parse(localStorage.getItem(STORAGE_KEY_LISTS) || "null");
      const savedMenu = JSON.parse(localStorage.getItem(STORAGE_KEY_MENU) || "null");
      const loadedLists = savedLists || DEFAULT_LISTS;
      if (savedLists) setLists(loadedLists);
      setMenu(savedMenu || generateMenu(loadedLists, {}));
    } catch {
      setMenu(generateMenu(DEFAULT_LISTS, {}));
    }
  }, []);

  const saveLists = useCallback((newLists) => {
    setLists(newLists);
    try {
      localStorage.setItem(STORAGE_KEY_LISTS, JSON.stringify(newLists));
    } catch {}
  }, []);

  const handleGenerate = () => {
    setAnimating(true);
    setTimeout(() => {
      const newMenu = generateMenu(lists, locked);
      setMenu(newMenu);
      try { localStorage.setItem(STORAGE_KEY_MENU, JSON.stringify(newMenu)); } catch {}
      setAnimating(false);
    }, 400);
  };

  const toggleLock = (dayIdx, catKey) => {
    setLocked((prev) => {
      const dayLocks = prev[dayIdx] || {};
      if (dayLocks[catKey]) {
        const { [catKey]: _, ...rest } = dayLocks;
        return { ...prev, [dayIdx]: rest };
      }
      return {
        ...prev,
        [dayIdx]: { ...dayLocks, [catKey]: menu[dayIdx][catKey] },
      };
    });
  };

  const isLocked = (dayIdx, catKey) => !!(locked[dayIdx]?.[catKey]);

  const addItem = () => {
    const trimmed = newItem.trim();
    if (!trimmed || lists[editCat].includes(trimmed)) return;
    const updated = { ...lists, [editCat]: [...lists[editCat], trimmed] };
    saveLists(updated);
    setNewItem("");
    showToast("✅ Repas ajouté !");
  };

  const removeItem = (cat, item) => {
    const updated = { ...lists, [cat]: lists[cat].filter((x) => x !== item) };
    saveLists(updated);
    showToast("🗑️ Repas retiré");
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const resetLists = () => {
    saveLists(DEFAULT_LISTS);
    showToast("🔄 Listes remises à zéro");
  };

  return (
    <div style={styles.root}>
      <style>{css}</style>

      {/* Toast */}
      {toast && <div style={styles.toast}>{toast}</div>}

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div>
            <div style={styles.headerEmoji}>🍽️</div>
            <h1 style={styles.title}>Mon Menu</h1>
            <p style={styles.subtitle}>Semaine personnalisée · ✅ Sauvegardé</p>
          </div>
          <nav style={styles.nav}>
            <button
              style={{ ...styles.navBtn, ...(view === "menu" ? styles.navBtnActive : {}) }}
              onClick={() => setView("menu")}
            >
              📅 Menu
            </button>
            <button
              style={{ ...styles.navBtn, ...(view === "courses" ? styles.navBtnActive : {}) }}
              onClick={() => { setView("courses"); setChecked({}); }}
            >
              🛒 Courses
            </button>
            <button
              style={{ ...styles.navBtn, ...(view === "listes" ? styles.navBtnActive : {}) }}
              onClick={() => setView("listes")}
            >
              ✏️ Repas
            </button>
          </nav>
        </div>
      </header>

      <main style={styles.main}>
        {view === "menu" && (
          <div>
            {/* Generate button */}
            <div style={styles.generateRow}>
              <div style={styles.generateHint}>
                🔒 Appuie sur un repas pour le verrouiller avant de régénérer
              </div>
              <button
                className="gen-btn"
                style={styles.generateBtn}
                onClick={handleGenerate}
              >
                <span style={{ fontSize: 20 }}>🎲</span>
                Nouveau menu
              </button>
            </div>

            {/* Menu grid */}
            <div style={styles.grid} className={animating ? "fade-out" : "fade-in"}>
              {menu &&
                JOURS.map((jour, i) => (
                  <div key={jour} style={styles.card} className="day-card">
                    <div style={styles.cardHeader}>
                      <span style={styles.cardEmoji}>{EMOJI_JOUR[i]}</span>
                      <span style={styles.cardJour}>{jour}</span>
                    </div>
                    <div style={styles.meals}>
                      {CATEGORIES.map((cat) => {
                        const locked_ = isLocked(i, cat.key);
                        return (
                          <button
                            key={cat.key}
                            style={{
                              ...styles.mealRow,
                              background: locked_
                                ? cat.color + "22"
                                : "transparent",
                              borderColor: locked_ ? cat.color : "#e5e7eb",
                            }}
                            onClick={() => toggleLock(i, cat.key)}
                            className="meal-btn"
                            title={locked_ ? "Déverrouiller" : "Verrouiller ce repas"}
                          >
                            <span style={styles.mealIcon}>{cat.icon}</span>
                            <span style={styles.mealText}>{menu[i][cat.key]}</span>
                            <span style={styles.lockIcon}>{locked_ ? "🔒" : "🔓"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>

            {/* Legend */}
            <div style={styles.legend}>
              {CATEGORIES.map((cat) => (
                <span key={cat.key} style={styles.legendItem}>
                  {cat.icon} {cat.label}
                </span>
              ))}
            </div>
          </div>
        )}

        {view === "listes" && (
          <div>
            <div style={styles.listsHeader}>
              <h2 style={styles.listsTitle}>✏️ Personnalise tes repas</h2>
              <p style={styles.listsSubtitle}>
                Ajoute ou retire des plats selon tes goûts. Le menu se génère depuis ces listes.
              </p>
            </div>

            {/* Category tabs */}
            <div style={styles.catTabs}>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  style={{
                    ...styles.catTab,
                    background: editCat === cat.key ? cat.color : "#f3f4f6",
                    color: editCat === cat.key ? "#fff" : "#374151",
                  }}
                  onClick={() => setEditCat(cat.key)}
                >
                  {cat.icon} {cat.label}
                </button>
              ))}
            </div>

            {/* Add new */}
            <div style={styles.addRow}>
              <input
                style={styles.input}
                placeholder={`Ajouter un ${CATEGORIES.find((c) => c.key === editCat)?.label.toLowerCase()}...`}
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addItem()}
              />
              <button style={styles.addBtn} onClick={addItem}>
                + Ajouter
              </button>
            </div>

            {/* Items list */}
            <div style={styles.itemsList}>
              {lists[editCat].map((item) => (
                <div key={item} style={styles.itemRow} className="item-row">
                  <span style={styles.itemDot}>●</span>
                  <span style={styles.itemName}>{item}</span>
                  <button
                    style={styles.removeBtn}
                    onClick={() => removeItem(editCat, item)}
                    title="Retirer ce repas"
                  >
                    ✕
                  </button>
                </div>
              ))}
              {lists[editCat].length === 0 && (
                <div style={styles.emptyList}>
                  Liste vide — ajoute des repas ci-dessus 👆
                </div>
              )}
            </div>

            <div style={styles.resetRow}>
              <button style={styles.resetBtn} onClick={resetLists}>
                🔄 Remettre les listes par défaut
              </button>
            </div>
          </div>
        )}

        {view === "courses" && (() => {
          const grouped = extractIngredients(menu);
          const catOrder = ["🌾 Féculents & Céréales","🥩 Protéines","🥬 Légumes & Condiments","🫙 Huiles & Sauces","🍎 Fruits","🛒 Divers"];
          const total = Object.values(grouped).flat().length;
          const checkedCount = Object.keys(checked).filter(k => checked[k]).length;

          const copyList = () => {
            const lines = catOrder.flatMap((cat) => {
              const items = grouped[cat];
              if (!items?.length) return [];
              return [`\n${cat}`, ...items.map(i => `  • ${i.label}`)];
            });
            navigator.clipboard?.writeText("🛒 Liste de courses\n" + lines.join("\n"))
              .then(() => showToast("📋 Copié dans le presse-papier !"))
              .catch(() => showToast("❌ Copie non supportée"));
          };

          return (
            <div>
              <div style={styles.coursesHeader}>
                <div>
                  <h2 style={styles.listsTitle}>🛒 Liste de courses</h2>
                  <p style={styles.listsSubtitle}>
                    Générée depuis ton menu de la semaine · {checkedCount}/{total} articles cochés
                  </p>
                </div>
                <button style={styles.copyBtn} onClick={copyList}>
                  📋 Copier
                </button>
              </div>

              {/* Progress bar */}
              <div style={styles.progressBar}>
                <div style={{ ...styles.progressFill, width: `${total ? (checkedCount/total)*100 : 0}%` }} />
              </div>

              {catOrder.map((cat) => {
                const items = grouped[cat];
                if (!items?.length) return null;
                return (
                  <div key={cat} style={styles.coursesCat}>
                    <div style={styles.coursesCatTitle}>{cat}</div>
                    {items.map((item) => {
                      const id = cat + item.label;
                      const done = !!checked[id];
                      return (
                        <button
                          key={id}
                          style={{ ...styles.courseItem, opacity: done ? 0.45 : 1 }}
                          onClick={() => setChecked(p => ({ ...p, [id]: !p[id] }))}
                          className="course-item"
                        >
                          <span style={{ ...styles.checkbox, background: done ? "#10b981" : "#fff", borderColor: done ? "#10b981" : "#d1d5db" }}>
                            {done ? "✓" : ""}
                          </span>
                          <span style={{ ...styles.courseLabel, textDecoration: done ? "line-through" : "none" }}>
                            {item.label}
                          </span>
                          {item.count > 1 && (
                            <span style={styles.countBadge}>×{item.count}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}

              {checkedCount === total && total > 0 && (
                <div style={styles.doneMsg}>🎉 Courses terminées !</div>
              )}

              <div style={{ textAlign: "center", marginTop: 16 }}>
                <button style={styles.resetBtn} onClick={() => setChecked({})}>
                  ↺ Tout décocher
                </button>
              </div>
            </div>
          );
        })()}
      </main>
    </div>
  );
}

const styles = {
  root: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #fef9f0 0%, #fdf4e7 50%, #fef0f5 100%)",
    fontFamily: "'Georgia', 'Palatino', serif",
  },
  header: {
    background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 60%, #0f3460 100%)",
    padding: "20px 16px",
    position: "sticky",
    top: 0,
    zIndex: 100,
    boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
  },
  headerInner: {
    maxWidth: 900,
    margin: "0 auto",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerEmoji: { fontSize: 32, lineHeight: 1 },
  title: {
    margin: 0,
    fontSize: 26,
    fontWeight: "bold",
    color: "#f0c040",
    letterSpacing: 1,
  },
  subtitle: {
    margin: 0,
    fontSize: 12,
    color: "#94a3b8",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  nav: { display: "flex", gap: 8 },
  navBtn: {
    padding: "8px 14px",
    borderRadius: 20,
    border: "1px solid rgba(255,255,255,0.2)",
    background: "transparent",
    color: "#cbd5e1",
    cursor: "pointer",
    fontSize: 13,
    fontFamily: "inherit",
    transition: "all 0.2s",
  },
  navBtnActive: {
    background: "#f0c040",
    color: "#1a1a2e",
    border: "1px solid #f0c040",
    fontWeight: "bold",
  },
  main: {
    maxWidth: 900,
    margin: "0 auto",
    padding: "20px 12px 40px",
  },
  generateRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 12,
    flexWrap: "wrap",
  },
  generateHint: {
    fontSize: 13,
    color: "#6b7280",
    fontStyle: "italic",
  },
  generateBtn: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "12px 24px",
    background: "linear-gradient(135deg, #f0c040, #e67e22)",
    color: "#1a1a2e",
    border: "none",
    borderRadius: 24,
    fontSize: 15,
    fontWeight: "bold",
    cursor: "pointer",
    boxShadow: "0 4px 14px rgba(240,192,64,0.4)",
    fontFamily: "inherit",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
    gap: 14,
  },
  card: {
    background: "#fff",
    borderRadius: 16,
    overflow: "hidden",
    boxShadow: "0 2px 12px rgba(0,0,0,0.07)",
    border: "1px solid #f0ebe0",
  },
  cardHeader: {
    background: "linear-gradient(135deg, #1a1a2e, #0f3460)",
    padding: "12px 16px",
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  cardEmoji: { fontSize: 18 },
  cardJour: {
    color: "#f0c040",
    fontWeight: "bold",
    fontSize: 15,
    letterSpacing: 1,
  },
  meals: { padding: "8px 10px 10px" },
  mealRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: 8,
    padding: "7px 8px",
    borderRadius: 8,
    border: "1px solid #e5e7eb",
    marginBottom: 5,
    cursor: "pointer",
    width: "100%",
    textAlign: "left",
    transition: "all 0.15s",
    background: "transparent",
    fontFamily: "inherit",
  },
  mealIcon: { fontSize: 14, flexShrink: 0, marginTop: 1 },
  mealText: { fontSize: 12, color: "#374151", flex: 1, lineHeight: 1.4 },
  lockIcon: { fontSize: 11, flexShrink: 0, opacity: 0.6 },
  legend: {
    display: "flex",
    gap: 16,
    marginTop: 20,
    justifyContent: "center",
    flexWrap: "wrap",
  },
  legendItem: { fontSize: 12, color: "#6b7280" },
  toast: {
    position: "fixed",
    bottom: 24,
    left: "50%",
    transform: "translateX(-50%)",
    background: "#1a1a2e",
    color: "#f0c040",
    padding: "10px 24px",
    borderRadius: 24,
    fontSize: 14,
    fontWeight: "bold",
    zIndex: 999,
    boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
    animation: "slideUp 0.3s ease",
  },
  listsHeader: { marginBottom: 20 },
  listsTitle: { fontSize: 22, fontWeight: "bold", color: "#1a1a2e", margin: "0 0 6px" },
  listsSubtitle: { fontSize: 13, color: "#6b7280", margin: 0 },
  catTabs: { display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" },
  catTab: {
    padding: "8px 16px",
    borderRadius: 20,
    border: "none",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: "bold",
    transition: "all 0.2s",
    fontFamily: "inherit",
  },
  addRow: { display: "flex", gap: 8, marginBottom: 16 },
  input: {
    flex: 1,
    padding: "10px 14px",
    borderRadius: 10,
    border: "1.5px solid #e5e7eb",
    fontSize: 14,
    fontFamily: "inherit",
    outline: "none",
    background: "#fff",
  },
  addBtn: {
    padding: "10px 18px",
    background: "#1a1a2e",
    color: "#f0c040",
    border: "none",
    borderRadius: 10,
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: 13,
    fontFamily: "inherit",
  },
  itemsList: {
    background: "#fff",
    borderRadius: 12,
    border: "1px solid #f0ebe0",
    overflow: "hidden",
    marginBottom: 16,
    maxHeight: 400,
    overflowY: "auto",
  },
  itemRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "11px 14px",
    borderBottom: "1px solid #f9f5f0",
    transition: "background 0.15s",
  },
  itemDot: { color: "#f0c040", fontSize: 10 },
  itemName: { flex: 1, fontSize: 14, color: "#374151" },
  removeBtn: {
    background: "transparent",
    border: "none",
    color: "#ef4444",
    cursor: "pointer",
    fontSize: 14,
    padding: "2px 6px",
    borderRadius: 4,
    opacity: 0.6,
    transition: "opacity 0.15s",
  },
  emptyList: {
    padding: 24,
    textAlign: "center",
    color: "#9ca3af",
    fontSize: 14,
    fontStyle: "italic",
  },
  resetRow: { textAlign: "center" },
  resetBtn: {
    background: "transparent",
    border: "1px solid #d1d5db",
    color: "#6b7280",
    padding: "8px 20px",
    borderRadius: 20,
    cursor: "pointer",
    fontSize: 12,
    fontFamily: "inherit",
  },
  coursesHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 12,
  },
  copyBtn: {
    padding: "9px 18px",
    background: "#1a1a2e",
    color: "#f0c040",
    border: "none",
    borderRadius: 10,
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: 13,
    fontFamily: "inherit",
    flexShrink: 0,
  },
  progressBar: {
    height: 6,
    background: "#e5e7eb",
    borderRadius: 10,
    marginBottom: 20,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    background: "linear-gradient(90deg, #10b981, #34d399)",
    borderRadius: 10,
    transition: "width 0.4s ease",
  },
  coursesCat: {
    marginBottom: 16,
    background: "#fff",
    borderRadius: 12,
    border: "1px solid #f0ebe0",
    overflow: "hidden",
  },
  coursesCatTitle: {
    padding: "10px 14px",
    fontSize: 13,
    fontWeight: "bold",
    color: "#374151",
    background: "#fef9f0",
    borderBottom: "1px solid #f0ebe0",
    letterSpacing: 0.5,
  },
  courseItem: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "11px 14px",
    borderBottom: "1px solid #f9f5f0",
    width: "100%",
    background: "transparent",
    border: "none",
    borderBottom: "1px solid #f9f5f0",
    cursor: "pointer",
    textAlign: "left",
    fontFamily: "inherit",
    transition: "all 0.15s",
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    border: "2px solid #d1d5db",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    color: "#fff",
    fontWeight: "bold",
    flexShrink: 0,
    transition: "all 0.2s",
  },
  courseLabel: { flex: 1, fontSize: 14, color: "#374151" },
  countBadge: {
    fontSize: 11,
    background: "#f0c04022",
    color: "#92400e",
    padding: "2px 7px",
    borderRadius: 10,
    fontWeight: "bold",
  },
  doneMsg: {
    textAlign: "center",
    fontSize: 18,
    padding: 20,
    color: "#10b981",
    fontWeight: "bold",
  },
};

const css = `
  @keyframes slideUp {
    from { opacity: 0; transform: translateX(-50%) translateY(10px); }
    to { opacity: 1; transform: translateX(-50%) translateY(0); }
  }
  .fade-in { animation: fadeIn 0.4s ease; }
  .fade-out { animation: fadeOut 0.3s ease; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes fadeOut { from { opacity: 1; } to { opacity: 0.3; } }
  .gen-btn:hover { transform: scale(1.04); box-shadow: 0 6px 20px rgba(240,192,64,0.5) !important; }
  .gen-btn:active { transform: scale(0.97); }
  .day-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.12) !important; transition: all 0.2s; }
  .meal-btn:hover { background: #f9fafb !important; border-color: #9ca3af !important; }
  .item-row:hover { background: #fef9f0; }
  .course-item:hover { background: #fef9f0 !important; }
`;
