export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-10 sm:px-8">
      <header className="flex items-center justify-between">
        <p className="font-serif text-3xl tracking-wide">Deep</p>
        <p className="text-xs uppercase tracking-[0.3em] text-earth">Fragrances</p>
      </header>

      <section className="flex flex-1 flex-col items-start justify-center py-16">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-earth">
          Egypt · Cash on Delivery
        </p>
        <h1 className="max-w-2xl font-serif text-5xl leading-tight sm:text-6xl">
          Fragrance with depth, coming soon.
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-charcoal/80">
          The DEEP shop is being built. Perfumes, bundles and offers will
          appear here once real products and photos are ready.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <span className="rounded-full bg-charcoal px-5 py-3 text-sm font-semibold text-ivory">
            Shop coming soon
          </span>
          <span className="rounded-full border border-sand bg-stone px-5 py-3 text-sm font-semibold">
            50ml · EGP
          </span>
        </div>
      </section>

      <footer className="border-t border-sand/60 pt-5 text-sm text-charcoal/70">
        DEEP — scaffold build. No products are listed yet.
      </footer>
    </main>
  );
}
