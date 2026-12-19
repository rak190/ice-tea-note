import type {
  AccentId,
  AppSettings,
  ContentWidthMode,
  ThemeId,
  WorkspaceId,
} from "@/types";

export interface FontOption {
  name: string;
  cssVar: string;
  description: string;
  sample: string;
}

export const KHMER_BODY_FONTS: FontOption[] = [
  {
    name: "Kantumruy Pro",
    cssVar: "var(--font-kantumruy-pro)",
    description: "Modern & crisp",
    sample: "អក្សរខ្មែរទំនើប",
  },
  {
    name: "Noto Sans Khmer",
    cssVar: "var(--font-noto-sans-khmer)",
    description: "Clean, widest coverage",
    sample: "ភ្លឺច្បាស់គ្រប់តួអក្សរ",
  },
  {
    name: "Battambang",
    cssVar: "var(--font-battambang)",
    description: "Warm & rounded",
    sample: "បាត់ដំបងងាយអាន",
  },
  {
    name: "Hanuman",
    cssVar: "var(--font-hanuman)",
    description: "Formal serif",
    sample: "ហនុមានបែបផ្លូវការ",
  },
  {
    name: "Noto Serif Khmer",
    cssVar: "var(--font-noto-serif-khmer)",
    description: "Editorial serif",
    sample: "អត្ថបទសិក្សាស្រាវជ្រាវ",
  },
  {
    name: "Suwannaphum",
    cssVar: "var(--font-suwannaphum)",
    description: "Traditional readable",
    sample: "សុវណ្ណភូមិប្រពៃណី",
  },
  {
    name: "Nokora",
    cssVar: "var(--font-nokora)",
    description: "Compact for dense notes",
    sample: "នគរាសម្រាប់កំណត់ត្រា",
  },
];

export const KHMER_HEADING_FONTS: FontOption[] = [
  ...KHMER_BODY_FONTS,
  {
    name: "Koh Santepheap",
    cssVar: "var(--font-koh-santepheap)",
    description: "Balanced display",
    sample: "កោះសន្តិភាព",
  },
  {
    name: "Bayon",
    cssVar: "var(--font-bayon)",
    description: "Bold geometric title",
    sample: "ប្រាសាទបាយ័ន",
  },
  {
    name: "Koulen",
    cssVar: "var(--font-koulen)",
    description: "Strong poster heading",
    sample: "ភ្នំគូលែន",
  },
  {
    name: "Moul",
    cssVar: "var(--font-moul)",
    description: "Classic Khmer Moul",
    sample: "អក្សរមូលខ្មែរ",
  },
];

export const LATIN_FONTS: FontOption[] = [
  {
    name: "Inter",
    cssVar: "var(--font-inter)",
    description: "Neutral UI sans",
    sample: "Algorithms & Notes",
  },
  {
    name: "Plus Jakarta Sans",
    cssVar: "var(--font-plus-jakarta-sans)",
    description: "Modern geometric sans",
    sample: "Software Architecture",
  },
  {
    name: "Merriweather",
    cssVar: "var(--font-merriweather)",
    description: "Classic study serif",
    sample: "Critical Analysis",
  },
  {
    name: "Lora",
    cssVar: "var(--font-lora)",
    description: "Warm literary serif",
    sample: "Research & Essays",
  },
  {
    name: "JetBrains Mono",
    cssVar: "var(--font-jetbrains-mono)",
    description: "Developer monospace",
    sample: "O(n log n) Runtime",
  },
];

export const CODE_FONTS: FontOption[] = [
  {
    name: "JetBrains Mono",
    cssVar: "var(--font-jetbrains-mono)",
    description: "Crisp dev ligatures",
    sample: "const fn = () => 42;",
  },
  {
    name: "Fira Code",
    cssVar: "var(--font-fira-code)",
    description: " ergonomic coding mono",
    sample: "if (a !== b) return;",
  },
  {
    name: "Source Code Pro",
    cssVar: "var(--font-source-code-pro)",
    description: "Adobe clean mono",
    sample: "SELECT * FROM notes;",
  },
];

export interface ThemeSwatchDefinition {
  id: ThemeId;
  name: string;
  isDark: boolean;
  bgCanvas: string;
  bgSidebar: string;
  bgSurface: string;
  textPrimary: string;
  textMuted: string;
}

