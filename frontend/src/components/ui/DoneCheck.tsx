/** علامة الإنجاز على المهمة. draw: ترسم نفسها لحظة الإنجاز. */
export function DoneCheck({ draw = false }: { draw?: boolean }) {
  return (
    <svg className={`done-check${draw ? ' draw' : ''}`} width="18" height="18" viewBox="0 0 24 24" role="img" aria-label="مكتملة">
      <circle cx="12" cy="12" r="11" />
      <path d="M7 12.5l3.4 3.4L17 9" pathLength={1} />
    </svg>
  )
}
