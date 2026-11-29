import type { ReactNode } from "react";
export const metadata = {
  title: "bigchill",
  description: "Plan daily routines around urban air quality.",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
