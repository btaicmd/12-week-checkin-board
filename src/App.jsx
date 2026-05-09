import { useState, useEffect, useCallback } from 'react'
import WeekSelector from './components/WeekSelector'
import StudentCard from './components/StudentCard'
import StudentProfilePage from './components/StudentProfilePage'
import * as db from './lib/db'

export default function App() {
  const [students, setStudents] = useState([])
  const [currentWeek, setCurrentWeek] = useState(1)
  const [loading, setLoading] = useState(true)
  const [viewingStudent, setViewingStudent] = useState(null)

  const fetchWeek = useCallback(async (week) => {
    setLoading(true)
    try {
      const data = await db.loadWeek(week)
      setStudents(data)
    } catch (err) {
      console.error('載入資料失敗:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchWeek(1) }, [fetchWeek])

  const handleWeekChange = async (week) => {
    setCurrentWeek(week)
    await fetchWeek(week)
  }

  const addStudent = async () => {
    try {
      const row = await db.createStudent()
      const weekKey = String(currentWeek)
      setStudents(prev => [...prev, { id: row.id, name: row.name, deadline: '', weeks: { [weekKey]: { actions: [] } } }])
    } catch (err) {
      console.error('新增學員失敗:', err)
    }
  }

  const updateStudent = (studentId, updater) => {
    setStudents(prev => prev.map(s => s.id === studentId ? updater(s) : s))
  }

  const deleteStudent = async (studentId) => {
    try {
      await db.deleteStudent(studentId)
      setStudents(prev => prev.filter(s => s.id !== studentId))
    } catch (err) {
      console.error('刪除學員失敗:', err)
    }
  }

  if (viewingStudent) {
    return (
      <StudentProfilePage
        studentId={viewingStudent.id}
        studentName={viewingStudent.name}
        onBack={() => setViewingStudent(null)}
      />
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10">
        <h1 className="text-lg font-bold text-gray-900 tracking-tight">12 週執行力打卡</h1>
      </div>

      <div className="max-w-screen-2xl mx-auto px-6 py-5 space-y-5">
        <WeekSelector
          currentWeek={currentWeek}
          onChange={handleWeekChange}
          onAddStudent={addStudent}
        />

        {loading ? (
          <div className="text-center text-gray-400 py-20 text-sm">載入中…</div>
        ) : students.length === 0 ? (
          <div className="text-center text-gray-400 py-24 text-sm">
            還沒有學員，點擊「＋ 新增學員」開始吧
          </div>
        ) : (
          students.map((student, index) => (
            <StudentCard
              key={student.id}
              student={student}
              currentWeek={currentWeek}
              onUpdate={updateStudent}
              onDelete={deleteStudent}
              onViewProfile={(id, name) => setViewingStudent({ id, name })}
              themeIndex={index}
            />
          ))
        )}
      </div>
    </div>
  )
}
