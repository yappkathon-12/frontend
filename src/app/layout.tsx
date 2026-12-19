import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./story.css";

export const metadata: Metadata = {
  title: "Merry Us · 크리스마스 트리 시안",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#fcfaf4",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
