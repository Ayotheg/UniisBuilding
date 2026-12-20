import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0B0C0E",
          borderRadius: 40,
        }}
      >
        <svg
          width="180"
          height="180"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M17 17H26V35.5C26 39.09 28.91 42 32.5 42C36.09 42 39 39.09 39 35.5V29H48V35.5C48 44.06 41.06 51 32.5 51C23.94 51 17 44.06 17 35.5V17Z"
            fill="#FFFFFF"
          />
          <rect x="39" y="14" width="11" height="11" rx="3" fill="#2563EB" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
