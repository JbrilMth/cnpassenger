import { notFound } from "next/navigation";

export function generateStaticParams() {
  return [{ slug: ["_cnp_fr_404"] }];
}

export default function FrenchCatchAllNotFoundPage() {
  notFound();
}
