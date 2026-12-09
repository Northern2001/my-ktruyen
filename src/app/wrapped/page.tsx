import type { Metadata } from "next";
import { Wrapped } from "../../components/wrapped/Wrapped";

export const metadata: Metadata = {
  title: "Wrapped 2026 / MKT",
  description: "Một năm 2026 của Bắc & Truyền, kể lại theo từng trang.",
};

export default function Page() {
  return <Wrapped />;
}
