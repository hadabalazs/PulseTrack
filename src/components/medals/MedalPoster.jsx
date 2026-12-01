import { posterPath, medalTitle } from '@/lib/medals/catalog';

export default function MedalPoster({ definition, className = '', eager = false }) {
  return <img src={posterPath(definition)} alt={medalTitle(definition)} width="256" height="256" loading={eager ? "eager" : "lazy"} decoding={eager ? "sync" : "async"} draggable="false" className={`object-contain ${className}`} />;
}
