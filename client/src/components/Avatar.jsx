import { getInitials } from '../utils/format.js';

const SIZES = {
  xs: 'avatar-xs',
  sm: 'avatar-sm',
  md: 'avatar-md',
  lg: 'avatar-lg',
  xl: 'avatar-xl',
};

function colorIndex(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) % 997;
  return hash % 6;
}

export default function Avatar({ name = '', src = '', size = 'md', className = '' }) {
  const classes = `avatar ${SIZES[size] || SIZES.md} avatar-c${colorIndex(name)} ${className}`.trim();
  if (src) {
    return <img className={classes} src={src} alt="" loading="lazy" />;
  }
  return (
    <span className={classes} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
