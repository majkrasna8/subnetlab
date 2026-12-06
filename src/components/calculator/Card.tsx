// Card.tsx: small layout helpers for the Calculator page.
import type { ReactNode } from 'react'

/** A white box with a heading. */
export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

/** A light-blue box for extra information. */
export function Note({ children }: { children: ReactNode }) {
  return <p className="mt-4 rounded-md bg-sky-50 p-3 text-sm text-sky-900">{children}</p>
}

/** Red text for an error message. role="alert" makes screen readers announce it. */
export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-2 text-sm text-red-700">
      {children}
    </p>
  )
}
