import { useState, useEffect, useMemo } from "react";
import { supabase } from "./supabaseClient";
import {
  Milk, Package, Users, TrendingUp, Plus, Minus, Trash2, LogOut,
  AlertTriangle, IndianRupee, Clock, Pencil, X, Check, Printer, Banknote, Smartphone, MessageCircle, Download
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";

const UNIT_SUGGESTIONS = ["L", "1L", "750ml", "500ml", "300ml", "250ml", "200ml", "kg", "pc", "dozen", "pair"];
const PAYMENT_METHODS = ["Cash", "Online"];
const SHOP_NAME = "Sahiwal Dairy & Sweets Shop";
// Any product may have one or more sellable "variants" (size/unit + its own
// price, stock and reorder level) — e.g. a water bottle sold as 1L, 750ml,
// 500ml and 200ml, each tracked separately. Older products saved before this
// existed only had flat unit/price/stock fields (plus an optional "second
// unit"); normalizeProduct upgrades those in memory into the same variants
// shape so every part of the app can treat all products identically.
function normalizeProduct(p) {
  if (Array.isArray(p.variants) && p.variants.length) return p;
  const variants = [{ unit: p.unit || "pc", price: p.price || 0, stock: p.stock || 0, reorderLevel: p.reorderLevel || 1 }];
  if (p.unit2) variants.push({ unit: p.unit2, price: p.price2 || 0, stock: p.stock2 || 0, reorderLevel: p.reorderLevel2 || 1 });
  return { ...p, variants };
}
function normalizeProducts(products) {
  return (products || []).map(normalizeProduct);
}
const CATEGORIES = ["Dairy", "Sweets", "Snacks", "Drinks", "Others"];

const ICON_OPTIONS = [
  { value: "milk", label: "Milk Bottle" },
  { value: "curd", label: "Curd Bowl" },
  { value: "paneer", label: "Paneer Block" },
  { value: "ghee", label: "Ghee Jar" },
  { value: "butter", label: "Butter Block" },
  { value: "buttermilk", label: "Buttermilk Glass" },
  { value: "cream", label: "Cream Swirl" },
  { value: "gulabjamun", label: "Gulab Jamun" },
  { value: "rasgulla", label: "Rasgulla" },
  { value: "jalebi", label: "Jalebi" },
  { value: "kajukatli", label: "Kaju Katli" },
  { value: "barfi", label: "Barfi" },
  { value: "laddu", label: "Laddu" },
  { value: "peda", label: "Peda" },
  { value: "rasmalai", label: "Rasmalai" },
  { value: "soanpapdi", label: "Soan Papdi" },
  { value: "water", label: "Water Bottle" },
  { value: "colddrink", label: "Cold Drink Can" },
  { value: "snacks", label: "Snack Packet" },
  { value: "other", label: "Other / Generic" },
];

const defaultProducts = [
  { id: "p1", name: "Full Cream Milk", category: "Dairy", icon: "milk", unit: "L", price: 68, stock: 120, reorderLevel: 30 },
  { id: "p2", name: "Toned Milk", category: "Dairy", icon: "milk", unit: "L", price: 54, stock: 150, reorderLevel: 30 },
  { id: "p3", name: "Curd", category: "Dairy", icon: "curd", unit: "kg", price: 90, stock: 40, reorderLevel: 15 },
  { id: "p4", name: "Paneer", category: "Dairy", icon: "paneer", unit: "kg", price: 320, stock: 12, reorderLevel: 8 },
  { id: "p5", name: "Ghee", category: "Dairy", icon: "ghee", unit: "kg", price: 620, stock: 18, reorderLevel: 6 },
  { id: "p6", name: "Butter", category: "Dairy", icon: "butter", unit: "kg", price: 480, stock: 9, reorderLevel: 10 },
  { id: "p7", name: "Buttermilk", category: "Dairy", icon: "buttermilk", unit: "L", price: 30, stock: 60, reorderLevel: 20 },
  { id: "p8", name: "Cream", category: "Dairy", icon: "cream", unit: "kg", price: 260, stock: 7, reorderLevel: 5 },
  { id: "sw1", name: "Gulab Jamun", category: "Sweets", icon: "gulabjamun", unit: "kg", price: 320, stock: 15, reorderLevel: 5 },
  { id: "sw2", name: "Rasgulla", category: "Sweets", icon: "rasgulla", unit: "kg", price: 300, stock: 15, reorderLevel: 5 },
  { id: "sw3", name: "Jalebi", category: "Sweets", icon: "jalebi", unit: "kg", price: 280, stock: 10, reorderLevel: 4 },
  { id: "sw4", name: "Kaju Katli", category: "Sweets", icon: "kajukatli", unit: "kg", price: 900, stock: 6, reorderLevel: 3 },
  { id: "sw5", name: "Barfi", category: "Sweets", icon: "barfi", unit: "kg", price: 400, stock: 8, reorderLevel: 4 },
  { id: "sw6", name: "Besan Laddu", category: "Sweets", icon: "laddu", unit: "kg", price: 360, stock: 10, reorderLevel: 4 },
  { id: "sw7", name: "Peda", category: "Sweets", icon: "peda", unit: "kg", price: 380, stock: 8, reorderLevel: 3 },
  { id: "sw8", name: "Rasmalai", category: "Sweets", icon: "rasmalai", unit: "kg", price: 340, stock: 8, reorderLevel: 3 },
  { id: "sw9", name: "Soan Papdi", category: "Sweets", icon: "soanpapdi", unit: "kg", price: 260, stock: 6, reorderLevel: 3 },
];

/* ---------------- helpers ---------------- */

function formatINR(n) {
  return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}
function todayStr(d = new Date()) {
  return d.toISOString().slice(0, 10);
}
function isoWeekInfo(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return { year: d.getUTCFullYear(), week };
}
const PERIOD_COUNT = { day: 14, week: 12, month: 12, quarter: 8, year: 6 };
function buildPeriodAnchors(period) {
  const count = PERIOD_COUNT[period];
  const anchors = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now);
    if (period === "day") d.setDate(d.getDate() - i);
    if (period === "week") d.setDate(d.getDate() - i * 7);
    if (period === "month") d.setMonth(d.getMonth() - i);
    if (period === "quarter") d.setMonth(d.getMonth() - i * 3);
    if (period === "year") d.setFullYear(d.getFullYear() - i);
    anchors.push(d);
  }
  return anchors;
}
function periodKey(d, period) {
  if (period === "day") return todayStr(d);
  if (period === "week") { const w = isoWeekInfo(d); return `${w.year}-W${w.week}`; }
  if (period === "month") return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  if (period === "quarter") return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;
  return `${d.getFullYear()}`;
}
function periodLabel(d, period) {
  if (period === "day") return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" });
  if (period === "week") { const w = isoWeekInfo(d); return `W${w.week}`; }
  if (period === "month") return d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
  if (period === "quarter") return `Q${Math.floor(d.getMonth() / 3) + 1} '${String(d.getFullYear()).slice(2)}`;
  return `${d.getFullYear()}`;
}
function buildPeriodSeries(sales, period) {
  const anchors = buildPeriodAnchors(period);
  const map = {};
  sales.forEach((s) => {
    const key = periodKey(new Date(s.timestamp), period);
    if (!map[key]) map[key] = { revenue: 0, units: 0 };
    map[key].revenue += s.total;
    map[key].units += s.qty;
  });
  return anchors.map((d) => {
    const key = periodKey(d, period);
    const agg = map[key] || { revenue: 0, units: 0 };
    return { key, label: periodLabel(d, period), revenue: agg.revenue, units: agg.units };
  });
}
const TIME_BUCKETS = ["Early Morning", "Midday", "Afternoon", "Evening", "Night"];
function timeBucketOf(date) {
  const h = date.getHours();
  if (h >= 6 && h < 10) return "Early Morning";
  if (h >= 10 && h < 14) return "Midday";
  if (h >= 14 && h < 18) return "Afternoon";
  if (h >= 18 && h < 22) return "Evening";
  return "Night";
}
function buildTimeOfDaySeries(sales) {
  const map = {};
  TIME_BUCKETS.forEach((b) => (map[b] = 0));
  sales.forEach((s) => { map[timeBucketOf(new Date(s.timestamp))] += s.total; });
  return TIME_BUCKETS.map((b) => ({ bucket: b, revenue: map[b] }));
}
function buildStaffSeries(sales, metric) {
  const map = {};
  sales.forEach((s) => {
    const name = s.loggedByName || "Unknown";
    if (!map[name]) map[name] = { revenue: 0, txns: 0 };
    map[name].revenue += s.total;
    map[name].txns += 1;
  });
  return Object.entries(map)
    .map(([name, v]) => ({ name, revenue: v.revenue, txns: v.txns }))
    .sort((a, b) => (metric === "txns" ? b.txns - a.txns : b.revenue - a.revenue));
}
function saleGroupLabel(date, groupBy) {
  if (groupBy === "day") return date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" });
  if (groupBy === "week") { const w = isoWeekInfo(date); return `Week ${w.week}, ${w.year}`; }
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}
function groupSales(sales, groupBy) {
  const map = {};
  sales.forEach((s) => {
    const d = new Date(s.timestamp);
    const key = periodKey(d, groupBy);
    if (!map[key]) map[key] = { key, label: saleGroupLabel(d, groupBy), sales: [], revenue: 0 };
    map[key].sales.push(s);
    map[key].revenue += s.total;
  });
  return Object.values(map).sort((a, b) => new Date(b.sales[0].timestamp) - new Date(a.sales[0].timestamp));
}
// Converts an ISO timestamp to the "YYYY-MM-DDTHH:mm" format <input type="datetime-local"> needs.
function toLocalInputValue(isoString) {
  const d = new Date(isoString);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function categoryOrder(products) {
  const set = new Set(products.map((p) => p.category || "Others"));
  const order = ["Dairy", "Sweets", "Snacks", "Drinks", "Others"];
  return [...order.filter((c) => set.has(c)), ...[...set].filter((c) => !order.includes(c))];
}
// A product's sellable options — one per size/unit variant it has, each
// carrying its own price, stock and reorder level. Works for a single-unit
// product, a dual-unit one, or a Water Bottle with four sizes — any count.
function unitOptions(p) {
  const variants = Array.isArray(p.variants) && p.variants.length ? p.variants : normalizeProduct(p).variants;
  return variants.map((v, i) => ({ key: i, unit: v.unit, price: v.price, stock: v.stock, reorderLevel: v.reorderLevel }));
}
function mapProfile(p) {
  return {
    id: p.id, name: p.name, role: p.role, phone: p.phone || "",
    shiftStart: p.shift_start, shiftEnd: p.shift_end, isAdmin: p.is_admin, email: p.email,
  };
}

/* ---------------- thumbnail icon system ---------------- */

const ICONS = {
  milk: { bg: "#E8F1FB", fg: "#3E7CB1", shape: "bottle" },
  curd: { bg: "#FFFDF5", fg: "#C9B665", shape: "bowl" },
  paneer: { bg: "#FFFDF7", fg: "#D8CA8F", shape: "cube" },
  ghee: { bg: "#FFF4DD", fg: "#C98A2B", shape: "jar" },
  butter: { bg: "#FFF3C4", fg: "#E8A93B", shape: "block" },
  buttermilk: { bg: "#F3F7EF", fg: "#8FAE7A", shape: "glass" },
  cream: { bg: "#FFFDF8", fg: "#D8C79A", shape: "swirl" },
  gulabjamun: { bg: "#3A1F14", fg: "#8B4A2B", shape: "pair" },
  rasgulla: { bg: "#EAF3EF", fg: "#FFFFFF", shape: "pairOutline" },
  jalebi: { bg: "#FFF0DA", fg: "#E8871E", shape: "spiral" },
  kajukatli: { bg: "#F4EFE3", fg: "#C7A65E", shape: "diamond" },
  barfi: { bg: "#F7F2E7", fg: "#DCC9A3", shape: "diamond" },
  laddu: { bg: "#FFF1D6", fg: "#E8A93B", shape: "texturedCircle" },
  peda: { bg: "#FBE9CE", fg: "#C98A2B", shape: "ellipse" },
  rasmalai: { bg: "#FFF9EC", fg: "#F0DFA9", shape: "disc" },
  soanpapdi: { bg: "#FFF6DC", fg: "#E8C25B", shape: "bar" },
  water: { bg: "#E6F6FA", fg: "#1F93AE", shape: "waterbottle" },
  colddrink: { bg: "#FDEBEE", fg: "#D6435B", shape: "can" },
  snacks: { bg: "#FFF3DE", fg: "#D98A2E", shape: "packet" },
  other: { bg: "#EFEFEF", fg: "#9B9B9B", shape: "box" },
};

function ShapeSVG({ fg, shape }) {
  switch (shape) {
    case "bottle": return (<g>
      <rect x="14" y="6" width="12" height="6" rx="2" fill={fg} />
      <path d="M12 12h16l2 6v18a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V18z" fill={fg} opacity="0.28" stroke={fg} strokeWidth="1.6" />
    </g>);
    case "bowl": return (<g>
      <ellipse cx="20" cy="15" rx="13" ry="4" fill="none" stroke={fg} strokeWidth="1.6" />
      <path d="M7 15c0 8 4 15 13 15s13-7 13-15" fill={fg} opacity="0.28" stroke={fg} strokeWidth="1.6" />
    </g>);
    case "cube": return <rect x="9" y="9" width="22" height="22" rx="3" fill={fg} opacity="0.35" stroke={fg} strokeWidth="1.6" />;
    case "jar": return (<g>
      <rect x="12" y="6" width="16" height="5" rx="1.5" fill={fg} />
      <rect x="10" y="11" width="20" height="23" rx="4" fill={fg} opacity="0.3" stroke={fg} strokeWidth="1.6" />
    </g>);
    case "block": return <rect x="8" y="13" width="24" height="16" rx="3" fill={fg} opacity="0.5" stroke={fg} strokeWidth="1.6" />;
    case "glass": return <path d="M13 8h14l-2 24a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2z" fill={fg} opacity="0.3" stroke={fg} strokeWidth="1.6" />;
    case "swirl": return (<g>
      <circle cx="20" cy="22" r="11" fill={fg} opacity="0.35" stroke={fg} strokeWidth="1.4" />
      <path d="M20 22c3-6 3-10 0-14" fill="none" stroke={fg} strokeWidth="1.6" />
    </g>);
    case "pair": return (<g>
      <circle cx="15" cy="24" r="8" fill={fg} />
      <circle cx="25" cy="17" r="7" fill={fg} opacity="0.75" />
    </g>);
    case "pairOutline": return (<g>
      <circle cx="15" cy="24" r="8" fill={fg} stroke="#CFE0D6" strokeWidth="1.4" />
      <circle cx="25" cy="17" r="7" fill={fg} stroke="#CFE0D6" strokeWidth="1.4" />
    </g>);
    case "spiral": return (
      <path d="M20 20 m-1,0 a1,1 0 1,1 2,0 a3,3 0 1,1 -6,0 a5,5 0 1,1 10,0 a7,7 0 1,1 -14,0 a9,9 0 1,1 18,0" fill="none" stroke={fg} strokeWidth="2" />
    );
    case "diamond": return <rect x="11" y="11" width="18" height="18" rx="2" fill={fg} opacity="0.45" stroke={fg} strokeWidth="1.6" transform="rotate(45 20 20)" />;
    case "texturedCircle": return (<g>
      <circle cx="20" cy="20" r="12" fill={fg} opacity="0.55" />
      <circle cx="15" cy="16" r="1.4" fill="#8B5E13" />
      <circle cx="24" cy="15" r="1.4" fill="#8B5E13" />
      <circle cx="21" cy="24" r="1.4" fill="#8B5E13" />
    </g>);
    case "ellipse": return <ellipse cx="20" cy="21" rx="13" ry="9" fill={fg} opacity="0.55" stroke={fg} strokeWidth="1.4" />;
    case "disc": return (<g>
      <circle cx="20" cy="20" r="12" fill={fg} opacity="0.65" />
      <ellipse cx="17" cy="15" rx="5" ry="2.5" fill="#fff" opacity="0.6" />
    </g>);
    case "bar": return (<g>
      <rect x="7" y="14" width="26" height="12" rx="2" fill={fg} opacity="0.5" stroke={fg} strokeWidth="1.4" />
      <line x1="12" y1="14" x2="12" y2="26" stroke={fg} strokeWidth="1" />
      <line x1="18" y1="14" x2="18" y2="26" stroke={fg} strokeWidth="1" />
      <line x1="24" y1="14" x2="24" y2="26" stroke={fg} strokeWidth="1" />
      <line x1="30" y1="14" x2="30" y2="26" stroke={fg} strokeWidth="1" />
    </g>);
    case "waterbottle": return (<g>
      <path d="M17 4h6v5l3 3v20a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V12l3-3z" fill={fg} opacity="0.22" stroke={fg} strokeWidth="1.6" />
      <path d="M13 21c2 1.5 4-1 6 0s4-1 6 0" fill="none" stroke={fg} strokeWidth="1.3" />
    </g>);
    case "can": return (<g>
      <rect x="11" y="9" width="18" height="24" rx="4" fill={fg} opacity="0.45" stroke={fg} strokeWidth="1.6" />
      <ellipse cx="20" cy="9" rx="9" ry="2.2" fill={fg} opacity="0.85" />
      <ellipse cx="20" cy="33" rx="9" ry="2" fill={fg} opacity="0.5" />
    </g>);
    case "packet": return (<g>
      <path d="M12 14 L14 9 Q20 5 26 9 L28 14 L27 33 Q20 36.5 13 33 Z" fill={fg} opacity="0.4" stroke={fg} strokeWidth="1.6" />
      <line x1="13.5" y1="16.5" x2="26.5" y2="16.5" stroke={fg} strokeWidth="1.2" />
    </g>);
    default: return <rect x="10" y="10" width="20" height="20" rx="4" fill={fg} opacity="0.4" stroke={fg} strokeWidth="1.6" />;
  }
}

function Thumb({ icon = "other", size = 36 }) {
  const cfg = ICONS[icon] || ICONS.other;
  return (
    <div className="thumb" style={{ width: size, height: size, background: cfg.bg }}>
      <svg width={size * 0.66} height={size * 0.66} viewBox="0 0 40 40">
        <ShapeSVG fg={cfg.fg} shape={cfg.shape} />
      </svg>
    </div>
  );
}

function StockGauge({ percent }) {
  const p = Math.max(0, Math.min(100, percent));
  const color = p <= 25 ? "var(--warn)" : p <= 55 ? "var(--accent)" : "var(--primary)";
  return <div className="gauge-track"><div className="gauge-fill" style={{ width: `${p}%`, background: color }} /></div>;
}

function StampBadge({ label, tone = "primary" }) {
  return <div className={`stamp stamp-${tone}`}><span>{label}</span></div>;
}

/* ---------------- app root ---------------- */

export default function DairyShopApp() {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [shopData, setShopData] = useState({ products: [], sales: [] });
  const [staffList, setStaffList] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [tab, setTab] = useState("overview");
  const [authError, setAuthError] = useState("");
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let subscription;
    (async () => {
      const { data: { session: sess } } = await supabase.auth.getSession();
      setSession(sess);
      if (sess) await bootstrapUser(sess);
      setLoading(false);

      const { data: listener } = supabase.auth.onAuthStateChange((_event, sess2) => {
        setSession(sess2);
        if (sess2) bootstrapUser(sess2);
        else { setProfile(null); setShopData({ products: [], sales: [] }); setStaffList([]); setCustomers([]); }
      });
      subscription = listener.subscription;
    })();
    return () => subscription && subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    const channel = supabase
      .channel("shop_data_live")
      .on("postgres_changes", { event: "*", schema: "public", table: "shop_data" }, (payload) => {
        if (payload.new && payload.new.payload) {
          setShopData({ products: normalizeProducts(payload.new.payload.products), sales: payload.new.payload.sales || [] });
        }
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [session]);

  async function bootstrapUser(sess) {
    const uid = sess.user.id;

    let { data: prof } = await supabase.from("staff_profiles").select("*").eq("id", uid).maybeSingle();
    if (!prof) {
      const { data: created } = await supabase.from("staff_profiles").insert({
        id: uid, email: sess.user.email, name: sess.user.email.split("@")[0],
        role: "Store Manager", is_admin: false, shift_start: "09:00", shift_end: "17:00",
      }).select().single();
      prof = created;
    }
    setProfile(prof);

    let { data: sd } = await supabase.from("shop_data").select("*").eq("id", 1).maybeSingle();
    if (!sd) {
      const { data: created } = await supabase.from("shop_data")
        .insert({ id: 1, payload: { products: defaultProducts, sales: [] } }).select().single();
      sd = created;
    }
    setShopData({ products: normalizeProducts(sd.payload.products), sales: sd.payload.sales || [] });

    await refreshStaff();
    await refreshCustomers();
  }

  async function refreshStaff() {
    const { data: rows } = await supabase.from("staff_profiles").select("*");
    setStaffList((rows || []).map(mapProfile));
  }

  async function refreshCustomers() {
    const { data: rows } = await supabase.from("customers").select("*").order("last_seen", { ascending: false });
    setCustomers(rows || []);
  }

  // Looks up a customer by phone number; creates a new record or updates
  // their visit count/consent if they already exist. Never downgrades a
  // customer from "consented" back to "not consented" just because a later
  // sale left the checkbox unticked — consent, once given, stays given
  // unless the customer is edited directly.
  async function saveCustomer(phoneRaw, name, consent) {
    const phone = (phoneRaw || "").replace(/\D/g, "");
    if (!phone) return;
    const { data: existing } = await supabase.from("customers").select("*").eq("phone", phone).maybeSingle();
    if (existing) {
      await supabase.from("customers").update({
        name: name || existing.name,
        consent_marketing: existing.consent_marketing || !!consent,
        last_seen: new Date().toISOString(),
        visit_count: (existing.visit_count || 1) + 1,
      }).eq("id", existing.id);
    } else {
      await supabase.from("customers").insert({ phone, name: name || null, consent_marketing: !!consent });
    }
    await refreshCustomers();
  }

  async function persist(next) {
    setShopData({ products: next.products, sales: next.sales });
    const { error } = await supabase.from("shop_data")
      .update({ payload: { products: next.products, sales: next.sales }, updated_at: new Date().toISOString() })
      .eq("id", 1);
    setSaveError(!!error);
  }

  async function addStaffProfile(form) {
    const { error } = await supabase.from("staff_profiles").insert({
      id: form.uid, email: form.email, name: form.name, role: form.role,
      is_admin: false, phone: form.phone, shift_start: form.shiftStart, shift_end: form.shiftEnd,
    });
    if (!error) await refreshStaff();
    return error;
  }
  async function updateStaffProfile(id, form) {
    const { error } = await supabase.from("staff_profiles").update({
      name: form.name, role: form.role, phone: form.phone, shift_start: form.shiftStart, shift_end: form.shiftEnd,
    }).eq("id", id);
    if (!error) await refreshStaff();
    return error;
  }
  async function removeStaffProfile(id) {
    const { error } = await supabase.from("staff_profiles").delete().eq("id", id);
    if (!error) await refreshStaff();
    return error;
  }

  async function handleLogin(email, password) {
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  }
  async function handleLogout() {
    await supabase.auth.signOut();
    setTab("overview");
  }

  if (loading) {
    return <Shell><div className="loading-wrap"><Milk size={28} className="pulse" /><p>Loading shop data…</p></div></Shell>;
  }

  if (!session || !profile) {
    return <Shell><SignInForm onLogin={handleLogin} error={authError} /></Shell>;
  }

  const role = profile.is_admin ? "admin" : "manager";
  const data = { ...shopData, staff: staffList };
  const activeStaff = mapProfile(profile);

  return (
    <Shell>
      <div className="topbar">
        <div className="brand">
          <Milk size={22} />
          <div>
            <div className="brand-name">Sahiwal Dairy &amp; Sweets Shop</div>
            <div className="brand-sub">{role === "admin" ? "Admin console" : `Sales desk · ${activeStaff.name}`}</div>
          </div>
        </div>
        <div className="topbar-right">
          {saveError && <span className="save-warn"><AlertTriangle size={14} /> sync issue</span>}
          <StampBadge label={role === "admin" ? "ADMIN" : "MANAGER"} tone={role === "admin" ? "primary" : "accent"} />
          <button className="btn-ghost" onClick={handleLogout}><LogOut size={15} /> Sign out</button>
        </div>
      </div>
      {role === "admin"
        ? <AdminView data={data} persist={persist} tab={tab} setTab={setTab} customers={customers}
            onAddStaff={addStaffProfile} onUpdateStaff={updateStaffProfile} onRemoveStaff={removeStaffProfile} />
        : <ManagerView data={data} persist={persist} activeStaff={activeStaff} tab={tab} setTab={setTab} onSaveCustomer={saveCustomer} />}
    </Shell>
  );
}

function Shell({ children }) {
  return (<div className="shell">{children}<style>{css}</style></div>);
}

/* ---------------- sign in ---------------- */

function SignInForm({ onLogin, error }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!email || !password) return;
    setSubmitting(true);
    await onLogin(email, password);
    setSubmitting(false);
  }

  return (
    <div className="gate">
      <div className="gate-card">
        <div className="gate-mark"><Milk size={26} /></div>
        <h1>Sahiwal Dairy &amp; Sweets Shop</h1>
        <p className="gate-tag">Live inventory &amp; sales for your dairy counter</p>
        <div className="gate-form">
          <label>Email</label>
          <input value={email} autoFocus placeholder="you@example.com"
            onChange={(e) => setEmail(e.target.value)} />
          <label>Password</label>
          <input type="password" value={password} placeholder="••••••••"
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()} />
          {error && <div className="err-text">{error}</div>}
          <button className="btn-primary wide" disabled={!email || !password || submitting} onClick={submit}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
          <p className="hint-text">
            New here? Your shop admin creates your login in the Supabase dashboard —
            ask them for your email and password.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------------- product picker ---------------- */

function ProductPicker({ products, value, onChange }) {
  const categories = useMemo(() => categoryOrder(products), [products]);
  const [cat, setCat] = useState(categories[0] || "Dairy");
  useEffect(() => { if (categories.length && !categories.includes(cat)) setCat(categories[0]); }, [categories]);
  const shown = products.filter((p) => (p.category || "Others") === cat);

  return (
    <div>
      <div className="chip-row">
        {categories.map((c) => (
          <button key={c} className={cat === c ? "chip active" : "chip"} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="picker-grid">
        {shown.map((p) => {
          const opts = unitOptions(p);
          const allOut = opts.every((o) => o.stock <= 0);
          return (
            <button key={p.id} disabled={allOut}
              className={"picker-tile" + (value === p.id ? " selected" : "")}
              onClick={() => onChange(p.id)}>
              <Thumb icon={p.icon} size={42} />
              <div className="picker-name">{p.name}</div>
              {opts.map((o) => (
                <div key={o.key} className={"picker-price mono" + (o.key > 0 ? " picker-price-alt" : "")}>
                  {formatINR(o.price)}/{o.unit}
                </div>
              ))}
              {allOut && <div className="picker-oos">Out of stock</div>}
            </button>
          );
        })}
        {shown.length === 0 && <div className="empty-note">No items in this category yet.</div>}
      </div>
    </div>
  );
}

/* ---------------- manager view ---------------- */

function ManagerView({ data, persist, activeStaff, tab, setTab, onSaveCustomer }) {
  const [productId, setProductId] = useState(data.products[0]?.id || "");
  const [unitKey, setUnitKey] = useState(0);
  const [qty, setQty] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [justLogged, setJustLogged] = useState(false);
  const [receiptTime, setReceiptTime] = useState(new Date());
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerConsent, setCustomerConsent] = useState(false);

  const product = data.products.find((p) => p.id === productId);
  const opts = product ? unitOptions(product) : [];
  const chosen = opts.find((o) => o.key === unitKey) || opts[0];
  const total = chosen ? chosen.price * qty : 0;
  const phoneDigits = customerPhone.replace(/\D/g, "");

  function selectProduct(id) {
    setProductId(id);
    setUnitKey(0);
    setQty(1);
  }

  const mySalesToday = data.sales.filter(
    (s) => s.loggedById === activeStaff?.id && s.timestamp.slice(0, 10) === todayStr()
  );
  const myTotalToday = mySalesToday.reduce((sum, s) => sum + s.total, 0);

  async function logSale() {
    if (!product || !chosen || qty <= 0 || qty > chosen.stock) return;
    const sale = {
      id: "sale_" + Date.now(), productId: product.id, productName: product.name,
      unit: chosen.unit, qty, pricePerUnit: chosen.price, total, paymentMethod,
      timestamp: new Date().toISOString(), loggedById: activeStaff?.id, loggedByName: activeStaff?.name || "Unknown",
    };
    const nextProducts = data.products.map((p) => {
      if (p.id !== product.id) return p;
      const variants = unitOptions(p).map((v, i) => v.key === chosen.key ? { ...v, stock: +(v.stock - qty).toFixed(2) } : { unit: v.unit, price: v.price, stock: v.stock, reorderLevel: v.reorderLevel });
      return { ...p, variants };
    });
    await persist({ ...data, products: nextProducts, sales: [sale, ...data.sales] });
    setQty(1); setJustLogged(true); setTimeout(() => setJustLogged(false), 1800);
    setCustomerPhone(""); setCustomerName(""); setCustomerConsent(false);
  }

  function printBill() {
    setReceiptTime(new Date());
    // Give React a tick to render the updated receipt timestamp before the
    // print dialog opens, since window.print() reads the DOM synchronously.
    setTimeout(() => window.print(), 50);
  }

  function billMessageText() {
    const now = new Date();
    return [
      `*${SHOP_NAME}*`,
      `${now.toLocaleDateString("en-IN")} ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`,
      "",
      `${product ? product.name : ""} — ${qty}${chosen ? chosen.unit : ""} x ${chosen ? formatINR(chosen.price) : ""}`,
      `Total: ${formatINR(total)}`,
      `Payment: ${paymentMethod}`,
      "",
      "Thank you for shopping with us!",
    ].join("\n");
  }

  function sendWhatsApp() {
    if (phoneDigits.length !== 10) return;
    const url = `https://wa.me/91${phoneDigits}?text=${encodeURIComponent(billMessageText())}`;
    window.open(url, "_blank");
    onSaveCustomer(phoneDigits, customerName.trim(), customerConsent);
  }

  return (
    <div className="content">
      <div className="tabs">
        <button className={tab === "overview" ? "tab active" : "tab"} onClick={() => setTab("overview")}>Log a sale</button>
        <button className={tab === "stock" ? "tab active" : "tab"} onClick={() => setTab("stock")}>Stock levels</button>
        <button className={tab === "mysales" ? "tab active" : "tab"} onClick={() => setTab("mysales")}>My sales today</button>
      </div>

      {tab === "overview" && (
        <div className="grid-2">
          <div className="card">
            <h2>New sale</h2>
            <div className="form-row">
              <label>Product</label>
              <ProductPicker products={data.products} value={productId} onChange={selectProduct} />
            </div>
            {product && opts.length > 1 && (
              <div className="form-row">
                <label>Sell by</label>
                <div className="chip-row">
                  {opts.map((o) => (
                    <button key={o.key} className={unitKey === o.key ? "chip active" : "chip"}
                      onClick={() => { setUnitKey(o.key); setQty(1); }}>
                      {o.unit} · {formatINR(o.price)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="form-row">
              <label>Quantity {chosen ? `(${chosen.stock} ${chosen.unit} in stock)` : ""}</label>
              <div className="qty-stepper">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus size={16} /></button>
                <input type="number" value={qty} min={1} max={chosen?.stock || 1}
                  onChange={(e) => setQty(Math.max(0, Number(e.target.value)))} />
                <button onClick={() => setQty((q) => Math.min(chosen?.stock || q, q + 1))}><Plus size={16} /></button>
              </div>
            </div>
            <div className="form-row">
              <label>Payment</label>
              <div className="chip-row">
                <button className={paymentMethod === "Cash" ? "chip active" : "chip"} onClick={() => setPaymentMethod("Cash")}>
                  <Banknote size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Cash
                </button>
                <button className={paymentMethod === "Online" ? "chip active" : "chip"} onClick={() => setPaymentMethod("Online")}>
                  <Smartphone size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Online
                </button>
              </div>
            </div>
            {chosen && qty > chosen.stock && <div className="err-text">Only {chosen.stock} {chosen.unit} left.</div>}
            <div className="sale-total"><span>Total</span><span className="mono">{formatINR(total)}</span></div>
            <div className="sale-actions-row">
              <button className="btn-primary wide" disabled={!chosen || qty <= 0 || qty > chosen.stock} onClick={logSale}>
                <Check size={16} /> Log sale
              </button>
              <button className="btn-secondary wide" disabled={!chosen || qty <= 0} onClick={printBill}>
                <Printer size={16} /> Print bill
              </button>
            </div>
            {justLogged && <div className="success-toast">Sale logged ✓</div>}

            <div className="whatsapp-block">
              <label className="whatsapp-label"><MessageCircle size={14} style={{ verticalAlign: "-2px" }} /> Send bill on WhatsApp (optional)</label>
              <div className="whatsapp-fields">
                <input type="tel" placeholder="10-digit number" value={customerPhone} maxLength={10}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} />
                <input placeholder="Customer name (optional)" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
              </div>
              <label className="whatsapp-consent">
                <input type="checkbox" checked={customerConsent} onChange={(e) => setCustomerConsent(e.target.checked)} />
                Customer agrees to receive product updates on WhatsApp
              </label>
              <button className="btn-whatsapp wide" disabled={!chosen || qty <= 0 || phoneDigits.length !== 10} onClick={sendWhatsApp}>
                <MessageCircle size={16} /> Send via WhatsApp
              </button>
            </div>

            {/* Only rendered visibly when printing (see .receipt-print / @media print rules) */}
            <div className="receipt-print">
              <div className="receipt-shop-name">{SHOP_NAME}</div>
              <div className="receipt-line">{receiptTime.toLocaleDateString("en-IN")} {receiptTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</div>
              <div className="receipt-line">Served by: {activeStaff?.name || ""}</div>
              <div className="receipt-divider" />
              <div className="receipt-item-row">
                <span>{product ? product.name : ""}</span>
                <span>{qty}{chosen ? chosen.unit : ""} × {chosen ? formatINR(chosen.price) : ""}</span>
              </div>
              <div className="receipt-divider" />
              <div className="receipt-item-row receipt-total-row"><span>Total</span><span>{formatINR(total)}</span></div>
              <div className="receipt-line">Payment: {paymentMethod}</div>
              <div className="receipt-divider" />
              <div className="receipt-thankyou">Thank you, visit again!</div>
            </div>
          </div>

          <div className="card">
            <h2>Today so far</h2>
            <div className="stat-line"><span>Your revenue today</span><span className="mono big">{formatINR(myTotalToday)}</span></div>
            <div className="stat-line"><span>Transactions</span><span className="mono">{mySalesToday.length}</span></div>
            <div className="mini-list">
              {mySalesToday.slice(0, 6).map((s) => (
                <div key={s.id} className="mini-row">
                  <span>{s.productName}</span><span className="mono">{s.qty}{s.unit}</span><span className="mono">{formatINR(s.total)}</span>
                </div>
              ))}
              {mySalesToday.length === 0 && <div className="empty-note">No sales logged yet today.</div>}
            </div>
          </div>
        </div>
      )}

      {tab === "stock" && (
        <div className="card"><h2>Current stock</h2><StockGrid products={data.products} /></div>
      )}

      {tab === "mysales" && (
        <div className="card">
          <h2>All your sales today</h2>
          <table className="tbl">
            <thead><tr><th>Time</th><th>Product</th><th>Qty</th><th>Total</th><th>Payment</th></tr></thead>
            <tbody>
              {mySalesToday.map((s) => (
                <tr key={s.id}>
                  <td>{new Date(s.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</td>
                  <td>{s.productName}</td><td className="mono">{s.qty}{s.unit}</td><td className="mono">{formatINR(s.total)}</td>
                  <td>{s.paymentMethod || "—"}</td>
                </tr>
              ))}
              {mySalesToday.length === 0 && <tr><td colSpan={5} className="empty-note">Nothing logged yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function isLowStock(p) {
  return unitOptions(p).some((o) => o.stock <= o.reorderLevel);
}

function ProductStockTile({ p }) {
  const opts = unitOptions(p);
  return (
    <div className="stock-tile">
      <Thumb icon={p.icon} size={38} />
      <div className="stock-tile-info">
        <div className="stock-name">{p.name}</div>
        {opts.map((o, i) => (
          <div key={o.key} className={i > 0 ? "second-unit-stock" : undefined}>
            <div className="stock-qty mono">{o.stock} {o.unit}</div>
            <StockGauge percent={(o.stock / Math.max(o.reorderLevel * 3, 1)) * 100} />
            {o.stock <= o.reorderLevel && (
              <div className="low-flag"><AlertTriangle size={12} /> low stock{i > 0 ? ` (${o.unit})` : ""}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StockGrid({ products }) {
  const categories = useMemo(() => categoryOrder(products), [products]);
  return (
    <div>
      {categories.map((cat) => (
        <div key={cat} className="cat-block">
          <div className="cat-heading">{cat}</div>
          <div className="stock-grid">
            {products.filter((p) => (p.category || "Others") === cat).map((p) => (
              <ProductStockTile key={p.id} p={p} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- admin view ---------------- */

function AdminView({ data, persist, tab, setTab, customers, onAddStaff, onUpdateStaff, onRemoveStaff }) {
  return (
    <div className="content">
      <div className="tabs">
        <button className={tab === "overview" ? "tab active" : "tab"} onClick={() => setTab("overview")}>Overview</button>
        <button className={tab === "inventory" ? "tab active" : "tab"} onClick={() => setTab("inventory")}>Inventory</button>
        <button className={tab === "staff" ? "tab active" : "tab"} onClick={() => setTab("staff")}>Staff</button>
        <button className={tab === "customers" ? "tab active" : "tab"} onClick={() => setTab("customers")}>Customers</button>
        <button className={tab === "trends" ? "tab active" : "tab"} onClick={() => setTab("trends")}>Trends</button>
        <button className={tab === "sales" ? "tab active" : "tab"} onClick={() => setTab("sales")}>Sales log</button>
      </div>
      {tab === "overview" && <StatsPanel data={data} />}
      {tab === "inventory" && <InventoryPanel data={data} persist={persist} />}
      {tab === "staff" && <StaffPanel data={data} onAddStaff={onAddStaff} onUpdateStaff={onUpdateStaff} onRemoveStaff={onRemoveStaff} />}
      {tab === "customers" && <CustomersPanel customers={customers} />}
      {tab === "trends" && <TrendsPanel data={data} />}
      {tab === "sales" && <SalesLogPanel data={data} persist={persist} />}
    </div>
  );
}

function CustomersPanel({ customers }) {
  const consented = customers.filter((c) => c.consent_marketing);

  function copyConsentedNumbers() {
    const text = consented.map((c) => c.phone).join(", ");
    navigator.clipboard?.writeText(text);
  }

  function exportCSV() {
    const header = "Phone,Name,Marketing Consent,First Seen,Last Seen,Visits\n";
    const rows = customers.map((c) => [
      c.phone, c.name || "", c.consent_marketing ? "Yes" : "No",
      new Date(c.first_seen).toLocaleDateString("en-IN"), new Date(c.last_seen).toLocaleDateString("en-IN"), c.visit_count,
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "customers.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="card">
      <div className="card-head-row">
        <h2><Users size={15} style={{ verticalAlign: "-2px" }} /> Customers</h2>
        <div className="chip-row">
          <button className="chip" onClick={copyConsentedNumbers}>Copy consented numbers</button>
          <button className="chip" onClick={exportCSV}><Download size={12} style={{ verticalAlign: "-2px", marginRight: 3 }} />Export CSV</button>
        </div>
      </div>
      <p className="hint-text">
        Built automatically whenever a bill is sent on WhatsApp from the sales screen. Only customers marked "Yes" below agreed to receive product updates — the rest just got a receipt and shouldn't be sent marketing messages.
      </p>
      <div className="stat-cards" style={{ marginBottom: 16 }}>
        <div className="stat-card"><Users size={16} /><div className="stat-card-label">Total customers</div><div className="stat-card-value mono">{customers.length}</div></div>
        <div className="stat-card"><MessageCircle size={16} /><div className="stat-card-label">Opted in to updates</div><div className="stat-card-value mono">{consented.length}</div></div>
      </div>
      <table className="tbl">
        <thead><tr><th>Phone</th><th>Name</th><th>Updates OK?</th><th>First seen</th><th>Last seen</th><th>Visits</th></tr></thead>
        <tbody>
          {customers.map((c) => (
            <tr key={c.id}>
              <td className="mono">{c.phone}</td>
              <td>{c.name || "—"}</td>
              <td>{c.consent_marketing ? "Yes" : "No"}</td>
              <td>{new Date(c.first_seen).toLocaleDateString("en-IN")}</td>
              <td>{new Date(c.last_seen).toLocaleDateString("en-IN")}</td>
              <td className="mono">{c.visit_count}</td>
            </tr>
          ))}
          {customers.length === 0 && <tr><td colSpan={6} className="empty-note">No customers saved yet — they're added when a bill is sent via WhatsApp.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function StatsPanel({ data }) {
  const today = todayStr();
  const todaySales = data.sales.filter((s) => s.timestamp.slice(0, 10) === today);
  const todayRevenue = todaySales.reduce((sum, s) => sum + s.total, 0);
  const todayUnits = todaySales.reduce((sum, s) => sum + s.qty, 0);
  const stockValue = data.products.reduce((sum, p) => sum + unitOptions(p).reduce((s, o) => s + o.stock * o.price, 0), 0);
  const lowStock = data.products.filter(isLowStock);

  return (
    <div>
      <div className="stat-cards">
        <div className="stat-card"><IndianRupee size={16} /><div className="stat-card-label">Today's revenue</div><div className="stat-card-value mono">{formatINR(todayRevenue)}</div></div>
        <div className="stat-card"><Milk size={16} /><div className="stat-card-label">Units sold today</div><div className="stat-card-value mono">{todayUnits}</div></div>
        <div className="stat-card"><Package size={16} /><div className="stat-card-label">Stock value</div><div className="stat-card-value mono">{formatINR(stockValue)}</div></div>
        <div className="stat-card warn-card"><AlertTriangle size={16} /><div className="stat-card-label">Low stock items</div><div className="stat-card-value mono">{lowStock.length}</div></div>
      </div>

      {lowStock.length > 0 && (
        <div className="card">
          <h2><AlertTriangle size={15} style={{ verticalAlign: "-2px" }} /> Reorder soon</h2>
          <div className="stock-grid">
            {lowStock.map((p) => <ProductStockTile key={p.id} p={p} />)}
          </div>
        </div>
      )}

      <div className="card"><h2>Full stock overview</h2><StockGrid products={data.products} /></div>
    </div>
  );
}

function TrendsPanel({ data }) {
  const [period, setPeriod] = useState("week");
  const [staffMetric, setStaffMetric] = useState("revenue");

  const series = useMemo(() => buildPeriodSeries(data.sales, period), [data.sales, period]);
  const timeSeries = useMemo(() => buildTimeOfDaySeries(data.sales), [data.sales]);
  const staffSeries = useMemo(() => buildStaffSeries(data.sales, staffMetric), [data.sales, staffMetric]);
  const topProducts = useMemo(() => {
    const map = {};
    data.sales.forEach((s) => { map[s.productName] = (map[s.productName] || 0) + s.qty; });
    return Object.entries(map).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 6);
  }, [data.sales]);

  return (
    <div>
      <div className="card">
        <div className="card-head-row">
          <h2><TrendingUp size={15} style={{ verticalAlign: "-2px" }} /> Sales trend</h2>
          <div className="chip-row">
            {["day", "week", "month", "quarter", "year"].map((p) => (
              <button key={p} className={period === p ? "chip active" : "chip"} onClick={() => setPeriod(p)}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={series}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--ink-soft)" }} />
            <YAxis tick={{ fontSize: 11, fill: "var(--ink-soft)" }} width={50} />
            <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
            <Line type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Sales by time of day</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={timeSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: "var(--ink-soft)" }} interval={0} angle={-12} textAnchor="end" height={46} />
              <YAxis tick={{ fontSize: 11, fill: "var(--ink-soft)" }} width={45} />
              <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="revenue" fill="var(--accent)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-head-row">
            <h2><Users size={15} style={{ verticalAlign: "-2px" }} /> Sales by staff</h2>
            <div className="chip-row">
              <button className={staffMetric === "revenue" ? "chip active" : "chip"} onClick={() => setStaffMetric("revenue")}>Revenue</button>
              <button className={staffMetric === "txns" ? "chip active" : "chip"} onClick={() => setStaffMetric("txns")}>Transactions</button>
            </div>
          </div>
          {staffSeries.length === 0 ? <div className="empty-note">No sales logged yet.</div> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={staffSeries} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "var(--ink-soft)" }} />
                <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11, fill: "var(--ink-soft)" }} />
                <Tooltip formatter={(v) => staffMetric === "revenue" ? formatINR(v) : v} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey={staffMetric} fill="var(--primary)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card">
        <h2>Top products (all time, by units)</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={topProducts} layout="vertical" margin={{ left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
            <XAxis type="number" tick={{ fontSize: 11, fill: "var(--ink-soft)" }} />
            <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11, fill: "var(--ink-soft)" }} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
            <Bar dataKey="qty" fill="var(--accent)" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function InventoryPanel({ data, persist }) {
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const blankForm = { name: "", category: "Dairy", icon: "milk", variants: [{ unit: "L", price: "", stock: "", reorderLevel: "" }] };
  const [form, setForm] = useState(blankForm);

  function startEdit(p) {
    setEditing(p.id);
    setForm({
      name: p.name, category: p.category || "Dairy", icon: p.icon || "other",
      variants: unitOptions(p).map((v) => ({ unit: v.unit, price: v.price, stock: v.stock, reorderLevel: v.reorderLevel })),
    });
  }
  function startAdd() { setAdding(true); setForm(blankForm); }

  function buildProductFields(f) {
    const variants = f.variants
      .filter((v) => v.unit && v.unit.trim())
      .map((v) => ({ unit: v.unit.trim(), price: Number(v.price) || 0, stock: Number(v.stock) || 0, reorderLevel: Number(v.reorderLevel) || 1 }));
    return {
      name: f.name.trim(), category: f.category, icon: f.icon,
      variants: variants.length ? variants : [{ unit: "pc", price: 0, stock: 0, reorderLevel: 1 }],
    };
  }

  async function saveEdit(id) {
    const next = data.products.map((p) => p.id === id ? { ...p, ...buildProductFields(form) } : p);
    await persist({ ...data, products: next });
    setEditing(null);
  }
  async function saveNew() {
    if (!form.name.trim()) return;
    const product = { id: "p_" + Date.now(), ...buildProductFields(form) };
    await persist({ ...data, products: [...data.products, product] });
    setAdding(false);
  }
  async function removeProduct(id) { await persist({ ...data, products: data.products.filter((p) => p.id !== id) }); }
  async function quickRestock(id, amount, variantIndex = 0) {
    const next = data.products.map((p) => {
      if (p.id !== id) return p;
      const variants = unitOptions(p).map((v, i) => i === variantIndex
        ? { unit: v.unit, price: v.price, stock: Math.max(0, +(v.stock + amount).toFixed(2)), reorderLevel: v.reorderLevel }
        : { unit: v.unit, price: v.price, stock: v.stock, reorderLevel: v.reorderLevel });
      return { ...p, variants };
    });
    await persist({ ...data, products: next });
  }

  return (
    <div className="card">
      <div className="card-head-row"><h2>Inventory</h2><button className="btn-primary" onClick={startAdd}><Plus size={15} /> Add product</button></div>
      {adding && <ProductForm form={form} setForm={setForm} onCancel={() => setAdding(false)} onSave={saveNew} saveLabel="Add" />}
      <table className="tbl">
        <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Reorder at</th><th></th></tr></thead>
        <tbody>
          {data.products.map((p) => (
            editing === p.id ? (
              <tr key={p.id}><td colSpan={6}>
                <ProductForm form={form} setForm={setForm} onCancel={() => setEditing(null)} onSave={() => saveEdit(p.id)} saveLabel="Save" />
              </td></tr>
            ) : (
              <tr key={p.id}>
                <td><div className="row-with-thumb"><Thumb icon={p.icon} size={30} /> {p.name}</div></td>
                <td>{p.category || "Others"}</td>
                <td className="mono">
                  {unitOptions(p).map((o, i) => (
                    <div key={i} className={i > 0 ? "second-unit-badge" : undefined}>{i > 0 && "+ "}{formatINR(o.price)}/{o.unit}</div>
                  ))}
                </td>
                <td className="mono">
                  {unitOptions(p).map((o, i) => (
                    <div key={i} className={i > 0 ? "second-unit-badge" : undefined}>
                      {i > 0 && "+ "}{o.stock} {o.unit}
                      <span className="restock-btns">
                        <button onClick={() => quickRestock(p.id, 10, i)} title="Restock +10"><Plus size={12} /></button>
                        <button onClick={() => quickRestock(p.id, -10, i)} title="Remove 10"><Minus size={12} /></button>
                      </span>
                    </div>
                  ))}
                </td>
                <td className="mono">
                  {unitOptions(p).map((o, i) => (
                    <div key={i} className={i > 0 ? "second-unit-badge" : undefined}>{i > 0 && "+ "}{o.reorderLevel} {o.unit}</div>
                  ))}
                </td>
                <td className="row-actions">
                  <button onClick={() => startEdit(p)}><Pencil size={14} /></button>
                  <button onClick={() => removeProduct(p.id)}><Trash2 size={14} /></button>
                </td>
              </tr>
            )
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProductForm({ form, setForm, onCancel, onSave, saveLabel }) {
  function updateVariant(idx, field, value) {
    const variants = form.variants.map((v, i) => i === idx ? { ...v, [field]: value } : v);
    setForm({ ...form, variants });
  }
  function addVariant() {
    setForm({ ...form, variants: [...form.variants, { unit: "", price: "", stock: "", reorderLevel: "" }] });
  }
  function removeVariant(idx) {
    setForm({ ...form, variants: form.variants.filter((_, i) => i !== idx) });
  }

  return (
    <div className="product-form-wrap">
      <datalist id="unit-suggestions">
        {UNIT_SUGGESTIONS.map((u) => <option key={u} value={u} />)}
      </datalist>
      <div className="inline-form">
        <input placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
          {ICON_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <div className="inline-preview"><Thumb icon={form.icon} size={30} /></div>
      </div>

      <div className="variant-list">
        {form.variants.map((v, i) => (
          <div className="inline-form variant-row" key={i}>
            <span className="variant-label">{i === 0 ? "Size/unit" : "+ another size"}</span>
            <input list="unit-suggestions" placeholder="Unit (e.g. 1L, 500ml, kg, pc)" value={v.unit} onChange={(e) => updateVariant(i, "unit", e.target.value)} />
            <input type="number" placeholder="Price" value={v.price} onChange={(e) => updateVariant(i, "price", e.target.value)} />
            <input type="number" placeholder="Stock" value={v.stock} onChange={(e) => updateVariant(i, "stock", e.target.value)} />
            <input type="number" placeholder="Reorder at" value={v.reorderLevel} onChange={(e) => updateVariant(i, "reorderLevel", e.target.value)} />
            {form.variants.length > 1 && (
              <button className="btn-ghost" onClick={() => removeVariant(i)} title="Remove this size"><X size={14} /></button>
            )}
          </div>
        ))}
      </div>
      <button className="btn-ghost add-variant-btn" onClick={addVariant}><Plus size={14} /> Add another size/unit</button>

      <div className="inline-form">
        <button className="btn-ghost" onClick={onCancel}><X size={14} /></button>
        <button className="btn-primary" onClick={onSave}><Check size={14} /> {saveLabel}</button>
      </div>
    </div>
  );
}

function StaffPanel({ data, onAddStaff, onUpdateStaff, onRemoveStaff }) {
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const blankForm = { uid: "", email: "", name: "", role: "Store Manager", phone: "", shiftStart: "09:00", shiftEnd: "17:00" };
  const [form, setForm] = useState(blankForm);
  const [err, setErr] = useState("");

  function startEdit(s) {
    setEditing(s.id);
    setForm({ uid: s.id, email: s.email || "", name: s.name, role: s.role, phone: s.phone, shiftStart: s.shiftStart, shiftEnd: s.shiftEnd });
    setErr("");
  }
  function startAdd() { setAdding(true); setForm(blankForm); setErr(""); }

  async function saveEdit(id) {
    const error = await onUpdateStaff(id, form);
    if (error) setErr(error.message); else setEditing(null);
  }
  async function saveNew() {
    if (!form.uid.trim() || !form.name.trim()) { setErr("User UID and name are required."); return; }
    const error = await onAddStaff(form);
    if (error) setErr(error.message); else setAdding(false);
  }
  async function remove(id) { await onRemoveStaff(id); }

  return (
    <div className="card">
      <div className="card-head-row"><h2><Users size={15} style={{ verticalAlign: "-2px" }} /> Staff &amp; timings</h2><button className="btn-primary" onClick={startAdd}><Plus size={15} /> Add staff</button></div>
      <p className="hint-text">
        To add someone new: create their login in the <strong>Supabase dashboard</strong> (Authentication → Add user),
        copy their <strong>User UID</strong>, then fill in the form below with that UID plus their details.
      </p>
      {adding && <StaffForm form={form} setForm={setForm} onCancel={() => setAdding(false)} onSave={saveNew} saveLabel="Add" showUidEmail err={err} />}
      <table className="tbl">
        <thead><tr><th>Name</th><th>Role</th><th>Phone</th><th><Clock size={12} /> Shift</th><th></th></tr></thead>
        <tbody>
          {data.staff.map((s) => (
            editing === s.id ? (
              <tr key={s.id}><td colSpan={5}>
                <StaffForm form={form} setForm={setForm} onCancel={() => setEditing(null)} onSave={() => saveEdit(s.id)} saveLabel="Save" err={err} />
              </td></tr>
            ) : (
              <tr key={s.id}>
                <td>{s.name}{s.isAdmin && <span className="admin-tag">admin</span>}</td>
                <td>{s.role}</td><td className="mono">{s.phone}</td>
                <td className="mono">{s.shiftStart}–{s.shiftEnd}</td>
                <td className="row-actions">
                  <button onClick={() => startEdit(s)}><Pencil size={14} /></button>
                  <button onClick={() => remove(s.id)}><Trash2 size={14} /></button>
                </td>
              </tr>
            )
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StaffForm({ form, setForm, onCancel, onSave, saveLabel, showUidEmail, err }) {
  return (
    <div>
      {err && <div className="err-text" style={{ marginBottom: 6 }}>{err}</div>}
      <div className="inline-form">
        {showUidEmail && <input placeholder="User UID (from Supabase)" value={form.uid} onChange={(e) => setForm({ ...form, uid: e.target.value })} />}
        {showUidEmail && <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}
        <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
        <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <input type="time" value={form.shiftStart} onChange={(e) => setForm({ ...form, shiftStart: e.target.value })} />
        <input type="time" value={form.shiftEnd} onChange={(e) => setForm({ ...form, shiftEnd: e.target.value })} />
        <button className="btn-ghost" onClick={onCancel}><X size={14} /></button>
        <button className="btn-primary" onClick={onSave}><Check size={14} /> {saveLabel}</button>
      </div>
    </div>
  );
}

function SalesLogPanel({ data, persist }) {
  const [groupBy, setGroupBy] = useState("day");
  const [editingId, setEditingId] = useState(null);

  const sorted = [...data.sales].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 500);
  const groups = useMemo(() => groupSales(sorted, groupBy), [sorted, groupBy]);

  function variantIndexFor(product, unit) {
    const opts = unitOptions(product);
    const idx = opts.findIndex((o) => o.unit === unit);
    return idx >= 0 ? idx : 0;
  }

  // Applies (or reverses) a sale's effect on stock. `sign` is +1 to restore
  // stock (undoing a sale) or -1 to deduct it (applying a sale).
  function adjustStock(products, productId, unit, qty, sign) {
    const product = products.find((p) => p.id === productId);
    if (!product) return products; // product was deleted since — nothing to adjust
    const idx = variantIndexFor(product, unit);
    return products.map((p) => {
      if (p.id !== productId) return p;
      const variants = unitOptions(p).map((v, i) => i === idx
        ? { unit: v.unit, price: v.price, stock: Math.max(0, +(v.stock + sign * qty).toFixed(2)), reorderLevel: v.reorderLevel }
        : { unit: v.unit, price: v.price, stock: v.stock, reorderLevel: v.reorderLevel });
      return { ...p, variants };
    });
  }

  async function saveEditedSale(saleId, form) {
    const original = data.sales.find((s) => s.id === saleId);
    const newProduct = data.products.find((p) => p.id === form.productId);
    if (!newProduct) return;

    // Restore whatever the original sale had deducted, then deduct the corrected amount.
    let nextProducts = adjustStock(data.products, original.productId, original.unit, original.qty, +1);
    nextProducts = adjustStock(nextProducts, form.productId, form.unit, Number(form.qty), -1);

    const staffMatch = data.staff.find((s) => s.id === form.loggedById);
    const updatedSale = {
      ...original,
      productId: newProduct.id,
      productName: newProduct.name,
      unit: form.unit,
      qty: Number(form.qty),
      pricePerUnit: Number(form.pricePerUnit),
      total: Number(form.qty) * Number(form.pricePerUnit),
      paymentMethod: form.paymentMethod,
      timestamp: new Date(form.timestampLocal).toISOString(),
      loggedById: staffMatch ? staffMatch.id : original.loggedById,
      loggedByName: staffMatch ? staffMatch.name : form.loggedByName,
    };
    const nextSales = data.sales.map((s) => (s.id === saleId ? updatedSale : s));
    await persist({ ...data, products: nextProducts, sales: nextSales });
    setEditingId(null);
  }

  async function deleteSale(saleId) {
    const original = data.sales.find((s) => s.id === saleId);
    if (!window.confirm(`Delete this sale (${original.productName}, ${formatINR(original.total)})? This restores the stock it used.`)) return;
    const nextProducts = adjustStock(data.products, original.productId, original.unit, original.qty, +1);
    const nextSales = data.sales.filter((s) => s.id !== saleId);
    await persist({ ...data, products: nextProducts, sales: nextSales });
  }

  return (
    <div className="card">
      <div className="card-head-row">
        <h2>Full sales log</h2>
        <div className="chip-row">
          {["day", "week", "month"].map((g) => (
            <button key={g} className={groupBy === g ? "chip active" : "chip"} onClick={() => setGroupBy(g)}>
              {g.charAt(0).toUpperCase() + g.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <p className="hint-text">Editing a sale automatically corrects the stock it affected — no need to fix inventory separately.</p>

      {groups.length === 0 && <div className="empty-note">No sales recorded yet.</div>}

      {groups.map((g) => (
        <div key={g.key} className="sales-group">
          <div className="sales-group-header">
            <span>{g.label}</span>
            <span className="mono">{g.sales.length} sale{g.sales.length !== 1 ? "s" : ""} · {formatINR(g.revenue)}</span>
          </div>
          <table className="tbl">
            <thead><tr><th>Date</th><th>Time</th><th>Product</th><th>Qty</th><th>Total</th><th>Payment</th><th>Logged by</th><th></th></tr></thead>
            <tbody>
              {g.sales.map((s) => (
                editingId === s.id ? (
                  <tr key={s.id}><td colSpan={8}>
                    <SaleEditForm sale={s} data={data} onCancel={() => setEditingId(null)} onSave={(form) => saveEditedSale(s.id, form)} />
                  </td></tr>
                ) : (
                  <tr key={s.id}>
                    <td>{new Date(s.timestamp).toLocaleDateString("en-IN")}</td>
                    <td>{new Date(s.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</td>
                    <td>{s.productName}</td>
                    <td className="mono">{s.qty}{s.unit}</td>
                    <td className="mono">{formatINR(s.total)}</td>
                    <td>{s.paymentMethod || "—"}</td>
                    <td>{s.loggedByName}</td>
                    <td className="row-actions">
                      <button onClick={() => setEditingId(s.id)}><Pencil size={14} /></button>
                      <button onClick={() => deleteSale(s.id)}><Trash2 size={14} /></button>
                    </td>
                  </tr>
                )
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

function SaleEditForm({ sale, data, onCancel, onSave }) {
  const initialProduct = data.products.find((p) => p.id === sale.productId);
  const [form, setForm] = useState({
    productId: sale.productId,
    unit: sale.unit,
    qty: sale.qty,
    pricePerUnit: sale.pricePerUnit,
    paymentMethod: sale.paymentMethod || "Cash",
    loggedById: sale.loggedById || "",
    loggedByName: sale.loggedByName,
    timestampLocal: toLocalInputValue(sale.timestamp),
  });

  const product = data.products.find((p) => p.id === form.productId) || initialProduct;
  const opts = product ? unitOptions(product) : [];

  function selectProduct(id) {
    const p = data.products.find((x) => x.id === id);
    const first = p ? unitOptions(p)[0] : null;
    setForm({ ...form, productId: id, unit: first ? first.unit : "", pricePerUnit: first ? first.price : 0 });
  }

  return (
    <div className="inline-form">
      <select value={form.productId} onChange={(e) => selectProduct(e.target.value)}>
        {!product && <option value={sale.productId}>{sale.productName} (deleted)</option>}
        {data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      {opts.length > 0 && (
        <select value={form.unit} onChange={(e) => {
          const o = opts.find((x) => x.unit === e.target.value);
          setForm({ ...form, unit: e.target.value, pricePerUnit: o ? o.price : form.pricePerUnit });
        }}>
          {opts.map((o) => <option key={o.key} value={o.unit}>{o.unit}</option>)}
        </select>
      )}
      <input type="number" placeholder="Qty" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />
      <input type="number" placeholder="Price/unit" value={form.pricePerUnit} onChange={(e) => setForm({ ...form, pricePerUnit: e.target.value })} />
      <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
        {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>
      <select value={form.loggedById} onChange={(e) => {
        const s = data.staff.find((x) => x.id === e.target.value);
        setForm({ ...form, loggedById: e.target.value, loggedByName: s ? s.name : form.loggedByName });
      }}>
        {!data.staff.find((s) => s.id === form.loggedById) && <option value={form.loggedById}>{form.loggedByName}</option>}
        {data.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <input type="datetime-local" value={form.timestampLocal} onChange={(e) => setForm({ ...form, timestampLocal: e.target.value })} />
      <button className="btn-ghost" onClick={onCancel}><X size={14} /></button>
      <button className="btn-primary" onClick={() => onSave(form)}><Check size={14} /> Save</button>
    </div>
  );
}

/* ---------------- styles ---------------- */

const css = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@500;600&display=swap');

:root {
  --bg: #F1F5F0;
  --surface: #FFFFFF;
  --ink: #16231F;
  --ink-soft: #5B6B62;
  --primary: #1F6F5C;
  --primary-dark: #14493D;
  --accent: #E8A93B;
  --warn: #C1432B;
  --line: #DCE5D8;
  --line-strong: #B9C7B4;
}

.shell { font-family: 'Inter', sans-serif; background: var(--bg); color: var(--ink); min-height: 100vh; }
.loading-wrap { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; padding:60px 20px; color: var(--primary); }
.pulse { animation: pulse 1.4s ease-in-out infinite; }
@keyframes pulse { 0%,100%{opacity:.4} 50%{opacity:1} }

.gate { display:flex; justify-content:center; padding: 32px 16px; }
.gate-card { background: var(--surface); border:1px solid var(--line); border-radius:16px; padding:32px 28px; max-width:380px; width:100%; text-align:center; box-shadow: 0 1px 2px rgba(20,73,61,0.06); }
.gate-mark { width:52px; height:52px; margin:0 auto 14px; border-radius:14px; background: var(--primary); color:#fff; display:flex; align-items:center; justify-content:center; }
.gate-card h1 { font-family:'Space Grotesk', sans-serif; font-size:24px; margin:0 0 4px; letter-spacing:-0.01em; }
.gate-tag { color:var(--ink-soft); font-size:13.5px; margin:0 0 24px; }
.gate-form { text-align:left; display:flex; flex-direction:column; gap:8px; margin-top:6px; }
.gate-form label { font-size:12px; font-weight:600; color:var(--ink-soft); text-transform:uppercase; letter-spacing:.04em; }
.gate-form input, .gate-form select { padding:10px 12px; border-radius:9px; border:1px solid var(--line-strong); font-size:15px; font-family:inherit; background:#fff; }
.err-text { color: var(--warn); font-size:12.5px; }
.hint-text { color: var(--ink-soft); font-size:12.5px; margin: 4px 0 12px; }

.stamp { border:2px solid currentColor; border-radius:6px; padding:3px 9px; font-family:'Space Grotesk', sans-serif; font-size:11px; font-weight:700; letter-spacing:.08em; transform: rotate(-2deg); }
.stamp-primary { color: var(--primary); }
.stamp-accent { color: #9C6A14; }
.admin-tag { display:inline-block; margin-left:6px; font-size:9.5px; font-weight:700; color:var(--primary); border:1px solid var(--primary); border-radius:8px; padding:1px 6px; text-transform:uppercase; letter-spacing:.04em; }

.topbar { display:flex; align-items:center; justify-content:space-between; padding:16px 20px; border-bottom:1px solid var(--line); flex-wrap:wrap; gap:10px; }
.brand { display:flex; align-items:center; gap:10px; color: var(--primary); }
.brand-name { font-family:'Space Grotesk', sans-serif; font-weight:700; font-size:16px; color:var(--ink); }
.brand-sub { font-size:11.5px; color:var(--ink-soft); }
.topbar-right { display:flex; align-items:center; gap:10px; }
.save-warn { display:flex; align-items:center; gap:4px; font-size:11px; color:var(--warn); }

.btn-ghost, .btn-primary { display:inline-flex; align-items:center; gap:6px; font-family:inherit; font-size:13px; font-weight:600; border-radius:8px; padding:8px 13px; cursor:pointer; border:1px solid transparent; }
.btn-ghost { background:transparent; border-color:var(--line-strong); color:var(--ink); }
.btn-ghost:hover { background:var(--bg); }
.btn-primary { background:var(--primary); color:#fff; }
.btn-primary:hover { background:var(--primary-dark); }
.btn-primary:disabled { opacity:.45; cursor:not-allowed; }
.btn-primary.wide { width:100%; justify-content:center; padding:11px; margin-top:6px; }
.btn-secondary { display:inline-flex; align-items:center; gap:6px; font-family:inherit; font-size:13px; font-weight:600; border-radius:8px; padding:8px 13px; cursor:pointer; background:#fff; border:1.5px solid var(--primary); color:var(--primary); }
.btn-secondary:hover { background:#EAF3EF; }
.btn-secondary:disabled { opacity:.45; cursor:not-allowed; }
.btn-secondary.wide { flex:1; justify-content:center; padding:11px; margin-top:6px; }
.sale-actions-row { display:flex; gap:8px; }

.whatsapp-block { margin-top:14px; padding-top:14px; border-top:1px dashed var(--line-strong); }
.whatsapp-label { display:flex; align-items:center; gap:5px; font-size:12px; font-weight:600; color:var(--ink-soft); margin-bottom:8px; }
.whatsapp-fields { display:flex; gap:8px; margin-bottom:8px; }
.whatsapp-fields input { flex:1; padding:9px 10px; border-radius:8px; border:1px solid var(--line-strong); font-size:13px; font-family:inherit; min-width:0; }
.whatsapp-consent { display:flex; align-items:flex-start; gap:7px; font-size:12px; color:var(--ink-soft); margin-bottom:10px; cursor:pointer; }
.btn-whatsapp { display:inline-flex; align-items:center; justify-content:center; gap:6px; font-family:inherit; font-size:13px; font-weight:600; border-radius:8px; padding:11px; cursor:pointer; background:#25D366; color:#fff; border:none; width:100%; }
.btn-whatsapp:hover { background:#1FB958; }
.btn-whatsapp:disabled { opacity:.45; cursor:not-allowed; }

.receipt-print { display:none; }
@media print {
  body * { visibility: hidden; }
  .receipt-print, .receipt-print * { visibility: visible; }
  .receipt-print { display:block; position:absolute; top:0; left:0; width:280px; margin:0 auto; padding:16px; font-family:'IBM Plex Mono', monospace; font-size:12px; color:#000; }
  .receipt-shop-name { font-weight:700; font-size:14px; text-align:center; margin-bottom:6px; }
  .receipt-line { margin-bottom:2px; }
  .receipt-divider { border-top:1px dashed #000; margin:8px 0; }
  .receipt-item-row { display:flex; justify-content:space-between; gap:10px; }
  .receipt-total-row { font-weight:700; font-size:13px; }
  .receipt-thankyou { text-align:center; margin-top:8px; }
}

.content { padding: 18px 20px 40px; max-width: 1100px; margin: 0 auto; }
.tabs { display:flex; gap:6px; margin-bottom:16px; flex-wrap:wrap; }
.tab { font-family:inherit; font-size:13px; font-weight:600; padding:8px 14px; border-radius:20px; border:1px solid var(--line); background:#fff; color:var(--ink-soft); cursor:pointer; }
.tab.active { background: var(--primary); border-color:var(--primary); color:#fff; }

.chip-row { display:flex; gap:6px; flex-wrap:wrap; }
.chip { font-family:inherit; font-size:11.5px; font-weight:600; padding:5px 10px; border-radius:14px; border:1px solid var(--line-strong); background:#fff; color:var(--ink-soft); cursor:pointer; }
.chip.active { background:var(--accent); border-color:var(--accent); color:#3D2A05; }

.grid-2 { display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px; }
@media (max-width: 760px) { .grid-2 { grid-template-columns: 1fr; } }

.card { background:var(--surface); border:1px solid var(--line); border-radius:14px; padding:18px 18px 20px; margin-bottom:16px; }
.card h2 { font-family:'Space Grotesk', sans-serif; font-size:15px; margin:0 0 14px; }
.card-head-row { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; flex-wrap:wrap; gap:8px; }
.card-head-row h2 { margin:0; }

.form-row { margin-bottom:14px; }
.form-row label { display:block; font-size:12px; font-weight:600; color:var(--ink-soft); margin-bottom:6px; }

.qty-stepper { display:flex; align-items:center; gap:8px; }
.qty-stepper button { width:34px; height:34px; border-radius:8px; border:1px solid var(--line-strong); background:#fff; cursor:pointer; display:flex; align-items:center; justify-content:center; }
.qty-stepper input { width:70px; text-align:center; padding:8px; border-radius:8px; border:1px solid var(--line-strong); font-family:'IBM Plex Mono', monospace; }

.sale-total { display:flex; justify-content:space-between; align-items:baseline; padding:12px 0; border-top:1px dashed var(--line-strong); margin-top:4px; font-size:14px; color:var(--ink-soft); }
.sale-total .mono { font-size:20px; color:var(--ink); font-weight:600; }
.success-toast { margin-top:10px; text-align:center; background:#E4F2EA; color:var(--primary-dark); padding:8px; border-radius:8px; font-size:13px; font-weight:600; }

.mono { font-family:'IBM Plex Mono', monospace; }
.big { font-size:22px; }

.stat-line { display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid var(--line); font-size:13.5px; }
.mini-list { margin-top:10px; display:flex; flex-direction:column; gap:6px; }
.mini-row { display:grid; grid-template-columns: 1.4fr .6fr .8fr; gap:6px; font-size:12.5px; padding:6px 0; border-bottom:1px solid var(--line); }
.empty-note { color:var(--ink-soft); font-size:13px; padding:10px 0; text-align:center; }

.cat-block { margin-bottom:16px; }
.cat-block:last-child { margin-bottom:0; }
.cat-heading { font-family:'Space Grotesk', sans-serif; font-size:12px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:var(--primary); margin-bottom:8px; }
.stock-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(150px,1fr)); gap:12px; }
.stock-tile { display:flex; align-items:flex-start; gap:10px; padding:10px; border:1px solid var(--line); border-radius:10px; }
.stock-tile-info { flex:1; min-width:0; }
.stock-name { font-size:12.5px; font-weight:600; }
.stock-qty { font-size:12px; color:var(--ink-soft); }
.low-flag { display:flex; align-items:center; gap:3px; font-size:10.5px; color:var(--warn); font-weight:600; margin-top:4px; }

.gauge-track { height:5px; background:var(--line); border-radius:3px; overflow:hidden; margin-top:5px; }
.gauge-fill { height:100%; border-radius:3px; }

.thumb { border-radius:10px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }

.stat-cards { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:16px; }
@media (max-width: 760px) { .stat-cards { grid-template-columns:1fr 1fr; } }
.stat-card { background:#fff; border:1px solid var(--line); border-radius:12px; padding:14px; color:var(--primary); }
.stat-card.warn-card { color:var(--warn); }
.stat-card-label { font-size:11.5px; color:var(--ink-soft); margin-top:8px; }
.stat-card-value { font-size:19px; font-weight:600; color:var(--ink); margin-top:2px; }

.tbl { width:100%; border-collapse:collapse; font-size:13px; }
.tbl th { text-align:left; font-size:11px; text-transform:uppercase; letter-spacing:.04em; color:var(--ink-soft); padding:8px 6px; border-bottom:1px solid var(--line-strong); }
.tbl td { padding:9px 6px; border-bottom:1px solid var(--line); }
.row-with-thumb { display:flex; align-items:center; gap:8px; }
.row-actions { display:flex; gap:6px; }
.row-actions button { border:1px solid var(--line-strong); background:#fff; border-radius:6px; width:26px; height:26px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; }
.restock-btns { display:inline-flex; gap:4px; margin-left:8px; }
.restock-btns button { border:1px solid var(--line-strong); background:#fff; border-radius:5px; width:19px; height:19px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; }

.inline-form { display:flex; flex-wrap:wrap; gap:6px; align-items:center; padding:8px 0; }
.inline-form input, .inline-form select { padding:8px 9px; border-radius:7px; border:1px solid var(--line-strong); font-size:13px; font-family:inherit; min-width:90px; flex:1 1 100px; }
.inline-preview { display:flex; align-items:center; }
.product-form-wrap { display:flex; flex-direction:column; }
.variant-list { display:flex; flex-direction:column; gap:4px; margin: 4px 0 6px; }
.variant-row { background: var(--bg); border-radius:8px; padding:8px; margin:0; }
.variant-label { font-size:11px; font-weight:600; color:var(--ink-soft); min-width:88px; flex:0 0 auto; }
.add-variant-btn { align-self:flex-start; margin-bottom:8px; }
.second-unit-badge { font-size:10.5px; color:var(--ink-soft); margin-top:3px; display:flex; align-items:center; gap:4px; }
.second-unit-stock { margin-top:7px; padding-top:7px; border-top:1px dashed var(--line-strong); }
.picker-price-alt { color:var(--ink-soft); }

.picker-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(96px,1fr)); gap:8px; margin-top:10px; }
.picker-tile { display:flex; flex-direction:column; align-items:center; gap:5px; padding:10px 8px; border-radius:11px; border:1.5px solid var(--line); background:#fff; cursor:pointer; text-align:center; }
.picker-tile:hover { border-color: var(--line-strong); }
.picker-tile.selected { border-color: var(--primary); background:#EAF3EF; }
.picker-tile:disabled { opacity:.45; cursor:not-allowed; }
.picker-name { font-size:11.5px; font-weight:600; line-height:1.2; }
.picker-price { font-size:10.5px; color:var(--ink-soft); }
.picker-oos { font-size:9.5px; color:var(--warn); font-weight:600; }

.sales-group { margin-bottom: 20px; }
.sales-group:last-child { margin-bottom: 0; }
.sales-group-header { display:flex; justify-content:space-between; align-items:baseline; padding: 6px 2px; margin-bottom:4px; background: var(--bg); border-radius:8px; padding:8px 10px; font-size:12.5px; font-weight:700; color:var(--primary); font-family:'Space Grotesk', sans-serif; }

/* Tablet & phone comfort: bigger tap targets, no accidental zoom on inputs */
@media (max-width: 600px) {
  .content { padding: 14px 12px 32px; }
  .tab, .chip { padding: 9px 14px; }
  .picker-tile { min-height: 92px; }
  input, select, button { font-size: 16px !important; }
  .tbl { font-size: 12px; }
}
`;
