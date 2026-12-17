// Reading stats live on each Book record (reading_seconds, completed,
// reading_page) so progress persists with the user account across devices
// and sessions, instead of device-local localStorage.

export function summarize(books) {
  let seconds = 0;
  let completed = 0;
  let started = 0;
  (books || []).forEach((b) => {
    seconds += b.reading_seconds || 0;
    if (b.completed) completed += 1;
    else if ((b.reading_seconds || 0) > 0 || (b.reading_page || 0) > 0) started += 1;
  });
  return { seconds, completed, started };
}

export function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ${mins % 60}m`;
}