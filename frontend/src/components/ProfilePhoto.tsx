import { ENTITY } from '../config/seo';

export function ProfilePhoto({ priority = false }: { priority?: boolean }) {
  return (
    <picture className="profile-photo">
      <source srcSet="/wescley-junior-goncalves-navarro-480.webp" type="image/webp" />
      <img
        src="/wescley-junior-goncalves-navarro.jpg"
        alt={ENTITY.name}
        width={1200}
        height={1200}
        decoding="async"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
      />
    </picture>
  );
}
