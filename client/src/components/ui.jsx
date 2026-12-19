export function ErrorBox({ error }) {
  if (!error) return null;
  return (
    <div className="error" role="alert">
      <strong>{error.message}</strong>
      {error.details && (
        <ul>{Object.entries(error.details).map(([k, v]) => <li key={k}>{k}: {String(v)}</li>)}</ul>
      )}
    </div>
  );
}

export const Badge = ({ value }) => <span className={`badge ${value}`}>{value}</span>;

export const Empty = ({ loading, items, text }) =>
  loading ? <p className="muted">Loading…</p> : items?.length ? null : <p className="muted">{text}</p>;
