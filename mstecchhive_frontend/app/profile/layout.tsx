/**
 * Layout for public /profile/[empId] pages.
 * Renders a plain light-themed wrapper — no navbar, no footer.
 * Metadata is generated dynamically per-employee via generateMetadata() in page.tsx.
 */
export default function PublicProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f0f2f5',
        colorScheme: 'light',
      }}
      className="light"
    >
      {children}
    </div>
  );
}
