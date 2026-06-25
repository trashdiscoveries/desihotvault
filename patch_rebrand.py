from pathlib import Path

root = Path("d:/DESIHOTVAULT-MAIN")
files = [
    "src/lib/api/server.movies.ts",
    "src/lib/api/admin.functions.ts",
    "src/lib/utils/domainConfig.ts",
    "src/routes/__root.tsx",
    "src/utils/linkBypasser.ts",
    "src/lib/supabase.ts",
    "src/components/cinevault/index.tsx",
    "src/routes/index.tsx",
    "src/routes/contact-us.tsx",
    "src/routes/about-us.tsx",
    "src/routes/admin.index.tsx",
    "src/routes/admin.add.tsx",
    "src/routes/admin.movies.tsx",
    "src/routes/admin.trending.tsx",
    "src/routes/download.stream.tsx",
    "src/routes/download.$movieId.$quality.tsx",
    "src/routes/movie.$id.tsx",
    "src/routes/movies.tsx",
]

replacements = {
    '.from("movies")': '.from("adult_series")',
    'export const BASE_DOMAIN = "cinevault.xyz";': 'export const BASE_DOMAIN = "desihotvault.to";'
}

color_replacements = {
    '#06B6D4': '#FF2D55',
    '#0891B2': '#B91C1C',
    '#0EA5E9': '#FF2D55',
    '#059669': '#DC2626',
    'rgba(6, 182, 212, 0.25)': 'rgba(255, 45, 85, 0.25)',
    'rgba(6, 182, 212, 0.1)': 'rgba(255, 45, 85, 0.1)',
    'rgba(6, 182, 212, 0.2)': 'rgba(255, 45, 85, 0.2)',
    'rgba(6, 182, 212, 0.3)': 'rgba(255, 45, 85, 0.3)',
    'rgba(14,165,233,0.15)': 'rgba(255,45,85,0.15)',
    'rgba(14,165,233,0.2)': 'rgba(255,45,85,0.2)',
    'rgba(14,165,233,0.3)': 'rgba(255,45,85,0.3)',
    'text-[#06B6D4]': 'text-[var(--accent)]',
    'hover:text-[#06B6D4]': 'hover:text-[var(--accent)]',
    'bg-[#06B6D4]': 'bg-[var(--accent)]',
    'border-[#06B6D4]': 'border-[var(--accent)]',
    'hover:border-[#06B6D4]': 'hover:border-[var(--accent)]',
    'hover:bg-[#0891B2]': 'hover:bg-[#B91C1C]',
    'from-cyan-500': 'from-rose-500',
    'to-cyan-400': 'to-rose-400',
    'bg-cyan-500': 'bg-rose-500',
    'bg-cyan-950': 'bg-rose-950',
    'text-cyan-400': 'text-rose-300',
    'hover:text-cyan-300': 'hover:text-rose-200',
    'border-cyan-500': 'border-rose-500',
    'border-cyan-500/20': 'border-rose-500/20',
    'border-cyan-500/30': 'border-rose-500/30',
    'shadow-cyan-500/20': 'shadow-rose-500/20',
    'shadow-cyan-500': 'shadow-rose-500',
    'hover:bg-cyan-950/20': 'hover:bg-rose-950/20',
    'hover:from-cyan-500': 'hover:from-rose-500',
    'hover:to-cyan-500': 'hover:to-rose-500',
    'bg-cyan-950/80': 'bg-rose-950/80',
    'border-cyan-500/10': 'border-rose-500/10',
    'border-cyan-500/5': 'border-rose-500/5',
    'hover:text-cyan-400': 'hover:text-rose-300',
    'hover:from-cyan-600': 'hover:from-rose-600',
    'hover:to-cyan-500': 'hover:to-rose-500',
    'from-cyan-500 to-cyan-400': 'from-rose-500 to-rose-400',
}

brand_replacements = {
    'CineVault': 'DesiHotVault',
    'cinevault.to': 'desihotvault.to',
    'movie.cinevault.xyz': 'movie.desihotvault.to',
}

notice_replacement = '⚠️ DesiHotVault Official Site — Bookmark desihotvault.to | Use VPN for access | Join Telegram for latest updates'

for file in files:
    path = root / file
    if not path.exists():
        print(f'MISSING {file}')
        continue
    text = path.read_text(encoding='utf-8')
    original = text
    for old, new in replacements.items():
        text = text.replace(old, new)
    if path.name in ('index.tsx', 'admin.index.tsx', 'contact-us.tsx', 'about-us.tsx', 'admin.add.tsx', 'admin.movies.tsx', 'admin.trending.tsx', 'download.stream.tsx', 'download.$movieId.$quality.tsx', 'movie.$id.tsx'):
        for old, new in color_replacements.items():
            text = text.replace(old, new)
        for old, new in brand_replacements.items():
            text = text.replace(old, new)
    if path.name == '__root.tsx':
        text = text.replace('console.error("[CineVault] Root error boundary caught:", error);', 'console.error("[DesiHotVault] Root error boundary caught:", error);')
        text = text.replace('<meta name="theme-color" content="#06B6D4" />', '<meta name="theme-color" content="#FF2D55" />')
    if path.name == 'linkBypasser.ts':
        text = text.replace('CineVault helper functions to base64 encode and decode target external links', 'DesiHotVault helper functions to base64 encode and decode target external links')
        text = text.replace('console.log(`[CineVault Client Bypasser] Resolving client fallback chain for ${url}`);', 'console.log(`[DesiHotVault Client Bypasser] Resolving client fallback chain for ${url}`);')
    if path.name == 'supabase.ts':
        text = text.replace('case "4K": return "#0EA5E9";', 'case "4K": return "#FF2D55";')
        text = text.replace('case "FHD": return "#059669";', 'case "FHD": return "#DC2626";')
        text = text.replace('case "HD": return "#2563EB";', 'case "HD": return "#B91C1C";')
        text = text.replace('case "BLURAY": return "#0891B2";', 'case "BLURAY": return "#FB7185";')
        text = text.replace('case "WEB-DL": return "#0EA5E9";', 'case "WEB-DL": return "#F43F5E";')
        text = text.replace('default: return "#0EA5E9";', 'default: return "#F43F5E";')
    if path.name == 'index.tsx':
        text = text.replace('⚠️ DesiHotVault Official Site — Bookmark cinevault.to | Use VPN for access | Join Telegram for latest updates', notice_replacement)
    if path.name == 'index.tsx':
        text = text.replace('Developed by <span className="text-[#06B6D4] font-bold tracking-wide hover:text-[#22d3ee] transition duration-300" style={{ textShadow: "0 0 10px rgba(6, 182, 212, 0.6)" }}>Uzair Ahmad</span>', '')
    if text != original:
        path.write_text(text, encoding='utf-8')
        print(f'Updated {file}')