export const STUDIO_THEMES: ThemeSwatchDefinition[] = [
  {
    id: "notion-dark",
    name: "Notion Dark",
    isDark: true,
    bgCanvas: "#191919",
    bgSidebar: "#202020",
    bgSurface: "#2a2a2a",
    textPrimary: "#ededec",
    textMuted: "#8a8a86",
  },
  {
    id: "paper-light",
    name: "Paper Light",
    isDark: false,
    bgCanvas: "#ffffff",
    bgSidebar: "#f7f7f5",
    bgSurface: "#efefec",
    textPrimary: "#1f2328",
    textMuted: "#787774",
  },
  {
    id: "tokyo-night",
    name: "Tokyo Night",
    isDark: true,
    bgCanvas: "#1a1b26",
    bgSidebar: "#16161e",
    bgSurface: "#24283b",
    textPrimary: "#c0caf5",
    textMuted: "#565f89",
  },
  {
    id: "nord",
    name: "Nord",
    isDark: true,
    bgCanvas: "#2e3440",
    bgSidebar: "#272c36",
    bgSurface: "#3b4252",
    textPrimary: "#eceff4",
    textMuted: "#81a1c1",
  },
  {
    id: "catppuccin-mocha",
    name: "Catppuccin Mocha",
    isDark: true,
    bgCanvas: "#1e1e2e",
    bgSidebar: "#181825",
    bgSurface: "#313244",
    textPrimary: "#cdd6f4",
    textMuted: "#7f849c",
  },
  {
    id: "warm-sepia",
    name: "Warm Sepia",
    isDark: false,
    bgCanvas: "#fbf6ec",
    bgSidebar: "#f3ead8",
    bgSurface: "#e9dec7",
    textPrimary: "#2d2216",
    textMuted: "#8c755b",
  },
];

export interface AccentDefinition {
  id: AccentId;
  label: string;
  hex: string;
  hoverHex: string;
  softBg: string;
  borderRgba: string;
  ringRgba: string;
}

export const ACCENT_COLORS: AccentDefinition[] = [
  {
    id: "blue",
    label: "Blue",
    hex: "#3b82f6",
    hoverHex: "#2563eb",
    softBg: "rgba(59, 130, 246, 0.15)",
    borderRgba: "rgba(59, 130, 246, 0.42)",
    ringRgba: "rgba(59, 130, 246, 0.32)",
  },
  {
    id: "emerald",
    label: "Emerald",
    hex: "#10b981",
    hoverHex: "#059669",
    softBg: "rgba(16, 185, 129, 0.15)",
    borderRgba: "rgba(16, 185, 129, 0.42)",
    ringRgba: "rgba(16, 185, 129, 0.32)",
  },
  {
    id: "violet",
    label: "Violet",
    hex: "#8b5cf6",
    hoverHex: "#7c3aed",
    softBg: "rgba(139, 92, 246, 0.16)",
    borderRgba: "rgba(139, 92, 246, 0.44)",
    ringRgba: "rgba(139, 92, 246, 0.32)",
  },
  {
    id: "amber",
    label: "Amber",
    hex: "#f59e0b",
    hoverHex: "#d97706",
    softBg: "rgba(245, 158, 11, 0.16)",
    borderRgba: "rgba(245, 158, 11, 0.44)",
    ringRgba: "rgba(245, 158, 11, 0.32)",
  },
  {
    id: "rose",
    label: "Rose",
    hex: "#f43f5e",
    hoverHex: "#e11d48",
    softBg: "rgba(244, 63, 94, 0.15)",
    borderRgba: "rgba(244, 63, 94, 0.42)",
    ringRgba: "rgba(244, 63, 94, 0.32)",
  },
  {
    id: "cyan",
    label: "Cyan",
    hex: "#06b6d4",
    hoverHex: "#0891b2",
    softBg: "rgba(6, 182, 212, 0.15)",
    borderRgba: "rgba(6, 182, 212, 0.42)",
    ringRgba: "rgba(6, 182, 212, 0.32)",
  },
];

