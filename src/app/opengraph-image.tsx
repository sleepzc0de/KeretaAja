import { ImageResponse } from "next/og";

export const alt = "Jadwal KRL Commuter Line Jabodetabek GAPEKA 2026";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #0c4a6e 100%)",
          color: "#ffffff",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            fontSize: 24,
            fontWeight: 700,
            color: "#38bdf8",
          }}
        >
          <span>GAPEKA 2026 • JABODETABEK</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
            }}
          >
            Jadwal KRL Commuter Line Hari Ini
          </div>
          <div
            style={{
              fontSize: 28,
              color: "#cbd5e1",
              lineHeight: 1.4,
            }}
          >
            Cek jadwal cepat, estimasi berangkat, panduan transit &amp; info live
            kondisi kereta per nomor KA.
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
          {[
            { label: "Lin Cikarang", bg: "#0284c7" },
            { label: "Lin Bogor", bg: "#dc2626" },
            { label: "Lin Rangkasbitung", bg: "#16a34a" },
            { label: "Lin Tangerang", bg: "#92400e" },
            { label: "Lin Tanjung Priok", bg: "#db2777" },
          ].map((line) => (
            <div
              key={line.label}
              style={{
                backgroundColor: line.bg,
                color: "#ffffff",
                padding: "10px 20px",
                borderRadius: "999px",
                fontSize: 20,
                fontWeight: 700,
              }}
            >
              {line.label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}