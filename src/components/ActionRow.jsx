import { DAYS, getRowProgress, createWeekChecks } from '../utils/dataUtils'

export default function ActionRow({ action, onUpdate, onDelete }) {
  const { pct } = getRowProgress(action)
  const isComplete = pct >= 100

  const update = (changes) => {
    onUpdate(action.id, a => ({ ...a, ...changes }))
  }

  const handleFrequencyTypeChange = (type) => {
    const newChecks = type === 'week'
      ? createWeekChecks()
      : new Array(action.frequencyCount).fill(false)
    const newCount = type === 'week' ? Math.min(7, action.frequencyCount) : action.frequencyCount
    update({ frequencyType: type, frequencyCount: newCount, checks: newChecks })
  }

  const handleFrequencyCountChange = (rawVal) => {
    const n = Math.max(1, parseInt(rawVal) || 1)
    if (action.frequencyType === 'week') {
      update({ frequencyCount: Math.min(7, n) })
    } else {
      const prev = Array.isArray(action.checks) ? action.checks : []
      const newChecks = Array.from({ length: n }, (_, i) => prev[i] || false)
      update({ frequencyCount: n, checks: newChecks })
    }
  }

  const handleWeekCheck = (dayKey, checked) => {
    update({ checks: { ...action.checks, [dayKey]: checked } })
  }

  const handleCountCheck = (index, checked) => {
    const newChecks = [...(Array.isArray(action.checks) ? action.checks : [])]
    newChecks[index] = checked
    update({ checks: newChecks })
  }

  return (
    <tr className="border-b border-gray-100 hover:bg-purple-50/30 transition-colors group">
      {/* 關鍵行動 */}
      <td className="px-2 py-2 border-r border-gray-100">
        <input
          type="text"
          value={action.action}
          onChange={e => update({ action: e.target.value })}
          placeholder="填寫行動…"
          className="w-full bg-transparent outline-none text-gray-800 placeholder-gray-300 text-xs leading-relaxed"
        />
      </td>

      {/* 頻率 */}
      <td className="px-2 py-2 border-r border-gray-100">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1">
            <input
              type="number"
              min="1"
              max={action.frequencyType === 'week' ? 7 : 999}
              value={action.frequencyCount}
              onChange={e => handleFrequencyCountChange(e.target.value)}
              className="w-9 text-center text-xs border border-gray-200 rounded px-1 py-0.5 outline-none focus:border-purple-400 transition-colors"
            />
            <select
              value={action.frequencyType}
              onChange={e => handleFrequencyTypeChange(e.target.value)}
              className="text-xs border border-gray-200 rounded px-1 py-0.5 outline-none focus:border-purple-400 bg-white transition-colors cursor-pointer"
            >
              <option value="week">次／週</option>
              <option value="count">次數</option>
            </select>
          </div>
          <span className={`text-xs px-1.5 py-0.5 rounded-full w-fit font-medium ${
            action.frequencyType === 'week'
              ? 'bg-pink-100 text-pink-600'
              : 'bg-amber-100 text-amber-600'
          }`}>
            {action.frequencyType === 'week'
              ? `${action.frequencyCount} Times`
              : `${action.frequencyCount} 次`}
          </span>
        </div>
      </td>

      {/* 打卡區 */}
      {action.frequencyType === 'week' ? (
        DAYS.map(d => (
          <td key={d.key} className="px-1 py-2 text-center border-r border-gray-100">
            <input
              type="checkbox"
              checked={action.checks[d.key] || false}
              onChange={e => handleWeekCheck(d.key, e.target.checked)}
              className="w-4 h-4 accent-purple-600 cursor-pointer"
            />
          </td>
        ))
      ) : (
        <td colSpan={7} className="px-3 py-2 border-r border-gray-100">
          <div className="flex flex-wrap gap-2">
            {Array.isArray(action.checks) && action.checks.map((checked, i) => (
              <input
                key={i}
                type="checkbox"
                checked={checked || false}
                onChange={e => handleCountCheck(i, e.target.checked)}
                className="w-4 h-4 accent-purple-600 cursor-pointer"
              />
            ))}
          </div>
        </td>
      )}

      {/* 完成度 */}
      <td className="px-2 py-2 text-center border-r border-gray-100 whitespace-nowrap">
        {isComplete ? (
          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full">
            ✓ Complete
          </span>
        ) : (
          <span className="text-xs text-gray-500 font-medium">{pct}%</span>
        )}
      </td>

      {/* 刪除 */}
      <td className="px-2 py-2 text-center">
        <button
          onClick={() => onDelete(action.id)}
          className="text-gray-200 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
          title="刪除此行"
        >
          ✕
        </button>
      </td>
    </tr>
  )
}
