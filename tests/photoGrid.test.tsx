// Feature: site-diary-core, Example: missing-photo placeholder
// **Validates: Requirements 8.9**

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PhotoGrid } from '@/components/PhotoManager/PhotoGrid';
import { resolvePhotoItems, revokePhotoItems } from '@/components/PhotoManager/resolvePhotoItems';
import { createMemoryPhotoStore } from './helpers/memoryIndexedDb';
import { photoFor } from './helpers/photoHelpers';

describe('PhotoGrid with one stored and one missing photo', () => {
  it('shows a thumbnail for the stored photo and "Photo missing" once for the other', async () => {
    const store = createMemoryPhotoStore();
    await store.putPhoto(photoFor('photo-present', 'log-1', new Uint8Array([1, 2, 3])));

    // Resolve with the same helper the Photo_Manager uses, then render.
    const items = await resolvePhotoItems(['photo-present', 'photo-absent'], store.getPhoto);
    try {
      expect(items.map((item) => item.status)).toEqual(['ready', 'missing']);

      let html = '';
      expect(() => {
        html = renderToStaticMarkup(<PhotoGrid items={items} onRemove={() => {}} />);
      }).not.toThrow();

      expect(html.split('Photo missing')).toHaveLength(2); // exactly one match
      expect(html.match(/<img /g)).toHaveLength(1);
      expect(html).toContain('alt="Photo 1"');
      expect(html).toContain('aria-label="Remove photo 2"');
    } finally {
      revokePhotoItems(items);
    }
  });
});
