export default function Pill({
  children,
  dotColor = null,
  active = false,
  className = "",
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors duration-150 ${
        active
          ? "bg-[#0B0C0E] text-white"
          : "bg-[#EFEFF2] text-[#3F4450]"
      } ${className}`}
    >
      {dotColor && (
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
