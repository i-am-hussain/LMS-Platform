import { Link } from 'react-router-dom';
import { Clock3, PlayCircle, Star } from 'lucide-react';
import MediaImage from './MediaImage.jsx';
import Avatar from './Avatar.jsx';
import { formatDuration, formatPrice } from '../utils/format.js';

export default function CourseCard({ course }) {
  const educator = course.educator;
  return (
    <Link to={`/courses/${course._id}`} className="course-card">
      <div className="course-card__thumb">
        <MediaImage
          src={course.thumbnailUrl}
          alt={`${course.title} course thumbnail`}
          className="course-card__img"
          width={720}
          height={405}
        />
        <span className="course-card__category">{course.category}</span>
        {Number(course.price) === 0 && <span className="course-card__free">Free</span>}
      </div>
      <div className="course-card__body">
        <div className="course-card__meta">
          <span>{course.level}</span>
          <span className="meta-dot" aria-hidden="true" />
          <span className="inline-icon">
            <PlayCircle size={14} aria-hidden="true" />
            {course.lessonCount} {course.lessonCount === 1 ? 'lesson' : 'lessons'}
          </span>
          <span className="meta-dot" aria-hidden="true" />
          <span className="inline-icon">
            <Clock3 size={14} aria-hidden="true" />
            {formatDuration(course.totalDuration)}
          </span>
          {Number(course.ratingCount) > 0 && (
            <>
              <span className="meta-dot" aria-hidden="true" />
              <span className="inline-icon">
                <Star size={14} aria-hidden="true" fill="currentColor" />
                {Number(course.ratingAverage).toFixed(1)}
              </span>
            </>
          )}
        </div>
        <h3 className="course-card__title">{course.title}</h3>
        {course.subtitle && <p className="course-card__subtitle">{course.subtitle}</p>}
        <div className="course-card__footer">
          {educator && (
            <span className="course-card__educator">
              <Avatar name={educator.name} src={educator.avatarUrl} size="xs" />
              <span>{educator.name}</span>
            </span>
          )}
          <span className={`course-card__price ${Number(course.price) === 0 ? 'is-free' : ''}`}>
            {Number(course.price) === 0 ? 'Free' : formatPrice(course.price)}
          </span>
        </div>
      </div>
    </Link>
  );
}
