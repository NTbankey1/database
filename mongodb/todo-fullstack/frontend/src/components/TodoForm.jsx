import React, { useState } from 'react'

export default function TodoForm({ onAdd }) {
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const value = title.trim()
    if (!value) {
      setError('Title is required')
      return
    }
    onAdd(value)
    setTitle('')
    setError('')
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="New task..."
        style={{ flex: 1, padding: 8 }}
      />
      <button type="submit">Add</button>
      {error ? <span style={{ color: 'crimson', marginLeft: 8 }}>{error}</span> : null}
    </form>
  )
}
