const WEEKS = Array.from({ length: 12 }, (_, i) => i + 1)

function fmtNum(v) {
  if (v === null || v === undefined) return '—'
  return String(parseFloat(v.toFixed(2)))
}

export default function WeeklyScoreTable({ scores, tableHeaderClass = 'bg-purple-50/60' }) {
  // Cumulative average: only include weeks with non-null scores
  let sum = 0
  let count = 0
  const avgs = {}
  for (let w = 1; w <= 12; w++) {
    const s = scores[w]
    if (s !== null && s !== undefined) {
      sum += s
      count++
      avgs[w] = sum / count
    } else {
      avgs[w] = null
    }
  }

  // Last week that has an average (for orange highlight)
  const lastWeekWithAvg = [...WEEKS].reverse().find(w => avgs[w] !== null) ?? null

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse" style={{ minWidth: '700px' }}>
          <thead>
            <tr className={`${tableHeaderClass} text-gray-500`}>
              <th className="px-3 py-2.5 text-left font-medium border-b border-r border-gray-100 w-32">週數</th>
              {WEEKS.map(w => (
                <th key={w} className="px-1 py-2.5 text-center font-medium border-b border-r border-gray-100">{w}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-gray-100">
              <td className="px-3 py-2.5 border-r border-gray-100 text-gray-600 font-medium whitespace-nowrap">每週執行分數</td>
              {WEEKS.map(w => (
                <td key={w} className={`px-1 py-2.5 text-center border-r border-gray-100 ${
                  scores[w] !== null && scores[w] !== undefined
                    ? 'text-gray-800 font-medium'
                    : 'text-gray-300'
                }`}>
                  {fmtNum(scores[w])}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-3 py-2.5 border-r border-gray-100 text-gray-600 font-medium whitespace-nowrap">執行平均分數</td>
              {WEEKS.map(w => (
                <td key={w} className={`px-1 py-2.5 text-center border-r border-gray-100 font-medium ${
                  avgs[w] === null
                    ? 'text-gray-300'
                    : w === lastWeekWithAvg
                    ? 'text-orange-500'
                    : 'text-gray-700'
                }`}>
                  {fmtNum(avgs[w])}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
