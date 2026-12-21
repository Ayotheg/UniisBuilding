import {
  Figtree,
  Bricolage_Grotesque,
  Syne,
  Manrope,
  DM_Mono,
} from "next/font/google";
import localFont from "next/font/local";
import AppFeedbackLayer from "@/components/ui/AppFeedbackLayer";
import "./globals.css";

const satoshi = localFont({
  src: [
    {
      path: "../fonts/Satoshi-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/Satoshi-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../fonts/Satoshi-Bold.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-satoshi",
  display: "swap",
});

const figtree = Figtree({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-glyph",
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
});

const syne = Syne({
  variable: "--font-glyph-alt",
  subsets: ["latin"],
  weight: ["800"],
});

const manrope = Manrope({
  variable: "--font-numbers",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const dmMono = DM_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata = {
  title: {
    default: "UniBuilds — Discover student-built products across campuses",
    template: "%s · UniBuilds",
  },
  description:
    "Discover software, tools, and startups built by university students—starting from FUTA and expanding across campuses.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${satoshi.variable} ${figtree.variable} ${bricolage.variable} ${syne.variable} ${manrope.variable} ${dmMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F7F7F8] text-[#0B0C0E] font-sans selection:bg-[#0B0C0E] selection:text-white">
        {children}
        <AppFeedbackLayer />
      </body>
    </html>
  );
}
