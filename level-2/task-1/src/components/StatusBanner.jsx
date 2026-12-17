export default function StatusBanner({ message, type = "" }) {
  if (!message) return null;

  const className = type ? `status status--${type}` : "status";
  return (
    <div className={className} role="status" aria-live="polite">
      {message}
    </div>
  );
}