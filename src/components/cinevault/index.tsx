import { useEffect, useState, useMemo, useRef } from "react";
import { Link } from "@tanstack/react-router";
import {
  Search, Send, Menu, X, ChevronDown, ChevronLeft, ChevronRight,
  Download, Info, Home, Flame, Film, MoreHorizontal, Play, Star,
} from "lucide-react";
import { publicClient, qualityColor, FALLBACK_MOVIES, FEATURED_FALLBACK, cleanTitle, type Movie, type EpisodeLink } from "@/lib/supabase";
import { fetchMovies, fetchFeaturedOrLatest, fetchTrendingOrTopRated, getAvailableFilters } from "@/lib/api/server.movies";

/* ---------------- Toast ---------------- */
type ToastMsg = { id: number; text: string };
const toastListeners: Array<(t: ToastMsg) => void> = [];
export function showToast(text: string) {
  const t = { id: Date.now() + Math.random(), text };
  toastListeners.forEach((l) => l(t));
}
export function ToastHost() {
  const [items, setItems] = useState<ToastMsg[]>([]);
  useEffect(() => {
    const fn = (t: ToastMsg) => {
      setItems((p) => [...p, t]);
      setTimeout(() => setItems((p) => p.filter((x) => x.id !== t.id)), 3000);
    };
    toastListeners.push(fn);
    return () => { toastListeners.splice(toastListeners.indexOf(fn), 1); };
  }, []);
  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-[100] flex flex-col gap-2">
      {items.map((t) => (
        <div key={t.id} className="px-4 py-3 rounded shadow-lg text-sm min-w-[240px] animate-fade-up" style={{ background: 'var(--card)', borderLeft: '4px solid var(--accent)', color: 'var(--foreground)' }}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Quality badge ---------------- */
export function QualityBadge({ quality, className = "" }: { quality?: string | null; className?: string }) {
  if (!quality) return null;
  return (
    <span
      className={`px-2 py-0.5 text-[10px] font-bold rounded text-white uppercase tracking-wide ${className}`}
      style={{ background: qualityColor(quality) }}
    >
      {quality}
    </span>
  );
}

/* ---------------- Movie Card ---------------- */
export function MovieCard({ movie, className = "", aspect = "2/3" }: { movie: Partial<Movie>; className?: string; aspect?: "2/3" | "16/9" }) {
  const thumb = movie.thumbnail && movie.thumbnail.trim() !== "" && movie.thumbnail !== "N/A" && movie.thumbnail !== "null"
    ? movie.thumbnail
    : null;

  const aspectStyle = aspect === "16/9" ? { aspectRatio: "16 / 9" } : { aspectRatio: "2 / 3" };

  return (
    <Link
      to="/movie/$id"
      params={{ id: String(movie.id) }}
      className={`group block w-full max-w-[200px] rounded-lg overflow-hidden transition-all duration-200 hover:scale-[1.04] ${className}`}
      style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
    >
      <div className="relative w-full overflow-hidden flex items-center justify-center" style={{ ...aspectStyle, background: 'var(--card)' }}>
        {thumb ? (
          <img 
            src={thumb} 
            alt={movie.title ?? "Poster"} 
            loading="lazy" 
            className="w-full h-full object-cover" 
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = titlePosterDataUrl(movie.title ?? "");
            }}
          />
        ) : (
          <img 
            src={titlePosterDataUrl(movie.title ?? "")} 
            alt={movie.title ?? "Poster"} 
            loading="lazy" 
            className="w-full h-full object-cover" 
          />
        )}
        <div className="absolute top-2 left-2"><QualityBadge quality={movie.quality} /></div>
        {movie.imdb_rating != null && (
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/70 px-1.5 py-0.5 rounded text-[10px] font-bold text-yellow-400">
            <Star size={10} fill="currentColor" /> {Number(movie.imdb_rating).toFixed(1)}
          </div>
        )}
      </div>
      <div className="p-2">
        <h3 className="text-sm font-bold line-clamp-2 leading-tight min-h-[2.5em]" style={{ color: 'var(--foreground)' }}>{cleanTitle(movie.title)}</h3>
        <p className="text-[11px] mt-1 truncate" style={{ color: 'var(--muted-foreground)' }}>
          {[movie.year, movie.language, movie.format].filter(Boolean).join(" · ")}
        </p>
      </div>
    </Link>
  );
}

export function MovieCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full max-w-[200px] rounded-lg overflow-hidden bg-[#0D1321] border border-[rgba(255,45,85,0.2)] ${className}`}>
      <div className="aspect-[2/3] w-full bg-[#111827] animate-pulse" />
      <div className="p-2 space-y-2">
        <div className="h-3 bg-[#111827] rounded animate-pulse" />
        <div className="h-2 bg-[#111827] rounded w-2/3 animate-pulse" />
      </div>
    </div>
  );
}

/* ---------------- Navbar ---------------- */
export type CatalogSearchParams = {
  view: string | undefined;
  page: number;
  category: string | undefined;
  platform: string | undefined;
  type: string | undefined;
  search: string | undefined;
  sort: string | undefined;
  genres: string | undefined;
  years: string | undefined;
};

const NAV_PLATFORMS = ["Ullu", "Kooku", "Voovi", "Primeplay", "Neonx", "Hunters", "Rabbit Movies", "PrimeShots", "JAV"];
const FALLBACK_GENRES = ["Action", "Romance", "Horror", "Comedy", "Drama", "Thriller", "Crime", "Sci-Fi", "Animation", "Documentary"];
export const DEFAULT_CATALOG_SEARCH: CatalogSearchParams = {
  view: "catalog",
  page: 1,
  category: undefined,
  platform: undefined,
  type: undefined,
  search: undefined,
  sort: undefined,
  genres: undefined,
  years: undefined,
};

export function Navbar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const [drawer, setDrawer] = useState(false);
  const [navGenres, setNavGenres] = useState<string[]>(FALLBACK_GENRES);
  const [navYears, setNavYears] = useState<number[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await getAvailableFilters({ data: {} });
        if (res?.genres && res.genres.length) setNavGenres(res.genres);
        if (res?.years && res.years.length) setNavYears(res.years);
      } catch (err) {
        // ignore, keep fallbacks
      }
    })();
  }, []);
  return (
    <>
      <header
        className="sticky top-0 z-40 h-14 flex items-center px-4 md:px-6 border-b"
        style={{ background: "rgba(8,12,20,0.97)", backdropFilter: "blur(12px)", borderColor: "rgba(255,45,85,0.15)" }}
      >
        <button className="md:hidden mr-3 text-[var(--foreground)]" onClick={() => setDrawer(true)} aria-label="menu"><Menu size={22} /></button>
        <Link to="/" search={DEFAULT_CATALOG_SEARCH} className="flex items-center gap-2 font-extrabold text-lg">
          <Play size={18} className="text-[#FF2D55]" fill="currentColor" />
          <span className="text-white">DesiHot</span><span className="text-[#FF2D55]">Vault</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1 ml-8 text-sm">
          <NavDrop label="Platforms" items={NAV_PLATFORMS} />
          <NavLink to="/" search={{ ...DEFAULT_CATALOG_SEARCH, type: "series" }}>Web-Series</NavLink>
          <NavDrop label="Genre" items={navGenres} />
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <button onClick={onOpenSearch} className="text-[var(--foreground)] hover:text-[var(--accent)]" aria-label="search"><Search size={20} /></button>
          <a href="https://t.me/desihotvault" target="_blank" rel="noreferrer" className="text-[var(--foreground)] hover:text-[var(--accent)]" aria-label="telegram"><Send size={20} /></a>
        </div>
      </header>
      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden" onClick={() => setDrawer(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-[#0D1321] border-r border-[rgba(255,45,85,0.2)] p-5 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <span className="font-bold"><span className="text-white">DesiHot</span><span className="text-[#FF2D55]">Vault</span></span>
              <button onClick={() => setDrawer(false)}><X size={20} /></button>
            </div>
            <DrawerGroup title="Platforms" items={NAV_PLATFORMS} category="platforms" />
            <DrawerGroup title="Genre" items={navGenres} category="genre" />
            {navYears.length > 0 && (
              <DrawerGroup title="Release Year" items={navYears.map(String)} category="year" />
            )}
            <div className="mt-4 space-y-2 text-sm">
              <Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, type: "series" }} className="block text-[var(--foreground)] hover:text-[var(--accent)]">Web-Series</Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
