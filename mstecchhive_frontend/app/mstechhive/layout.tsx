import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin - MSTechHive",
  robots: "noindex, nofollow",
};

export default function MSTechHiveLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

