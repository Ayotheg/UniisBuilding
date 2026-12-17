import { CATEGORY_ICONS } from "@/lib/icons";
import { Wrench } from "@phosphor-icons/react/dist/ssr";

/**
 * Product logo tile:
 * - Real product logos render cleanly with `object-contain` on `#FFFFFF` (or `#0B0C0E` for white marks).
 * - Fallback category tiles use a unified recessed `#EFEFF2` surface + `#3F4450` Phosphor icon (no rainbow tiles).
 */
export default function LogoTile({
  logo = null,
  name = "",
  category = "utilities",
  darkLogoWell = false,
  size = "md", // "sm" | "md" | "lg"
  className = "",
}) {
  const Icon = CATEGORY_ICONS[category] || Wrench;

  const sizeClasses = {
    sm: "h-7 w-7 rounded-lg",
    md: "h-10 w-10 rounded-xl",
    lg: "h-12 w-12 rounded-xl",
  }[size];

  const iconSizes = {
    sm: 15,
    md: 20,
    lg: 22,
  }[size];

  if (logo) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden border border-[#E8E8EC] p-1.5 ${sizeClasses} ${className}`}
        style={{ backgroundColor: darkLogoWell ? "#0B0C0E" : "#FFFFFF" }}
      >
        <img
          src={logo}
          alt={name}
          className="h-full w-full object-contain"
          loading="lazy"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-[#EFEFF2] text-[#3F4450] ${sizeClasses} ${className}`}
      aria-hidden="true"
    >
      <Icon size={iconSizes} weight="regular" />
    </span>
  );
}
