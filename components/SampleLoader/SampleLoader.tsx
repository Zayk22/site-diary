'use client';

import { useSiteDiary } from '@/components/SiteDiaryProvider';
import { Button } from '@/components/ui/Button';

/** The Try it button. Loads the made-up sample site. */
export function TryItButton({ onTryIt }: { onTryIt: () => void }) {
  return (
    <Button block onClick={onTryIt}>
      Try it with made-up data
    </Button>
  );
}

/** Try it wired to the app data. A notice shows if the sample is already loaded. */
export function SampleLoader() {
  const { loadSample } = useSiteDiary();
  return <TryItButton onTryIt={() => void loadSample()} />;
}
