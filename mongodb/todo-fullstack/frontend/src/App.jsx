import React, { useEffect, useState } from 'react'
import { api } from './api'
import TodoForm from './components/TodoForm.jsx'
import TodoItem from './components/TodoItem.jsx'

export default function App() {
  const [todos, setTodos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function fetchTodos() {
    try {
      setLoading(true)
      const { data } = await api.get('/todos')
      setTodos(data)
    } catch (e) {
      setError(e?.response?.data?.message || e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTodos()
  }, [])

  async function addTodo(title) {
    try {
      const { data } = await api.post('/todos', { title })
      setTodos((prev) => [data, ...prev])
    } catch (e) {
      alert(e?.response?.data?.message || 'Failed to add todo')
    }
  }

  async function toggleTodo(id, completed) {
    try {
      const { data } = await api.put(`/todos/${id}`, { completed })
      setTodos((prev) => prev.map(t => t._id === id ? data : t))
    } catch (e) {
      alert('Failed to update todo')
    }
  }

  async function deleteTodo(id) {
    try {
      await api.delete(`/todos/${id}`)
      setTodos((prev) => prev.filter(t => t._id !== id))
    } catch (e) {
      alert('Failed to delete todo')
    }
  }

  return (
    <div style={{ maxWidth: 640, margin: '32px auto', padding: 16 }}>
      <h1>To-Do List</h1>
      <TodoForm onAdd={addTodo} />

      {loading ? <p>Loading...</p> : null}
      {error ? <p style={{ color: 'crimson' }}>{error}</p> : null}

      <ul style={{ display: 'grid', gap: 8, paddingLeft: 0, listStyle: 'none' }}>
        {todos.map(todo => (
          <TodoItem
            key={todo._id}
            todo={todo}
            onToggle={toggleTodo}
            onDelete={deleteTodo}
          />
        ))}
      </ul>
    </div>
  )
}
