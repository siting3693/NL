"use client";

export default function ErrorPage({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center px-6">
      <section
        role="alert"
        className="w-full rounded-[18px] border border-error/30 bg-surface p-8"
      >
        <h1 className="text-3xl font-bold text-dark">Something went wrong</h1>
        <p className="mt-3 text-dark/75">
          NL BizFlow could not complete this request. Please try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 rounded-[12px] border border-dark/10 bg-primary px-5 py-3 font-semibold text-dark"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