export const PAGE_WIDTH_OPTIONS: Array<{
  id: ContentWidthMode;
  label: string;
  shortLabel: string;
  cssMaxWidth: string;
}> = [
  {
    id: "focused",
    label: "Focused (720px)",
    shortLabel: "Focused",
    cssMaxWidth: "720px",
  },
  {
    id: "standard",
    label: "Standard (900px)",
    shortLabel: "Standard",
    cssMaxWidth: "900px",
  },
  {
    id: "full",
    label: "Full Width",
    shortLabel: "Full Width",
    cssMaxWidth: "100%",
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  id: "default",
  activeWorkspace: "university",
  theme: "notion-dark",
  accentColor: "blue",
  latinFont: "Inter",
  khmerFont: "Kantumruy Pro",
  khmerHeadingFont: "Kantumruy Pro",
  codeFont: "JetBrains Mono",
  fontSize: 16,
  lineHeight: 1.85,
  contentWidth: "standard",
};

const VALID_THEMES = new Set<ThemeId>(STUDIO_THEMES.map((t) => t.id));
const VALID_ACCENTS = new Set<AccentId>(ACCENT_COLORS.map((a) => a.id));

/**
 * Normalizes any persisted settings object (including legacy Phase 1 fields)
 * into a guaranteed-valid Phase 2 AppSettings structure.
 */
export function normalizeSettings(
  raw?: Partial<Record<keyof AppSettings, unknown>> | null
): AppSettings {
  if (!raw) return DEFAULT_SETTINGS;

  // Theme normalization (handles legacy Phase 1 "dark" / "light" / "sepia")
  let theme: ThemeId = DEFAULT_SETTINGS.theme;
  if (typeof raw.theme === "string") {
    if (VALID_THEMES.has(raw.theme as ThemeId)) {
      theme = raw.theme as ThemeId;
    } else if (raw.theme === "light") {
      theme = "paper-light";
    } else if (raw.theme === "sepia") {
      theme = "warm-sepia";
    } else if (raw.theme === "midnight") {
      theme = "tokyo-night";
    } else {
      theme = "notion-dark";
    }
  }

  // Accent normalization (handles legacy Phase 1 "#6366f1")
  let accentColor: AccentId = DEFAULT_SETTINGS.accentColor;
  if (typeof raw.accentColor === "string") {
    if (VALID_ACCENTS.has(raw.accentColor as AccentId)) {
      accentColor = raw.accentColor as AccentId;
    } else if (raw.accentColor === "#6366f1" || raw.accentColor === "#8b5cf6") {
      accentColor = "violet";
    }
  }

  // Width normalization (handles legacy Phase 1 "narrow" / "comfortable" / "wide")
  let contentWidth: ContentWidthMode = DEFAULT_SETTINGS.contentWidth;
  if (raw.contentWidth === "focused" || raw.contentWidth === "narrow") {
    contentWidth = "focused";
  } else if (
    raw.contentWidth === "standard" ||
    raw.contentWidth === "comfortable" ||
    raw.contentWidth === "wide"
  ) {
    contentWidth = "standard";
  } else if (raw.contentWidth === "full") {
    contentWidth = "full";
  }

  const latinFont =
    typeof raw.latinFont === "string" &&
    LATIN_FONTS.some((f) => f.name === raw.latinFont)
      ? raw.latinFont
      : DEFAULT_SETTINGS.latinFont;

  const khmerFont =
    typeof raw.khmerFont === "string" &&
    KHMER_BODY_FONTS.some((f) => f.name === raw.khmerFont)
      ? raw.khmerFont
      : DEFAULT_SETTINGS.khmerFont;

  const khmerHeadingFont =
    typeof raw.khmerHeadingFont === "string" &&
    KHMER_HEADING_FONTS.some((f) => f.name === raw.khmerHeadingFont)
      ? raw.khmerHeadingFont
      : DEFAULT_SETTINGS.khmerHeadingFont;

  const codeFont =
    typeof raw.codeFont === "string" &&
    CODE_FONTS.some((f) => f.name === raw.codeFont)
      ? raw.codeFont
      : DEFAULT_SETTINGS.codeFont;

  const fontSize =
    typeof raw.fontSize === "number" && raw.fontSize >= 14 && raw.fontSize <= 22
      ? raw.fontSize
      : DEFAULT_SETTINGS.fontSize;

  const lineHeight =
    typeof raw.lineHeight === "number" &&
    raw.lineHeight >= 1.5 &&
    raw.lineHeight <= 2.3
      ? Math.round(raw.lineHeight * 100) / 100
      : DEFAULT_SETTINGS.lineHeight;

  const activeWorkspace: WorkspaceId =
    raw.activeWorkspace === "teaching" ? "teaching" : "university";

  return {
    id: "default",
    activeWorkspace,
    theme,
    accentColor,
    latinFont,
    khmerFont,
    khmerHeadingFont,
    codeFont,
    fontSize,
    lineHeight,
    contentWidth,
  };
}

export function resolveFontCssVar(
  options: FontOption[],
  name: string,
  fallbackVar: string
): string {
  return options.find((f) => f.name === name)?.cssVar ?? fallbackVar;
}

/**
 * Synchronously writes all Dual-Script Typography, Reading Comfort, Theme,
 * and Accent CSS custom properties onto <html> (:root) for zero-flicker live updates.
 */
export function applySettingsToDocument(rawSettings?: AppSettings | null): void {
  if (typeof document === "undefined") return;

  const settings = normalizeSettings(
    rawSettings as unknown as Partial<Record<keyof AppSettings, unknown>>
  );
  const root = document.documentElement;

  const themeDef =
    STUDIO_THEMES.find((t) => t.id === settings.theme) ?? STUDIO_THEMES[0];
  const accentDef =
    ACCENT_COLORS.find((a) => a.id === settings.accentColor) ??
    ACCENT_COLORS[0];
  const widthDef =
    PAGE_WIDTH_OPTIONS.find((w) => w.id === settings.contentWidth) ??
    PAGE_WIDTH_OPTIONS[1];

  const latinCssVar = resolveFontCssVar(
    LATIN_FONTS,
    settings.latinFont,
    "var(--font-inter)"
  );
  const khmerBodyCssVar = resolveFontCssVar(
    KHMER_BODY_FONTS,
    settings.khmerFont,
    "var(--font-kantumruy-pro)"
  );
  const khmerHeadingCssVar = resolveFontCssVar(
    KHMER_HEADING_FONTS,
    settings.khmerHeadingFont,
    "var(--font-kantumruy-pro)"
  );
  const codeCssVar = resolveFontCssVar(
    CODE_FONTS,
    settings.codeFont,
    "var(--font-jetbrains-mono)"
  );

  // Theme & native color-scheme
  root.setAttribute("data-theme", themeDef.id);
  root.style.colorScheme = themeDef.isDark ? "dark" : "light";

  // Smart Dual-Script Font Pairing custom properties
  root.style.setProperty("--selected-latin-font", latinCssVar);
  root.style.setProperty("--selected-khmer-font", khmerBodyCssVar);
  root.style.setProperty("--selected-khmer-heading-font", khmerHeadingCssVar);
  root.style.setProperty("--selected-code-font", codeCssVar);
  root.style.setProperty(
    "--font-note-body",
    "var(--selected-latin-font), var(--selected-khmer-font), sans-serif"
  );
  root.style.setProperty(
    "--font-note-heading",
    "var(--selected-latin-font), var(--selected-khmer-heading-font), sans-serif"
  );
  root.style.setProperty(
    "--font-note-code",
    "var(--selected-code-font), var(--selected-khmer-font), monospace"
  );
  root.style.setProperty(
    "--font-code",
    "var(--selected-code-font), var(--selected-khmer-font), monospace"
  );

  // Reading Comfort custom properties
  root.style.setProperty("--note-font-size", `${settings.fontSize}px`);
  root.style.setProperty("--note-line-height", String(settings.lineHeight));
  root.style.setProperty("--note-max-width", widthDef.cssMaxWidth);

  // Accent Color custom properties
  root.style.setProperty("--accent-primary", accentDef.hex);
  root.style.setProperty("--accent-hover", accentDef.hoverHex);
  root.style.setProperty("--accent-soft", accentDef.softBg);
  root.style.setProperty("--accent-border", accentDef.borderRgba);
  root.style.setProperty("--accent-ring", accentDef.ringRgba);
}
