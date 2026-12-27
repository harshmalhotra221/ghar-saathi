function App() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 sm:px-8 sm:py-10">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="grid size-11 place-items-center rounded-2xl bg-emerald-700 text-lg font-bold text-white shadow-sm"
          >
            G
          </div>
          <span className="text-lg font-semibold tracking-tight text-slate-950 dark:text-white">
            Ghar Saathi
          </span>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
          Offline-first
        </span>
      </header>

      <section className="mt-14 grid flex-1 content-start gap-10 sm:mt-20 sm:grid-cols-[1.15fr_0.85fr] sm:items-center">
        <div className="max-w-2xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
            A calmer way to run your home
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-6xl dark:text-white">
            Ghar Saathi
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600 dark:text-slate-300">
            One clear record for helper attendance, daily quantities, and bills
            your household can understand together.
          </p>
          <p className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800">
            <span aria-hidden="true" className="size-2 rounded-full bg-emerald-500" />
            Designed for one household, on one phone
          </p>
        </div>

        <div className="grid gap-4">
          <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
              Attendance
            </p>
            <h2 className="mt-3 text-xl font-semibold text-slate-950 dark:text-white">
              Days, half days, and advances
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Keep a simple record of the work and the amount due.
            </p>
          </article>
          <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">
              Daily quantities
            </p>
            <h2 className="mt-3 text-xl font-semibold text-slate-950 dark:text-white">
              Milk, newspaper, and more
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              See each day's quantity, rate, and monthly total in one place.
            </p>
          </article>
        </div>
      </section>

      <footer className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>One record both sides can check.</span>
        <span>Made for an Indian home · INR</span>
      </footer>
    </main>
  )
}

export default App
