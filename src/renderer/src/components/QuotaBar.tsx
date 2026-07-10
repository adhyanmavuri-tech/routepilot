function QuotaBar({ limit, remaining }: { limit: number; remaining: number }): JSX.Element {
  const remainingPercent = Math.min(100, Math.max(0, (remaining / limit) * 100))
  const color =
    remainingPercent < 10 ? 'bg-red-500' : remainingPercent < 30 ? 'bg-amber-500' : 'bg-emerald-500'

  return (
    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
      <div
        className={`h-full ${color} transition-all`}
        style={{ width: `${remainingPercent}%` }}
      />
    </div>
  )
}

export default QuotaBar
