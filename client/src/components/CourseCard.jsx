import { Link } from 'react-router-dom';
import { Clock3, PlayCircle, Star } from 'lucide-react';
import MediaImage from './MediaImage.jsx';
import Avatar from './Avatar.jsx';
import { formatDuration, formatPrice } from '../utils/format.js';

const metaItem = 'inline-flex items-center gap-1 [&_svg]:text-muted-2';

export default function CourseCard({ course }) {
  const educator = course.educator;
  const isFree = Number(course.price) === 0;
  return (
    <Link
      to={`/courses/${course._id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-line bg-surface p-2.5 text-inherit no-underline shadow-[var(--shadow-sm)] transition duration-150 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-md)]"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-[9px] bg-[#dbe4f5] dark:bg-surface-soft">
        <MediaImage
          src={course.thumbnailUrl}
          alt={`${course.title} course thumbnail`}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          width={720}
          height={405}
        />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[0.64rem] font-bold leading-tight text-ink dark:bg-[rgba(11,17,32,0.88)] dark:text-white">
          {course.category}
        </span>
        {isFree && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-lime px-2.5 py-1 text-[0.64rem] font-bold leading-tight text-[#273c0a]">
            Free
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-1 pb-1 pt-3">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.68rem] text-muted">
          <span>{course.level}</span>
          <span className="size-[3px] rounded-full bg-current opacity-55" aria-hidden="true" />
          <span className={metaItem}>
            <PlayCircle size={14} aria-hidden="true" />
            {course.lessonCount} {course.lessonCount === 1 ? 'lesson' : 'lessons'}
          </span>
          <span className="size-[3px] rounded-full bg-current opacity-55" aria-hidden="true" />
          <span className={metaItem}>
            <Clock3 size={14} aria-hidden="true" />
            {formatDuration(course.totalDuration)}
          </span>
          {Number(course.ratingCount) > 0 && (
            <>
              <span className="size-[3px] rounded-full bg-current opacity-55" aria-hidden="true" />
              <span className={`${metaItem} [&_svg]:text-star`}>
                <Star size={14} aria-hidden="true" fill="currentColor" />
                {Number(course.ratingAverage).toFixed(1)}
              </span>
            </>
          )}
        </div>
        <h3 className="mb-1.5 line-clamp-2 font-heading text-[1rem] font-bold leading-[1.32] tracking-[-0.015em] text-ink">
          {course.title}
        </h3>
        {course.subtitle && (
          <p className="mb-2 line-clamp-2 text-[0.78rem] leading-[1.5] text-muted">{course.subtitle}</p>
        )}
        <div className="mt-auto flex items-center justify-between gap-2.5 border-t border-line-2 pt-2.5">
          {educator && (
            <span className="inline-flex min-w-0 items-center gap-[7px] text-[0.74rem] text-muted">
              <Avatar name={educator.name} src={educator.avatarUrl} size="xs" />
              <span className="truncate">{educator.name}</span>
            </span>
          )}
          <span className={`flex-none text-[1rem] font-extrabold tracking-[-0.02em] ${isFree ? 'text-success' : 'text-ink'}`}>
            {isFree ? 'Free' : formatPrice(course.price)}
          </span>
        </div>
      </div>
    </Link>
  );
}
