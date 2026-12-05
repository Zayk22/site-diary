import { Button } from '@/components/ui/Button';
import { MissingPhotoIcon } from '@/components/ui/Icons';
import type { PhotoItem } from './resolvePhotoItems';

/** One tile in the grid. Same shape as PhotoItem. */
export type PhotoGridItem = PhotoItem;

export interface PhotoGridProps {
  items: readonly PhotoGridItem[];
  /** Called with the photo id when the user presses Remove. The parent asks to confirm. */
  onRemove: (id: string) => void;
}

function Tile({ item, number }: { item: PhotoGridItem; number: number }) {
  if (item.status === 'ready' && item.url) {
    return (
      <div className="photo-tile">
        {/* A blob: URL from the Photo_Store. next/image cannot optimise it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="photo-img" src={item.url} alt={`Photo ${number}`} />
      </div>
    );
  }
  if (item.status === 'loading') {
    return <div className="photo-tile">Loading</div>;
  }
  const word = item.status === 'missing' ? 'Photo missing' : 'Cannot load photo';
  return (
    <div className="photo-tile photo-tile-missing">
      <MissingPhotoIcon />
      <span>{word}</span>
    </div>
  );
}

/** Three-column grid of photo tiles. Shows state only, so it renders without a browser. */
export function PhotoGrid({ items, onRemove }: PhotoGridProps) {
  if (items.length === 0) return null;
  return (
    <ul className="photo-grid">
      {items.map((item, index) => (
        <li key={item.id} className="photo-cell">
          <Tile item={item} number={index + 1} />
          <Button
            block
            className="photo-remove"
            aria-label={`Remove photo ${index + 1}`}
            onClick={() => onRemove(item.id)}
          >
            Remove
          </Button>
        </li>
      ))}
    </ul>
  );
}
