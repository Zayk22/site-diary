'use client';

import { Button } from '@/components/ui/Button';

/** The Try it button. Loads the made-up sample site. A Notice shows if it is already loaded. */
export function TryItButton({ onTryIt }: { onTryIt: () => void }) {
  return (
    <Button block onClick={onTryIt}>
      Try it with made-up data
    </Button>
  );
}
