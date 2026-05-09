import { useState, useEffect } from 'react'
import * as db from '../lib/db'
import { DAYS, getRowProgress, getCardScore, weekHasStarted } from '../utils/dataUtils'
import WeeklyScoreTable from './WeeklyScoreTable'

function WeekCard({ week, actions }) {
  const score = getCardScore(actions)

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-4 py-2.5 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
        <span className="text-sm font-semibold text-gray-700">第 {week} 週</span>
        {score !== null && (
          <span className="text-sm font-bold text-purple-700">{score} 分</span>
        )}
      </div>

      {actions.length === 0 ? (
        <div className="px-4 py-5 text-center text-gray-300 text-xs">尚無資料</div>
      ) : (
        <div>
          {(() => {
            const goalGroups = []
            const goalMap = new Map()
            actions.forEach(action => {
              const key = action.goal || ''
              if (!goalMap.has(key)) {
                const group = { goal: key, actions: [] }
                goalMap.set(key, group)
                goalGroups.push(group)
              }
              goalMap.get(key).actions.push(action)
            })
            return goalGroups.map((group, gi) => (
              <div key={gi} className={gi > 0 ? 'border-t border-gray-100' : ''}>
                {group.goal && (
                  <div className="px-4 py-2 bg-gray-50/50">
                    <span className="text-xs text-gray-400 mr-2">目標</span>
                    <span className="text-sm font-semibold text-gray-700">{group.goal}</span>
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse" style={{ minWidth: '500px' }}>
                    <thead>
                      <tr className="bg-gray-50 text-gray-400 uppercase tracking-wide">
                        <th className="px-3 py-2 text-left font-medium border-b border-r border-gray-100" style={{ minWidth: '120px' }}>關鍵行動</th>
                        <th className="px-3 py-2 text-left font-medium border-b border-r border-gray-100 w-24">頻率</th>
                        {DAYS.map(d => (
                          <th key={d.key} className="px-1 py-2 text-center font-medium border-b border-r border-gray-100 w-8">{d.label}</th>
                        ))}
                        <th className="px-2 py-2 text-center font-medium border-b border-gray-100 w-20">完成度</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.actions.map(action => {
                        const { pct } = getRowProgress(action)
                        const isComplete = pct >= 100
                        return (
                          <tr key={action.id} className="border-b border-gray-100">
                            <td className="px-2 py-2 border-r border-gray-100 text-gray-700">{action.action || '—'}</td>
                            <td className="px-2 py-2 border-r border-gray-100">
                              <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                                action.frequencyType === 'week'
                                  ? 'bg-pink-100 text-pink-600'
                                  : 'bg-amber-100 text-amber-600'
                              }`}>
                                {action.frequencyType === 'week'
                                  ? `${action.frequencyCount} Times`
                                  : `${action.frequencyCount} 次`}
                              </span>
                            </td>
                            {action.frequencyType === 'week' ? (
                              DAYS.map(d => (
                                <td key={d.key} className="px-1 py-2 text-center border-r border-gray-100">
                                  <input type="checkbox" checked={action.checks[d.key] || false} onChange={() => {}} disabled className="w-4 h-4 accent-purple-600 cursor-default" />
                                </td>
                              ))
                            ) : (
                              <td colSpan={7} className="px-3 py-2 border-r border-gray-100">
                                <div className="flex flex-wrap gap-2">
                                  {Array.isArray(action.checks) && action.checks.map((checked, i) => (
                                    <input key={i} type="checkbox" checked={checked || false} onChange={() => {}} disabled className="w-4 h-4 accent-purple-600 cursor-default" />
                                  ))}
                                </div>
                              </td>
                            )}
                            <td className="px-2 py-2 text-center whitespace-nowrap">
                              {isComplete ? (
                                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full">✓ Complete</span>
                              ) : (
                                <span className="text-xs text-gray-500 font-medium">{pct}%</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          })()}
        </div>
      )}
    </div>
  )
}

export default function StudentProfilePage({ studentId, studentName, onBack }) {
  const [weeks, setWeeks] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    db.loadStudentAllWeeks(studentId)
      .then(data => { setWeeks(data.weeks); setLoading(false) })
      .catch(err => { console.error('載入學員資料失敗:', err); setLoading(false) })
  }, [studentId])

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10 flex items-center gap-4">
        <button
          onClick={onBack}
          className="text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          ← 返回
        </button>
        <h1 className="text-lg font-bold text-gray-900 tracking-tight">{studentName} 的打卡記錄</h1>
      </div>

      <div className="max-w-screen-2xl mx-auto px-6 py-5 space-y-4">
        {loading ? (
          <div className="text-center text-gray-400 py-20 text-sm">載入中…</div>
        ) : (
          <>
            <WeeklyScoreTable scores={Object.fromEntries(
              Array.from({ length: 12 }, (_, i) => {
                const w = i + 1
                const actions = weeks[w]
                return [w, actions?.length && weekHasStarted(actions) ? getCardScore(actions) : null]
              })
            )} />
            {Array.from({ length: 12 }, (_, i) => i + 1).map(week => (
              <WeekCard key={week} week={week} actions={weeks[week] || []} />
            ))}
          </>
        )}
      </div>
    </div>
  )
}