function NavLink({ children, to = "/", search }: { children: React.ReactNode; to?: string; search?: any }) {
  return (
    <Link to={to} search={search} className="px-3 py-2 text-[var(--foreground)] hover:text-[var(--accent)] cursor-pointer" activeProps={{ className: "text-[var(--accent)]" }}>
      {children}
    </Link>
  );
}

// Special styled nav link for the Adult++ category with red/rose hover tint
function NavAdultLink({ children, to = "/", search }: { children: React.ReactNode; to?: string; search?: any }) {
  return (
    <Link
      to={to}
      search={search}
      className="group relative px-3 py-2 text-rose-400 hover:text-rose-300 cursor-pointer transition-colors duration-200 flex items-center"
      title="18+ Age-Restricted Content"
    >
      {children}
      {/* Subtle red glow line underneath on hover */}
      <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-rose-500 opacity-0 group-hover:opacity-60 transition-opacity duration-200 rounded-full" />
    </Link>
  );
}
function NavDrop({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="relative group">
      <button className="px-3 py-2 flex items-center gap-1 text-[#F1F5F9] hover:text-[#FF2D55]">{label} <ChevronDown size={14} /></button>
      <div className="absolute left-0 top-full pt-2 hidden group-hover:block min-w-[180px]">
        <div className="bg-[#111827] border border-[rgba(255,45,85,0.2)] rounded-lg shadow-xl py-2">
          {items.map((it) => {
            if (label === "Genre") {
              return (
                <Link
                  key={it}
                  to="/"
                  search={{ ...DEFAULT_CATALOG_SEARCH, genres: it }}
                  className="block px-4 py-1.5 text-sm text-[#F1F5F9] hover:bg-[rgba(255,45,85,0.15)] hover:text-[#FF2D55]"
                >
                  {it}
                </Link>
              );
            }
            return (
              <Link
                key={it}
                to="/"
                search={{ ...DEFAULT_CATALOG_SEARCH, platform: it.toLowerCase() }}
                className="block px-4 py-1.5 text-sm text-[#F1F5F9] hover:bg-[rgba(255,45,85,0.15)] hover:text-[#FF2D55]"
              >
                {it}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
function DrawerGroup({ title, items, category = "" }: { title: string; items: string[]; category?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-3">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between text-sm font-semibold text-[#FF2D55]">
        {title} <ChevronDown size={14} className={open ? "rotate-180 transition" : "transition"} />
      </button>
      {open && (
        <div className="mt-2 pl-3 space-y-1.5">
          {items.map((i) => {
            if (category === "genre") {
              return (
                <Link
                  key={i}
                  to="/"
                  search={{ ...DEFAULT_CATALOG_SEARCH, genres: i }}
                  className="block text-xs text-[#F1F5F9] hover:text-[#FF2D55]"
                >
                  {i}
                </Link>
              );
            }
            if (category === "year") {
              return (
                <Link
                  key={i}
                  to="/"
                  search={{ ...DEFAULT_CATALOG_SEARCH, years: i }}
                  className="block text-xs text-[#F1F5F9] hover:text-[#FF2D55]"
                >
                  {i}
                </Link>
              );
            }
            return (
              <Link
                key={i}
                to="/"
                search={{ ...DEFAULT_CATALOG_SEARCH, platform: i.toLowerCase() }}
                className="block text-xs text-[#F1F5F9] hover:text-[#FF2D55]"
              >
                {i}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- Mobile Bottom Nav ---------------- */
export function MobileBottomNav({ onOpenSearch }: { onOpenSearch: () => void }) {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0D1321] border-t border-[rgba(255,45,85,0.25)] flex justify-around py-2">
      <BItem icon={<Home size={18} />} label="Home" to="/" />
      <BItem icon={<Flame size={18} />} label="Trending" to="/" />
      <button onClick={onOpenSearch} className="flex flex-col items-center text-[#F1F5F9] hover:text-[#FF2D55] text-[10px]">
        <Search size={18} /><span>Search</span>
      </button>
      <BItem icon={<Film size={18} />} label="Movies" to="/" />
      <BItem icon={<MoreHorizontal size={18} />} label="More" to="/" />
    </nav>
  );
}
function BItem({ icon, label, to }: { icon: React.ReactNode; label: string; to: string }) {
  return (
    <Link to={to} search={to === "/" ? DEFAULT_CATALOG_SEARCH : undefined} className="flex flex-col items-center text-[#F1F5F9] hover:text-[#FF2D55] text-[10px] [&.active]:text-[#FF2D55]" activeProps={{ className: "active" }}>
      {icon}<span>{label}</span>
    </Link>
  );
}

/* ---------------- Notice Banner ---------------- */
export function NoticeBanner() {
  const msg = "⚠️ DesiHotVault Official Site — Bookmark desihotvault.to | Use VPN for access | Join Telegram for latest updates";
  return (
    <div className="overflow-hidden text-white text-sm py-2" style={{ background: "linear-gradient(to right, #FF2D55, #B91C1C)" }}>
      <div className="flex whitespace-nowrap animate-marquee">
        <span className="px-8">{msg}</span><span className="px-8">{msg}</span><span className="px-8">{msg}</span><span className="px-8">{msg}</span>
      </div>
    </div>
  );
}

/* ---------------- Notice Popup ---------------- */
export function NoticePopup() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const hide = localStorage.getItem("cv_notice_hide");
    if (hide && Date.now() - Number(hide) < 24 * 3600 * 1000) return;
    setOpen(true);
  }, []);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/70" onClick={() => setOpen(false)}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-xl border border-[#FF2D55] bg-[#111827] overflow-hidden animate-fade-up">
        <div className="bg-[#FF2D55] text-white font-bold px-4 py-3 text-center tracking-wider">DESIHOTVAULT OFFICIAL NOTICE</div>
        <div className="p-5 text-[#F1F5F9] text-sm space-y-2">
          <p>Official domain → <span className="text-[#FF2D55] font-semibold">desihotvault.to</span></p>
          <p>Use with VPN for best experience.</p>
        </div>
        <div className="flex gap-2 p-4 border-t border-[rgba(255,45,85,0.2)]">
          <button onClick={() => setOpen(false)} className="flex-1 px-3 py-2 rounded bg-[#1f2937] text-[#F1F5F9] text-sm">Dismiss</button>
          <button
            onClick={() => { localStorage.setItem("cv_notice_hide", String(Date.now())); setOpen(false); }}
            className="flex-1 px-3 py-2 rounded bg-[#FF2D55] text-white text-sm font-semibold"
          >Hide 24h</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Search Overlay ---------------- */
export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  useEffect(() => {
    if (!q.trim()) { setResults([]); return; }
    setLoading(true);
    const t = setTimeout(async () => {
      const res = await fetchMovies({ data: { mode: "search", q, limit: 24 } });
      setResults((res?.movies as Movie[]) || []);
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto" style={{ background: "rgba(8,12,20,0.97)" }}>
      <div className="max-w-5xl mx-auto p-6">
        <div className="flex items-center gap-3 mb-6">
          <Search className="text-[#FF2D55]" />
          <input
            autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search movies, series, anime…"
            className="flex-1 bg-transparent border-b-2 border-[rgba(255,45,85,0.3)] focus:border-[#FF2D55] outline-none text-xl py-3 text-[#F1F5F9]"
          />
          <button onClick={onClose} className="text-[#F1F5F9]"><X size={24} /></button>
        </div>
        {loading && <p className="text-[#64748B]">Searching…</p>}
        {!loading && q && results.length === 0 && (
          <div className="text-center py-20 text-[#64748B]">
            <Search size={48} className="mx-auto mb-3 opacity-40" />
            <p>No results for "{q}"</p>
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {results.map((m) => <div key={m.id} onClick={onClose}><MovieCard movie={m} /></div>)}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Hero Slider ---------------- */
export function HeroSlider() {
  const [slides, setSlides] = useState<Partial<Movie>[]>([]);
  const [loadingSlides, setLoadingSlides] = useState(true);
  const [i, setI] = useState(0);
  useEffect(() => {
    (async () => {
      try {
        const res = await fetchFeaturedOrLatest({ data: { limit: 8 } });
        if (res?.movies && res.movies.length) {
          setSlides(res.movies as Movie[]);
        } else {
          // fallback to the coded FEATURED_FALLBACK only if DB is empty or fails
          setSlides(FEATURED_FALLBACK);
        }
      } catch (err) {
        setSlides(FEATURED_FALLBACK);
      } finally {
        setLoadingSlides(false);
      }
    })();
  }, []);
  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % slides.length), 4000);
    return () => clearInterval(t);
  }, [slides.length]);
  const s = slides[i] || {};
  const bg = s.banner || `https://picsum.photos/seed/heroX${i}/1200/500`;
  if (loadingSlides && slides.length === 0) {
    return (
      <section className="relative w-full overflow-hidden" style={{ height: "min(480px, 56vw)", minHeight: 260 }}>
        <div className="flex items-center justify-center h-full text-[#64748B]">Loading featured…</div>
      </section>
    );
  }
  return (
    <section className="relative w-full overflow-hidden" style={{ height: "min(480px, 56vw)", minHeight: 260 }}>
      {slides.map((sl, idx) => (
        <div key={idx} className="absolute inset-0 transition-opacity duration-700" style={{ opacity: idx === i ? 1 : 0 }}>
          <img src={sl.banner || bg} alt={sl.title || ""} className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, #080C14 0%, transparent 60%)" }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to right, rgba(255,45,85,0.35) 0%, transparent 50%)" }} />
        </div>
      ))}
      <div className="relative z-10 max-w-6xl mx-auto h-full flex flex-col justify-end p-6 md:p-12">
        <QualityBadge quality={s.quality} className="self-start mb-3" />
        <h1 className="text-3xl md:text-5xl font-extrabold text-white drop-shadow-lg">{cleanTitle(s.title)}</h1>
        <p className="text-[#cbd5e1] mt-2 text-sm md:text-base">
          {[s.language, s.year, s.format].filter(Boolean).join(" · ")}
        </p>
        <p className="text-[#94a3b8] mt-2 max-w-2xl line-clamp-2 hidden md:block">{s.description}</p>
        <div className="flex gap-3 mt-4">
          <Link to="/movie/$id" params={{ id: String(s.id || 1) }} className="inline-flex items-center gap-2 bg-[#FF2D55] hover:bg-[#B91C1C] text-white px-5 py-2.5 rounded font-semibold text-sm">
            <Download size={16} /> Download Now
          </Link>
          <Link to="/movie/$id" params={{ id: String(s.id || 1) }} className="inline-flex items-center gap-2 border border-[#FF2D55] text-[#FF2D55] hover:bg-[rgba(255,45,85,0.1)] px-5 py-2.5 rounded font-semibold text-sm">
            <Info size={16} /> More Info
          </Link>
        </div>
      </div>
      <button onClick={() => setI((p) => (p - 1 + slides.length) % slides.length)} className="absolute left-3 top-1/2 -translate-y-1/2 z-20 bg-black/40 hover:bg-black/70 text-white p-2 rounded-full"><ChevronLeft /></button>
      <button onClick={() => setI((p) => (p + 1) % slides.length)} className="absolute right-3 top-1/2 -translate-y-1/2 z-20 bg-black/40 hover:bg-black/70 text-white p-2 rounded-full"><ChevronRight /></button>
      <div className="absolute bottom-3 inset-x-0 z-20 flex justify-center gap-1.5">
        {slides.map((_, idx) => (
          <button key={idx} onClick={() => setI(idx)} className={`h-1.5 rounded-full transition-all ${idx === i ? "w-6 bg-[#FF2D55]" : "w-1.5 bg-white/40"}`} />
        ))}
      </div>
    </section>
  );
}

/* ---------------- Trending Section ---------------- */
export function TrendingSection({ movies, loading }: { movies: Movie[]; loading: boolean }) {
  return (
    <section className="px-4 md:px-8 py-6">
      <h2 className="text-xl md:text-2xl font-bold mb-4 text-[#F1F5F9]">🔥 Trending This Week</h2>
      <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <MovieCardSkeleton key={i} className="w-[140px] sm:w-[200px] shrink-0" />)
          : movies.map((m, idx) => (
              <div key={m.id} className="relative shrink-0 pl-10">
                <span className="absolute left-0 bottom-0 text-[80px] leading-none font-black text-[#FF2D55]/20 select-none pointer-events-none">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <MovieCard movie={m} className="w-[140px] sm:w-[200px] shrink-0" />
              </div>
            ))}
      </div>
    </section>
  );
}

/* ---------------- Filter Tabs ---------------- */
export const FILTERS = ["All", "New Releases", "4K", "Netflix", "Amazon", "Anime", "Bollywood", "Hollywood", "Series", "English"];
export function FilterTabs({ active, onChange }: { active: string; onChange: (v: string) => void }) {
  return (
    <div className="px-4 md:px-8 flex gap-2 overflow-x-auto no-scrollbar pb-1">
      {FILTERS.map((f) => (
        <button
          key={f}
          onClick={() => onChange(f)}
          className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition ${
            active === f ? "bg-[#FF2D55] text-white" : "text-[#64748B] hover:text-[#F1F5F9]"
          }`}
        >{f}</button>
      ))}
    </div>
  );
}

/* ---------------- Movie Grid ---------------- */
export function MovieGrid({ movies, loading }: { movies: Movie[] | Partial<Movie>[]; loading: boolean }) {
  return (
    <div className="px-2 sm:px-4 md:px-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4 justify-items-center">
      {loading
        ? Array.from({ length: 10 }).map((_, i) => <MovieCardSkeleton key={i} className="w-full" />)
        : movies.map((m) => <MovieCard key={m.id} movie={m} className="w-full" />)}
    </div>
  );
}

/* ---------------- Footer ---------------- */
export function Footer() {
  return (
    <footer className="mt-12 bg-[#080C14] border-t border-[rgba(255,45,85,0.15)] px-6 md:px-10 pt-10 pb-24 md:pb-8">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
        <div>
          <div className="font-extrabold text-lg flex items-center gap-2 mb-2">
            <Play size={18} className="text-[#FF2D55]" fill="currentColor" />
            <span className="text-white">DesiHot</span><span className="text-[#FF2D55]">Vault</span>
          </div>
          <div className="flex gap-2 mb-3">
            <Link to="/" search={DEFAULT_CATALOG_SEARCH} className="text-[#FF2D55] hover:text-[#B91C1C] font-semibold text-xs">Home</Link>
            <span className="text-[#64748B]">·</span>
            <Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, type: "series" }} className="text-[#FF2D55] hover:text-[#B91C1C] font-semibold text-xs">Web Series</Link>
            <span className="text-[#64748B]">·</span>
            <Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, platform: "Ullu" }} className="text-[#FF2D55] hover:text-[#B91C1C] font-semibold text-xs">Ullu</Link>
            <span className="text-[#64748B]">·</span>
            <Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, platform: "Kooku" }} className="text-[#FF2D55] hover:text-[#B91C1C] font-semibold text-xs">Kooku</Link>
          </div>
          <a href="https://t.me/desihotvault" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-[#FF2D55] text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-[#B91C1C]">
            <Send size={14} /> Join Telegram
          </a>
        </div>
        <div>
          <h4 className="text-[#F1F5F9] font-semibold mb-3">Quick Links</h4>
          <ul className="space-y-1.5 text-[#64748B]">
            <li><Link to="/" search={DEFAULT_CATALOG_SEARCH} className="hover:text-[#FF2D55]">Home</Link></li>
            <li><Link to="/" search={DEFAULT_CATALOG_SEARCH} className="hover:text-[#FF2D55]">Movies</Link></li>
            <li><Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, type: "series" }} className="hover:text-[#FF2D55]">Web Series</Link></li>
            <li><Link to="/" search={DEFAULT_CATALOG_SEARCH} className="hover:text-[#FF2D55]">Catalog</Link></li>
            <li><Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, type: "series" }} className="hover:text-[#FF2D55]">Web Series</Link></li>
            <li><Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, platform: "Ullu" }} className="hover:text-[#FF2D55]">Ullu</Link></li>
            <li><Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, platform: "Kooku" }} className="hover:text-[#FF2D55]">Kooku</Link></li>
            <li><Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, platform: "Primeplay" }} className="hover:text-[#FF2D55]">Primeplay</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-[#F1F5F9] font-semibold mb-3">Platforms</h4>
          <ul className="space-y-1.5 text-[#64748B]">
            <li><Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, platform: "Neonx" }} className="hover:text-[#FF2D55]">Neonx</Link></li>
            <li><Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, platform: "Hunters" }} className="hover:text-[#FF2D55]">Hunters</Link></li>
            <li><Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, platform: "Rabbit Movies" }} className="hover:text-[#FF2D55]">Rabbit Movies</Link></li>
            <li><Link to="/" search={{ ...DEFAULT_CATALOG_SEARCH, platform: "PrimeShots" }} className="hover:text-[#FF2D55]">PrimeShots</Link></li>
            <li><Link to="/" search={DEFAULT_CATALOG_SEARCH} className="hover:text-[#FF2D55]">Catalog</Link></li>
          </ul>
        </div>
      </div>
      <div className="max-w-6xl mx-auto mt-8 pt-4 border-t border-[rgba(255,45,85,0.15)]">
        <div className="flex flex-wrap justify-center gap-4 mb-4 text-xs">
          <Link to="/about-us" search={DEFAULT_CATALOG_SEARCH} className="text-[#64748B] hover:text-[#FF2D55] transition">About Us</Link>
          <span className="text-[#64748B]">·</span>
          <Link to="/privacy-policy" search={DEFAULT_CATALOG_SEARCH} className="text-[#64748B] hover:text-[#FF2D55] transition">Privacy Policy</Link>
          <span className="text-[#64748B]">·</span>
          <Link to="/contact-us" search={DEFAULT_CATALOG_SEARCH} className="text-[#64748B] hover:text-[#FF2D55] transition">Contact Us</Link>
        </div>
        <div className="text-xs text-[#64748B] text-center space-y-2">
          <div>
            © 2026 DesiHotVault | Disclaimer: DesiHotVault does not host any files. Content provided by third-party links.
          </div>
          <div className="text-sm pt-2">
              Built for <span className="text-[#FF2D55] font-bold tracking-wide transition duration-300">DesiHotVault</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ---------------- Site Shell ---------------- */
export function SiteShell({ children }: { children: React.ReactNode }) {
  const [search, setSearch] = useState(false);
  return (
    <div className="min-h-screen bg-[#080C14] text-[#F1F5F9]">
      <Navbar onOpenSearch={() => setSearch(true)} />
      {children}
      <Footer />
      <MobileBottomNav onOpenSearch={() => setSearch(true)} />
      <SearchOverlay open={search} onClose={() => setSearch(false)} />
      <NoticePopup />
      <ToastHost />
    </div>
  );
}

export { FALLBACK_MOVIES, cleanTitle };
export type { Movie, EpisodeLink };

// Generate a simple SVG poster as a data URL using the movie title.
export function titlePosterDataUrl(title?: string) {
  const text = cleanTitle(title || "") || "DesiHotVault";
  const safe = String(text).replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const svg = `<?xml version='1.0' encoding='UTF-8'?><svg xmlns='http://www.w3.org/2000/svg' width='1200' height='1800' viewBox='0 0 1200 1800'><rect width='100%' height='100%' fill='%230D1321' /><text x='50%' y='50%' font-family='Inter, Arial, sans-serif' font-size='64' fill='%23FF2D55' font-weight='700' dominant-baseline='middle' text-anchor='middle'>${safe}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
