export function PlatformWordmark({
  label = "FutureFunded",
  className = "",
  markClassName = "",
  compact = false
}) {
  return (
    <span
      className={className ? `ff-wordmark ${className}` : "ff-wordmark"}
      data-ff-wordmark={compact ? "compact" : "full"}
    >
      <svg
        width={compact ? 24 : 32}
        height={compact ? 21 : 28}
        viewBox="0 0 100 75"
        aria-hidden="true"
        className={markClassName || undefined}
      >
        <path fill="currentColor" d="M47 1 9 18Q2 21 2 29V74H23V49L43 42V29L23 36V30L47 19Z" />
        <path fill="#9775D2" d="M53 1 91 18Q98 21 98 29V74H77V49L57 42V29L77 36V30L53 19Z" />
      </svg>
      <span>{label}</span>
    </span>
  );
}

export default PlatformWordmark;

