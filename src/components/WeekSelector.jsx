export default function WeekSelector({ currentWeek, onChange, onAddStudent }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex gap-1.5 flex-wrap">
        {Array.from({ length: 12 }, (_, i) => i + 1).map(week => (
          <button
            key={week}
            onClick={() => onChange(week)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              currentWeek === week
                ? 'bg-brand-tan-base text-white shadow-sm shadow-brand-tan-light'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-brand-tan-base hover:text-brand-tan-base'
            }`}
          >
            Week {week}
          </button>
        ))}
      </div>
      <button
        onClick={onAddStudent}
        className="flex-shrink-0 bg-brand-tan-base text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-tan-dark active:bg-brand-tan-darker transition-colors flex items-center gap-1 shadow-sm"
      >
        ＋ 新增學員
      </button>
    </div>
  )
}
