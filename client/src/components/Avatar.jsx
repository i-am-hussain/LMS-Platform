import { getInitials } from '../utils/format.js';

function colorIndex(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) % 997;
  return hash % 6;
}

export default function Avatar({ name = '', src = '', size = 'md', className = '' }) {
  const classes = `avatar avatar--${size} avatar--c${colorIndex(name)} ${className}`.trim();
  if (src) {
    return <img className={classes} src={src} alt="" loading="lazy" />;
  }
  return (
    <span className={classes} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
