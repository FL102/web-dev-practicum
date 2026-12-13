import { useState } from 'react'
import Icon from '../Icon.jsx'
import TaskModal from '../TaskModal/TaskModal.jsx'

// Button that opens the "new task" window. The new task's date defaults
// to the day selected in the calendar.
export default function AddTaskButton({ defaultDate, today, onCreate }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" className="btn btn-main" onClick={() => setOpen(true)}>
        <Icon name="plus" />
        Добавить задачу
      </button>
      {open && (
        <TaskModal
          defaultDate={defaultDate}
          today={today}
          onClose={() => setOpen(false)}
          onSave={(task) => {
            onCreate(task)
            setOpen(false)
          }}
        />
      )}
    </>
  )
}
