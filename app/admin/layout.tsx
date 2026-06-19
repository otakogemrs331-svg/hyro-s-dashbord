import AdminSidebar from '@/components/admin/admin-sidebar';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-midnight">
      <AdminSidebar />
      <div className="md:pl-72 flex flex-col min-h-screen">
        <main className="flex-1 px-4 sm:px-8 py-8 sm:py-10">{children}</main>
        <footer className="px-4 sm:px-8 py-6 border-t border-gold-subtle">
          <p className="text-[10px] uppercase tracking-[0.3em] text-cream-muted">
            Antigravity Atelier · Control Room v1.0
          </p>
        </footer>
      </div>
    </div>
  );
}
