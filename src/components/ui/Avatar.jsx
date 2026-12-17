export default function Avatar({
  initials = "UB",
  bg = "#181A1F",
  size = "md", // "sm" | "md" | "lg"
  className = "",
}) {
  const sizes = {
    sm: "h-8 w-8 rounded-full text-[12px]",
    md: "h-14 w-14 rounded-2xl text-[16px]",
    lg: "h-[72px] w-[72px] rounded-2xl text-[20px]",
  }[size];

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-title font-bold tracking-[-0.02em] text-white select-none ${sizes} ${className}`}
      style={{ backgroundColor: bg }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
