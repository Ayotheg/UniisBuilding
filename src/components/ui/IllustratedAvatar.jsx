/**
 * Crisp, flat illustrated SVG avatars for UniBuilds users (no real photos).
 * Each preset uses calm editorial tones that fit the monochrome-first UI.
 */
export const AVATAR_PRESETS = [
  {
    id: "futa-hoodie",
    label: "Cobalt Hoodie",
    bg: "#E0E7FF",
    skin: "#8D5524",
    hair: "#111214",
    shirt: "#1D4ED8",
    glasses: true,
    hairStyle: "short",
  },
  {
    id: "emerald-crew",
    label: "Emerald Crew",
    bg: "#D1FAE5",
    skin: "#6B3E26",
    hair: "#0B0C0E",
    shirt: "#059669",
    glasses: false,
    hairStyle: "afro",
  },
  {
    id: "slate-tee",
    label: "Slate Minimal",
    bg: "#E5E7EB",
    skin: "#A66A3E",
    hair: "#181A1F",
    shirt: "#181A1F",
    glasses: true,
    hairStyle: "locs",
  },
  {
    id: "amber-cap",
    label: "Amber Studio",
    bg: "#FEF3C7",
    skin: "#7C4728",
    hair: "#111214",
    shirt: "#B45309",
    glasses: false,
    hairStyle: "cap",
  },
  {
    id: "violet-knit",
    label: "Violet Knit",
    bg: "#EDE9FE",
    skin: "#9C5F36",
    hair: "#111214",
    shirt: "#6D28D9",
    glasses: true,
    hairStyle: "bun",
  },
  {
    id: "rose-jacket",
    label: "Crimson Collar",
    bg: "#FFE4E6",
    skin: "#5C3317",
    hair: "#0B0C0E",
    shirt: "#BE123C",
    glasses: false,
    hairStyle: "short",
  },
];

export function getAvatarPresetId(seed = "") {
  if (!seed) return AVATAR_PRESETS[0].id;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PRESETS[hash % AVATAR_PRESETS.length].id;
}

export default function IllustratedAvatar({
  presetId = "futa-hoodie",
  size = "md", // "sm" | "md" | "lg"
  showOnlineDot = false,
  className = "",
}) {
  const preset =
    AVATAR_PRESETS.find((p) => p.id === presetId) || AVATAR_PRESETS[0];

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-12 w-12",
    lg: "h-14 w-14",
  }[size];

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${sizeClasses} ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        className="h-full w-full overflow-hidden rounded-full ring-1 ring-black/[0.06]"
        aria-hidden="true"
      >
        <rect width="64" height="64" fill={preset.bg} />

        {/* Shoulders / Shirt */}
        <path
          d="M11 64C12 51 20 45 32 45C44 45 52 51 53 64H11Z"
          fill={preset.shirt}
        />
        {/* Collar accent */}
        <path
          d="M25 46L32 52L39 46"
          fill="none"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Neck */}
        <rect x="27" y="38" width="10" height="9" rx="4" fill={preset.skin} />

        {/* Hair Back (afro / bun / locs) */}
        {preset.hairStyle === "afro" && (
          <circle cx="32" cy="24" r="15" fill={preset.hair} />
        )}
        {preset.hairStyle === "bun" && (
          <>
            <circle cx="32" cy="11" r="6" fill={preset.hair} />
            <circle cx="32" cy="24" r="13" fill={preset.hair} />
          </>
        )}
        {preset.hairStyle === "locs" && (
          <rect x="18" y="14" width="28" height="24" rx="11" fill={preset.hair} />
        )}

        {/* Ears */}
        <circle cx="20.5" cy="28" r="2.6" fill={preset.skin} />
        <circle cx="43.5" cy="28" r="2.6" fill={preset.skin} />

        {/* Head */}
        <rect x="21" y="16" width="22" height="25" rx="11" fill={preset.skin} />

        {/* Hair Front / Cap */}
        {preset.hairStyle === "short" && (
          <path
            d="M21 25C21 17 25.5 14 32 14C38.5 14 43 17 43 25C41 21 37 19.5 32 19.5C27 19.5 23 21 21 25Z"
            fill={preset.hair}
          />
        )}
        {preset.hairStyle === "cap" && (
          <>
            <path
              d="M20 22C20 15.5 25 12 32 12C39 12 44 15.5 44 22H20Z"
              fill={preset.shirt}
            />
            <rect x="19" y="20" width="28" height="3.2" rx="1.6" fill="#0B0C0E" />
          </>
        )}

        {/* Eyes */}
        <circle cx="27.5" cy="27.5" r="1.5" fill="#0B0C0E" />
        <circle cx="36.5" cy="27.5" r="1.5" fill="#0B0C0E" />

        {/* Glasses */}
        {preset.glasses && (
          <g stroke="#0B0C0E" strokeWidth="1.4" fill="none">
            <rect x="23.5" y="24.8" width="7.4" height="5.4" rx="2.2" />
            <rect x="33.1" y="24.8" width="7.4" height="5.4" rx="2.2" />
            <line x1="30.9" y1="27.3" x2="33.1" y2="27.3" />
          </g>
        )}

        {/* Smile */}
        <path
          d="M28.5 33.8C29.8 35.4 34.2 35.4 35.5 33.8"
          fill="none"
          stroke="#0B0C0E"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      {showOnlineDot && (
        <span
          aria-hidden="true"
          className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-[#059669] ring-2 ring-white"
        />
      )}
    </span>
  );
}
