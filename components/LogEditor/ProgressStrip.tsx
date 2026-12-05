export interface ProgressStripProps {
  weather: boolean;
  workers: boolean;
  workDone: boolean;
  photos: boolean;
}

/** Four bars. Filled when the part has a value, outlined when empty. Nothing is stored. */
export function ProgressStrip({ weather, workers, workDone, photos }: ProgressStripProps) {
  const items: Array<{ label: string; done: boolean }> = [
    { label: 'Weather', done: weather },
    { label: 'Workers', done: workers },
    { label: 'Work done', done: workDone },
    { label: 'Photos', done: photos },
  ];
  return (
    <ul className="progress-strip" aria-label="What is filled in">
      {items.map((item) => (
        <li key={item.label} className="progress-item">
          <span
            className={item.done ? 'progress-bar progress-bar-done' : 'progress-bar'}
            aria-hidden="true"
          />
          <span className="progress-label">
            {item.label}
            <span className="sr-only">{item.done ? ': done' : ': missing'}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
