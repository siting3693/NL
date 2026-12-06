export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center px-6 py-16 sm:px-10">
      <section className="w-full rounded-[18px] border border-border bg-surface p-6 shadow-sm sm:p-10">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-success">
          Foundation ready
        </p>
        <h1 className="max-w-2xl text-4xl font-bold leading-tight text-dark sm:text-5xl">
          NL BizFlow
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-dark/75">
          The application foundation is running. Product features will be added in
          later phases.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 text-sm">
          <span className="rounded-[12px] border border-border bg-light-grey px-4 py-2.5">
            Next.js
          </span>
          <span className="rounded-[12px] border border-border bg-light-grey px-4 py-2.5">
            TypeScript
          </span>
          <span className="rounded-[12px] border border-border bg-light-grey px-4 py-2.5">
            Firebase prepared
          </span>
        </div>
      </section>
    </main>
  );
}
