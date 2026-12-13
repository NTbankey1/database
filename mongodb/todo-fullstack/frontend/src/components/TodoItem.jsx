import React from 'react'

export default function TodoItem({ todo, onToggle, onDelete }) {
  return (
    <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <input
        type="checkbox"
        checked={!!todo.completed}
        onChange={(e) => onToggle(todo._id, e.target.checked)}
      />
      <span style={{
        textDecoration: todo.completed ? 'line-through' : 'none',
        color: todo.completed ? '#888' : 'inherit',
        flex: 1
      }}>{todo.title}</span>
      <button onClick={() => onDelete(todo._id)} style={{ color: 'crimson' }}>Delete</button>
    </li>
  )
}
