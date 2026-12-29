"use client";

import { PublicErrorView } from "@/components/PublicErrorView";

export default function EnglishErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <PublicErrorView locale="en" onReset={reset} />;
}
