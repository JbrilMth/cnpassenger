"use client";

import { PublicErrorView } from "@/components/PublicErrorView";

export default function FrenchErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <PublicErrorView locale="fr" onReset={reset} />;
}
