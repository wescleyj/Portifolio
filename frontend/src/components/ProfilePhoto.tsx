import { ENTITY } from '../config/seo';

export function ProfilePhoto({ priority = false }: { priority?: boolean }) {
  return (
    <picture className="profile-photo">
      <source srcSet="/wescley-junior-480.webp" type="image/webp" />
      <img
        src="/wescley-junior.jpg"
        alt={ENTITY.name}
        width={800}
        height={800}
        decoding="async"
        loading={priority ? 'eager' : 'lazy'}
      />
    </picture>
  );
}
