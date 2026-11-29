import type { ReactNode } from "react";
import styles from "./bigchill.module.css";
export const metadata = {
  title: "bigchill — Urban Air Quality Assistant",
  description:
    "Assistant for families and school communities in Delhi, Kolkata, and Bengaluru. Suggests low-emission daily routines, indoor air-quality actions, and sustainable alternatives, and explains the direct impact of each choice.",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={styles.body}>{children}</body>
    </html>
  );
}
