import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CNPassengers",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function PrivateAdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
