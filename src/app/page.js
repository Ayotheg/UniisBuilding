import fs from "fs";
import path from "path";
import IntroAuthWrapper from "@/components/auth/IntroAuthWrapper";
import { CUBE_LOGOS } from "@/data/cubeLogos";

const IMAGE_EXTENSIONS = new Set([
  ".png",
  ".webp",
  ".svg",
  ".jpg",
  ".jpeg",
  ".avif",
]);
const TARGET_CUBE_COUNT = 18;
const MAX_CUBE_COUNT = 20;

function normalizeKey(str) {
  return str.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function formatNameFromFilename(filename) {
  return filename
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+(white|dark|black)?[-_]*(logo|icon|mark)s?$/i, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .trim()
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
      .slice(0, MAX_CUBE_COUNT)
      .map((file) => {
        const lower = file.toLowerCase();
        const isWhiteLogo = lower.includes("white");
        const cleanName = formatNameFromFilename(file) || "Campus Build";
        return {
          id: `logo-${file}`,
          name: cleanName,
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

  // Deduplicate fallback entries against uploaded files by image path or normalized name
  const uploadedKeys = new Set(
    uploadedLogos.flatMap((item) => [
      normalizeKey(item.name),
      item.image ? item.image.toLowerCase() : "",
    ])
  );

  const availableFallbacks = CUBE_LOGOS.filter((item) => {
    const nameKey = normalizeKey(item.name);
    const idKey = normalizeKey(item.id);
    const imgKey = item.image ? item.image.toLowerCase() : "";
    return (
      !uploadedKeys.has(nameKey) &&
      !uploadedKeys.has(idKey) &&
      (!imgKey || !uploadedKeys.has(imgKey))
    );
  });

  const neededFallbacks = Math.max(0, TARGET_CUBE_COUNT - uploadedLogos.length);
  const fallbacks = availableFallbacks.slice(0, neededFallbacks);

  // Place fallbacks first (bottom row behind the frosted CTA) and real uploaded
  // campus startup logos last so they land on the upper, fully visible rows!
  return [...fallbacks, ...uploadedLogos].slice(0, MAX_CUBE_COUNT);
}

export default function Home() {
  const logos = getCubeLogos();
  return <IntroAuthWrapper logos={logos} />;
}
