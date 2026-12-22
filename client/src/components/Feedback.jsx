export function ErrorMessage({ children }) {
  if (!children) return null
  return <div className="alert alert-error" role="alert">{children}</div>
}

export function SuccessMessage({ children }) {
  if (!children) return null
  return <div className="alert alert-success" role="status">{children}</div>
}

export function Loading({ label = 'Loading…' }) {
  return <div className="page-message" role="status">{label}</div>
}

export function EmptyState({ title, children }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">⌂</span>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  )
}
