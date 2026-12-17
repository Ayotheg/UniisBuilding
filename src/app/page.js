import fs from "fs";
import path from "path";
import IceCubeJarIntro from "@/components/IceCubeJarIntro";
import { CUBE_LOGOS } from "@/data/cubeLogos";

const IMAGE_EXTENSIONS = new Set([".png", ".webp", ".svg", ".jpg", ".jpeg", ".avif"]);

function formatNameFromFilename(filename) {
  return filename
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getCubeLogos() {
  const logosDir = path.join(process.cwd(), "public", "logos");
  let uploadedLogos = [];

  try {
    const files = fs.readdirSync(logosDir);
    uploadedLogos = files
      .filter((file) => IMAGE_EXTENSIONS.has(path.extname(file).toLowerCase()))
      .sort()
      .map((file) => {
        const lower = file.toLowerCase();
        const isWhiteLogo = lower.includes("white");
        return {
          id: `logo-${file}`,
          name: formatNameFromFilename(file),
          campus: "FUTA",
          image: `/logos/${encodeURIComponent(file)}`,
          bg: isWhiteLogo ? "#0B0C0E" : "#FFFFFF",
          fg: isWhiteLogo ? "#FFFFFF" : "#0B0C0E",
          isWhiteLogo,
        };
      });
  } catch {
    uploadedLogos = [];
  }

  // Always show all real logos from public/logos/ first, then fill up to 18 cubes with clean fallbacks
  const neededFallbacks = Math.max(0, 18 - uploadedLogos.length);
  return [...uploadedLogos, ...CUBE_LOGOS.slice(0, neededFallbacks)];
}

export default function Home() {
  const logos = getCubeLogos();
  return <IceCubeJarIntro logos={logos} />;
}
