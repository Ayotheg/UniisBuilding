export default function CampusStats({ rank, productCount, totalUpvotes }) {
  const stats = [
    { value: `#${rank}`, label: "Ranked" },
    { value: String(productCount), label: "Products" },
    { value: String(totalUpvotes), label: "Upvotes" },
  ];

  return (
    <div className="grid grid-cols-3 gap-4 sm:flex sm:items-center sm:gap-8">
      {stats.map((stat) => (
        <div key={stat.label} className="space-y-0.5">
          <p className="font-numbers tabular-nums text-[22px] sm:text-[24px] font-bold leading-none text-[#0B0C0E]">
            {stat.value}
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#8C93A3]">
            {stat.label}
          </p>
        </div>
      ))}
    </div>
  );
}
