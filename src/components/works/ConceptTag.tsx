/* Temporary label so the three work concepts are easy to tell apart during review. */
export default function ConceptTag({ n, name }: { n: number; name: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-primary/80">
      <span className="w-1.5 h-1.5 rounded-full bg-[#c2402f]" />
      Concept {n} of 3 · {name}
    </div>
  )
}
