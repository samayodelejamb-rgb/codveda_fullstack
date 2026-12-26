export default function StatusBanner({ message, type = "" }) {
  if (!message) return null;

  return (
    <div
      className={type ? `status status--${type}` : "status"}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}