import { useState, useEffect } from 'react'
import { getCardScore, weekHasStarted, DAYS } from '../utils/dataUtils'
import { STUDENT_THEMES } from '../utils/themes'
import ActionRow from './ActionRow'
import WeeklyScoreTable from './WeeklyScoreTable'
import * as db from '../lib/db'

export default function StudentCard({ student, currentWeek, onUpdate, onDelete, onViewProfile, themeIndex = 0 }) {
  const theme = STUDENT_THEMES[themeIndex % STUDENT_THEMES.length]
  const weekKey = String(currentWeek)
  const weekData = student.weeks[weekKey] || { actions: [] }
  const actions = weekData.actions
  const score = getCardScore(actions)

  const [scoreSummary, setScoreSummary] = useState({})

  useEffect(() => {
    db.loadStudentScoreSummary(student.id)
      .then(setScoreSummary)
      .catch(console.error)
  }, [student.id])

  const currentWeekScore = actions.length && weekHasStarted(actions) ? score : null
  const displayScores = { ...scoreSummary, [currentWeek]: currentWeekScore }

  const mutateWeek = (updater) => {
    onUpdate(student.id, s => {
      const current = s.weeks[weekKey] || { actions: [] }
      return { ...s, weeks: { ...s.weeks, [weekKey]: updater(current) } }
    })
  }

  const handleNameChange = (name) => {
    onUpdate(student.id, s => ({ ...s, name }))
    db.updateStudentName(student.id, name).catch(console.error)
  }

  const handleDeadlineChange = (deadline) => {
    onUpdate(student.id, s => ({ ...s, deadline }))
    db.updateStudentDeadline(student.id, deadline).catch(console.error)
  }

  const addGoal = async () => {
    try {
      const newAction = await db.createAction(student.id, currentWeek, '新目標')
      mutateWeek(w => ({ ...w, actions: [...w.actions, newAction] }))
    } catch (err) {
      console.error('新增目標失敗:', err)
    }
  }

  const addActionToGoal = async (goalText) => {
    try {
      const newAction = await db.createAction(student.id, currentWeek, goalText)
      mutateWeek(w => ({ ...w, actions: [...w.actions, newAction] }))
    } catch (err) {
      console.error('新增行動失敗:', err)
    }
  }

  const updateAction = (actionId, updater) => {
    mutateWeek(w => ({
      ...w,
      actions: w.actions.map(a => {
        if (a.id !== actionId) return a
        const updated = updater(a)
        db.syncActionToDb(actionId, a, updated)
        return updated
      }),
    }))
  }

  const handleGoalChange = (actionIds, newGoal) => {
    mutateWeek(w => ({
      ...w,
      actions: w.actions.map(a => {
        if (!actionIds.includes(a.id)) return a
        const updated = { ...a, goal: newGoal }
        db.syncActionToDb(a.id, a, updated)
        return updated
      }),
    }))
  }

  const deleteAction = async (actionId) => {
    try {
      await db.deleteAction(actionId)
      mutateWeek(w => ({ ...w, actions: w.actions.filter(a => a.id !== actionId) }))
    } catch (err) {
      console.error('刪除行動失敗:', err)
    }
  }

  // Group actions by goal text, preserving order of first appearance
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

  const deadlineInputVal = student.deadline ? student.deadline.replace(/\//g, '-') : ''

  return (
    <div className="space-y-2">
      <div className={`bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden border-l-4 ${theme.leftBorder}`}>
        {/* Header */}
        <div className={`px-4 py-3 border-b border-gray-100 flex items-center gap-3 flex-wrap ${theme.headerBg}`}>
          <div className={`w-2 h-2 rounded-full ${theme.dot} flex-shrink-0`} />
          <input
            type="text"
            value={student.name}
            onChange={e => handleNameChange(e.target.value)}
            className={`flex-1 text-sm font-semibold text-gray-900 bg-transparent outline-none border-b border-transparent ${theme.inputFocus} transition-colors py-0.5`}
            style={{ minWidth: '80px' }}
            placeholder="學員姓名"
          />
          <div className="flex items-center gap-1 flex-shrink-0">
            <span className="text-xs text-gray-400">期限</span>
            <input
              type="date"
              value={deadlineInputVal}
              onChange={e => handleDeadlineChange(e.target.value.replace(/-/g, '/'))}
              className="text-xs border border-gray-200 rounded px-1.5 py-0.5 outline-none focus:border-purple-400 transition-colors"
            />
          </div>
          {currentWeekScore !== null && (
            <div className={`flex-shrink-0 text-sm font-bold ${theme.scoreText}`}>
              {currentWeekScore} 分
            </div>
          )}
          <button
            onClick={() => onViewProfile(student.id, student.name)}
            className={`text-xs ${theme.viewBtn} transition-colors flex-shrink-0`}
          >
            查看記錄
          </button>
          <button
            onClick={() => {
              if (window.confirm(`確定要刪除學員「${student.name}」嗎？`)) {
                onDelete(student.id)
              }
            }}
            className="text-xs text-gray-300 hover:text-red-400 transition-colors flex-shrink-0"
          >
            刪除學員
          </button>
        </div>

        {/* Goal groups */}
        {goalGroups.length === 0 ? (
          <div className="px-4 py-10 text-center text-gray-300 text-xs">尚未新增目標與關鍵行動</div>
        ) : (
          goalGroups.map((group, gi) => {
            const actionIds = group.actions.map(a => a.id)
            return (
              <div key={gi} className={gi > 0 ? 'border-t border-gray-100' : ''}>
                {/* Goal heading */}
                <div className={`px-4 py-2 flex items-center gap-2 ${theme.headerBg}`}>
                  <span className="text-xs text-gray-400 flex-shrink-0">目標</span>
                  <input
                    type="text"
                    value={group.goal}
                    onChange={e => handleGoalChange(actionIds, e.target.value)}
                    placeholder="填寫 12 週目標…"
                    className="flex-1 text-sm font-semibold text-gray-800 bg-transparent outline-none border-b border-gray-200 focus:border-purple-400 transition-colors py-0.5"
                  />
                </div>

                {/* Actions table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse" style={{ minWidth: '560px' }}>
                    <thead>
                      <tr className="bg-gray-50 text-gray-400 uppercase tracking-wide">
                        <th className="px-3 py-2 text-left font-medium border-b border-r border-gray-100" style={{ minWidth: '150px' }}>關鍵行動</th>
                        <th className="px-3 py-2 text-left font-medium border-b border-r border-gray-100 w-32">頻率</th>
                        {DAYS.map(d => (
                          <th key={d.key} className="px-1 py-2 text-center font-medium border-b border-r border-gray-100 w-8">{d.label}</th>
                        ))}
                        <th className="px-2 py-2 text-center font-medium border-b border-r border-gray-100 w-20">完成度</th>
                        <th className="px-2 py-2 border-b border-gray-100 w-8" />
                      </tr>
                    </thead>
                    <tbody>
                      {group.actions.map(action => (
                        <ActionRow
                          key={action.id}
                          action={action}
                          onUpdate={updateAction}
                          onDelete={deleteAction}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Add action under this goal */}
                <div className="px-4 py-2 border-t border-gray-50">
                  <button
                    onClick={() => addActionToGoal(group.goal)}
                    className={`text-xs ${theme.addBtn} font-medium transition-colors flex items-center gap-0.5`}
                  >
                    ＋ 新增關鍵行動
                  </button>
                </div>
              </div>
            )
          })
        )}

        {/* Footer: add goal */}
        <div className="px-4 py-2.5 border-t border-gray-100">
          <button
            onClick={addGoal}
            className={`text-xs ${theme.addBtn} font-medium transition-colors flex items-center gap-0.5`}
          >
            ＋ 新增目標
          </button>
        </div>
      </div>

      {/* Weekly Score Table */}
      <WeeklyScoreTable scores={displayScores} tableHeaderClass={theme.tableHeader} />
    </div>
  )
}
