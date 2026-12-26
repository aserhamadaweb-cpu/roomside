interface RoomsideLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "h-9 w-9",
  md: "h-10 w-10",
  lg: "h-12 w-12",
};

/**
 * Roomside Brand Mark:
 * Clean, timeless geometric stethoscope mark on deep surgical teal.
 */
export function RoomsideLogo({ size = "md", className = "" }: RoomsideLogoProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${SIZE_MAP[size]} shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Solid deep surgical-teal rounded mark */}
      <rect x="2" y="2" width="44" height="44" rx="13" fill="#0d544e" />

      {/* Stethoscope ear-tips */}
      <path
        d="M14.5 11.5H12.8C12.3582 11.5 12 11.8582 12 12.3V19.2C12 23.066 15.134 26.2 19 26.2C22.866 26.2 26 23.066 26 19.2V12.3C26 11.8582 25.6418 11.5 25.2 11.5H23.5"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Continuous stethoscope tubing sweeping to chest-piece */}
      <path
        d="M19 26.2V29.5C19 33.6421 22.3579 37 26.5 37C30.6421 37 34 33.6421 34 29.5V26.2"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Stethoscope diaphragm chest-piece */}
      <circle
        cx="34"
        cy="22"
        r="4.2"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        fill="#0d544e"
      />
      <circle cx="34" cy="22" r="1.5" fill="#5eead4" />
    </svg>
  );
}
