// ResultList.tsx: a two-column list of "label: value" rows.
// Built with <dl> (description list), the HTML element meant for exactly this.

export interface ResultRow {
  label: string
  value: string
  note?: string // small grey text under the value
}

export function ResultList({ rows }: { rows: ResultRow[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
      {rows.map((row) => (
        // HTML allows a <div> around each <dt>/<dd> pair. "contents" makes the
        // div invisible to the grid layout, so dt and dd still become two columns.
        <div key={row.label} className="contents">
          <dt className="text-slate-500">{row.label}</dt>
          <dd className="font-mono break-all">
            {row.value}
            {row.note && <span className="block font-sans text-xs text-slate-500">{row.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
