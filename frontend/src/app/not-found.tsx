import Link from "next/link";
import { btn } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl pb-16 pt-16 text-center">
      <p className="font-serif text-6xl">JACKAL</p>
      <h1 className="mt-4 font-serif text-3xl">This page could not be found</h1>
      <p className="mt-3 text-charcoal/70">
        The perfume or page may have moved. The shop is still here.
      </p>
      <Link href="/" className={`${btn} mt-7`}>Shop perfumes</Link>
    </div>
  );
}
