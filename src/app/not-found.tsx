export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center px-6">
      <section className="w-full rounded-[18px] border border-border bg-surface p-8">
        <p className="text-sm font-semibold text-error">404</p>
        <h1 className="mt-2 text-3xl font-bold text-dark">Page not found</h1>
        <p className="mt-3 text-dark/75">
          The requested NL BizFlow page does not exist.
        </p>
      </section>
    </main>
  );
}
