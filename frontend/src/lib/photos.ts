import { main } from '../../wailsjs/go/models';

/** URL for a stored photo file, served by the Go photo handler. */
export function photoUrl(fileName: string): string {
  return '/photos/' + encodeURIComponent(fileName);
}

/**
 * Best available image for a plant card: newest user photo, then the cached
 * species thumbnail, then the remote thumbnail URL. Null means "show the
 * placeholder leaf".
 */
export function plantImageSrc(p: main.Plant): string | null {
  const photos = p.photos ?? [];
  if (photos.length > 0) return photoUrl(photos[photos.length - 1].fileName);
  if (p.thumbnailFile) return photoUrl(p.thumbnailFile);
  if (p.thumbnailUrl) return p.thumbnailUrl;
  return null;
}
