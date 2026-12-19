import type { Metadata, Viewport } from "next";
import {
  Battambang,
  Bayon,
  Fira_Code,
  Hanuman,
  Inter,
  JetBrains_Mono,
  Kantumruy_Pro,
  Koh_Santepheap,
  Koulen,
  Lora,
  Merriweather,
  Moul,
  Nokora,
  Noto_Sans_Khmer,
  Noto_Serif_Khmer,
  Plus_Jakarta_Sans,
  Source_Code_Pro,
  Suwannaphum,
} from "next/font/google";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import "katex/dist/katex.min.css";
import "./globals.css";

// ─── Khmer Body Fonts ────────────────────────────────────────────────────────
const kantumruyPro = Kantumruy_Pro({
  variable: "--font-kantumruy-pro",
  subsets: ["khmer", "latin"],
  display: "swap",
  adjustFontFallback: false,
});

const notoSansKhmer = Noto_Sans_Khmer({
  variable: "--font-noto-sans-khmer",
  subsets: ["khmer", "latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const battambang = Battambang({
  variable: "--font-battambang",
  weight: ["400", "700"],
  subsets: ["khmer", "latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const hanuman = Hanuman({
  variable: "--font-hanuman",
  subsets: ["khmer", "latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const notoSerifKhmer = Noto_Serif_Khmer({
  variable: "--font-noto-serif-khmer",
  subsets: ["khmer", "latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const suwannaphum = Suwannaphum({
  variable: "--font-suwannaphum",
  weight: ["400", "700"],
  subsets: ["khmer", "latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const nokora = Nokora({
  variable: "--font-nokora",
  subsets: ["khmer", "latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

// ─── Additional Khmer Heading Fonts ──────────────────────────────────────────
const kohSantepheap = Koh_Santepheap({
  variable: "--font-koh-santepheap",
  weight: ["400", "700"],
  subsets: ["khmer", "latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const bayon = Bayon({
  variable: "--font-bayon",
  weight: ["400"],
  subsets: ["khmer", "latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const koulen = Koulen({
  variable: "--font-koulen",
  weight: ["400"],
  subsets: ["khmer", "latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const moul = Moul({
  variable: "--font-moul",
  weight: ["400"],
  subsets: ["khmer", "latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

// ─── English / Latin Fonts ───────────────────────────────────────────────────
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const merriweather = Merriweather({
  variable: "--font-merriweather",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

// ─── Code Fonts (JetBrains Mono also available as Latin font) ────────────────
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
});

const firaCode = Fira_Code({
  variable: "--font-fira-code",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const sourceCodePro = Source_Code_Pro({
  variable: "--font-source-code-pro",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const ALL_FONT_VARIABLES = [
  kantumruyPro.variable,
  notoSansKhmer.variable,
  battambang.variable,
  hanuman.variable,
  notoSerifKhmer.variable,
  suwannaphum.variable,
  nokora.variable,
  kohSantepheap.variable,
  bayon.variable,
  koulen.variable,
  moul.variable,
  inter.variable,
  plusJakartaSans.variable,
  merriweather.variable,
  lora.variable,
  jetbrainsMono.variable,
  firaCode.variable,
  sourceCodePro.variable,
].join(" ");

export const metadata: Metadata = {
  applicationName: "ICE-TEA Note",
  title: {
    default: "ICE-TEA Note",
    template: "%s | ICE-TEA Note",
  },
  description:
    "ICE-TEA Note — modern, local-first, offline-capable bilingual English + Khmer workspace for University IT students and teachers.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ICE-TEA Note",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#191919",
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="notion-dark"
      suppressHydrationWarning
      className={`${ALL_FONT_VARIABLES} h-full antialiased`}
    >
      <body className="h-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
