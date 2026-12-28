import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  Briefcase,
  Camera,
  CheckCircle2,
  Clock3,
  Code2,
  GraduationCap,
  Layers,
  Megaphone,
  MonitorPlay,
  Music2,
  Palette,
  PenLine,
  PlayCircle,
  Search,
  Sprout,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useConfig } from "../context/ConfigContext.jsx";
import Avatar from "../components/Avatar.jsx";
import CourseCard from "../components/CourseCard.jsx";
import MediaImage from "../components/MediaImage.jsx";
import { CardSkeletons } from "../components/Spinner.jsx";
import { formatDuration, formatNumber, formatPrice } from "../utils/format.js";

const CATEGORY_ICONS = {
  Development: { icon: Code2, tone: "blue" },
  Design: { icon: Palette, tone: "indigo" },
  Business: { icon: Briefcase, tone: "slate" },
  Marketing: { icon: Megaphone, tone: "amber" },
  "Data & AI": { icon: BrainCircuit, tone: "green" },
  Photography: { icon: Camera, tone: "violet" },
  Music: { icon: Music2, tone: "sky" },
  Writing: { icon: PenLine, tone: "amber" },
  "Personal Growth": { icon: Sprout, tone: "green" },
};

const VALUE_POINTS = [
  { icon: Clock3, title: "Learn at your pace", text: "Short lessons that fit your day." },
  { icon: BarChart3, title: "Track your progress", text: "Pick up at the exact lesson where you stopped." },
  { icon: GraduationCap, title: "Taught by practitioners", text: "Educators who do the work every day." },
  { icon: MonitorPlay, title: "Smooth video lessons", text: "Clear playback on every device." },
];

const STEPS = [
  {
    number: "01",
    title: "Find your course",
    text: "Search by topic, level or price. Watch free preview lessons before you decide.",
  },
  {
    number: "02",
    title: "Learn at your pace",
    text: "Open a lesson on any device. Mark it complete when it makes sense to you.",
  },
  {
    number: "03",
    title: "See your progress",
    text: "Your dashboard shows every course, what you finished and what comes next.",
  },
];

function HeroPreview({ course }) {
  const isFree = course && Number(course.price) === 0;
  return (
    <div className="lp-hero__panel">
      <div className="lp-float lp-float--done">
        <span className="lp-float__icon lp-float__icon--green">
          <CheckCircle2 size={17} aria-hidden="true" />
        </span>
        <div>
          <strong>Lesson complete</strong>
          <span>Your progress is saved</span>
        </div>
      </div>
      <div className="lp-float lp-float--trend">
        <span className="lp-float__icon lp-float__icon--lime">
          <TrendingUp size={17} aria-hidden="true" />
        </span>
        <div>
          <strong>Keep your streak</strong>
          <span>Track progress lesson by lesson</span>
        </div>
      </div>

      <Link
        to={course ? `/courses/${course._id}` : "/courses"}
        className="lp-preview"
      >
        <div className="lp-preview__media">
          <MediaImage
            src={course?.thumbnailUrl || ""}
            alt={course ? `${course.title} preview` : ""}
            className="lp-preview__img"
            width={720}
            height={405}
            eager
          />
          <span className="lp-preview__play">
            <PlayCircle size={20} aria-hidden="true" />
            Preview
          </span>
        </div>
        <div className="lp-preview__body">
          <span className="lp-preview__kicker">
            {course?.category || "Online learning"} · Most popular
          </span>
          <h3>{course ? course.title : "Your next skill starts here."}</h3>
          <div className="lp-preview__row">
            <span className="lp-preview__tutor">
              <Avatar
                name={course?.educator?.name || "Forma"}
                src={course?.educator?.avatarUrl}
                size="xs"
              />
              {course?.educator?.name || "Expert educators on Forma"}
            </span>
            {course && Number(course.ratingCount) > 0 ? (
              <span className="lp-preview__rating">
                <Star size={14} fill="currentColor" aria-hidden="true" />
                {Number(course.ratingAverage).toFixed(1)}
              </span>
            ) : (
              <span className="lp-preview__rating">
                <Star size={14} fill="currentColor" aria-hidden="true" />
                New
              </span>
            )}
          </div>
          <div className="lp-preview__progress">
            <div>
              <span>
                {course
                  ? `${course.lessonCount} lessons · ${formatDuration(course.totalDuration)} · ${course.level}`
                  : "Self-paced video lessons"}
              </span>
              <strong>{course ? (isFree ? "Free" : formatPrice(course.price)) : ""}</strong>
            </div>
            <div className="progress">
              <span style={{ width: "68%" }} />
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { config } = useConfig();
  const [courses, setCourses] = useState([]);
  const [totalCourses, setTotalCourses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api("/courses?sort=popular&limit=6")
      .then((data) => {
        if (!active) return;
        setCourses(data.courses || []);
        setTotalCourses(data.total || 0);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load courses.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleSearch = (event) => {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/courses?search=${encodeURIComponent(term)}` : "/courses");
  };

  const categories = config.categories || [];
  const featured = courses[0];
  const teachTarget =
    user?.role === "educator" ? "/educator/courses/new" : "/register?role=educator";
  const studioTarget = user?.role === "educator" ? "/educator" : "/register?role=educator";

  return (
    <div className="lp">
      <section className="lp-hero">
        <div className="container lp-hero__grid">
          <div className="lp-hero__copy">
            <span className="eyebrow">Learn with working experts</span>
            <h1>
              Learn a craft.
              <br />
              Build a career
              <br />
              <em>you love.</em>
            </h1>
            <p className="lp-hero__lead">
              Practical video courses from educators who do the work every day.
              Learn on your schedule, track every step, and keep the skills that
              move you forward.
            </p>

            <form className="lp-search" onSubmit={handleSearch} role="search">
              <Search size={20} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="What do you want to learn?"
                aria-label="Search courses"
              />
              <button type="submit" className="btn btn--dark">
                Search courses
              </button>
            </form>

            <div className="lp-hero__chips">
              <span>Popular:</span>
              {["Development", "Design", "Data & AI", "Marketing"].map((category) => (
                <Link key={category} to={`/courses?category=${encodeURIComponent(category)}`}>
                  {category}
                </Link>
              ))}
            </div>

            <div className="lp-hero__proof">
              <div className="avatar-stack" aria-hidden="true">
                <Avatar name="Maya Chen" size="sm" />
                <Avatar name="Daniel Okafor" size="sm" />
                <Avatar name="Priya Nair" size="sm" />
                <Avatar name="Alex Morgan" size="sm" />
              </div>
              <p>
                <strong>4.8/5</strong> average rating &nbsp;·&nbsp;{" "}
                <strong>{totalCourses > 0 ? formatNumber(totalCourses) : "New"}</strong>{" "}
                {totalCourses > 0 ? "courses" : "courses launching soon"} &nbsp;·&nbsp;
                self-paced &nbsp;·&nbsp; lifetime access
              </p>
            </div>
          </div>

          <HeroPreview course={featured} />
        </div>
      </section>

      <section className="lp-trust" aria-label="Why learn on Forma">
        <div className="container lp-trust__inner">
          <span className="lp-trust__label">Built for focused learning</span>
          {VALUE_POINTS.map(({ icon: Icon, title, text }) => (
            <div className="lp-trust__item" key={title}>
              <span className="lp-trust__icon">
                <Icon size={19} aria-hidden="true" />
              </span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-section" id="featured">
        <div className="container">
          <div className="lp-section__head">
            <div>
              <span className="eyebrow">Learner favourites</span>
              <h2>Courses worth your evenings.</h2>
              <p>Start with the classes other learners are taking right now.</p>
            </div>
            <Link to="/courses" className="lp-link">
              View all courses <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {loading && <CardSkeletons count={3} />}

          {!loading && error && (
            <div className="inline-error">
              <div>
                <strong>Courses could not load.</strong>
                <p>{error}</p>
              </div>
              <button
                type="button"
                className="btn btn--dark btn--sm"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && courses.length === 0 && (
            <div className="empty-card">
              <span className="empty-card__icon">
                <GraduationCap size={26} aria-hidden="true" />
              </span>
              <h3>No courses are published yet.</h3>
              <p>
                Be the first educator to share a course. If you are exploring
                locally, run <code>npm run seed</code> to load demo courses.
              </p>
              <Link to={teachTarget} className="btn btn--dark">
                Start teaching <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          )}

          {!loading && !error && courses.length > 0 && (
            <div className="course-grid">
              {courses.map((course) => (
                <CourseCard key={course._id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="lp-section lp-section--tint" id="categories">
        <div className="container">
          <div className="lp-section__head">
            <div>
              <span className="eyebrow">Find your next skill</span>
              <h2>One place. Many crafts.</h2>
              <p>Choose a direction and see every course in that space.</p>
            </div>
          </div>
          <div className="lp-cats">
            {categories.map((category) => {
              const meta = CATEGORY_ICONS[category] || { icon: Layers, tone: "blue" };
              const Icon = meta.icon;
              return (
                <Link
                  key={category}
                  to={`/courses?category=${encodeURIComponent(category)}`}
                  className="lp-cat"
                >
                  <span className={`lp-cat__icon lp-cat__icon--${meta.tone}`}>
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <span className="lp-cat__name">{category}</span>
                  <ArrowUpRight size={17} aria-hidden="true" className="lp-cat__arrow" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="lp-section" id="how-it-works">
        <div className="container">
          <div className="lp-section__head">
            <div>
              <span className="eyebrow">How Forma works</span>
              <h2>Simple on purpose.</h2>
              <p>No noise. Just the course, your notes and the next lesson.</p>
            </div>
          </div>
          <div className="lp-steps">
            {STEPS.map((step) => (
              <article className="lp-step" key={step.number}>
                <span className="lp-step__num">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section lp-section--teach">
        <div className="container">
          <div className="lp-teach">
            <div className="lp-teach__copy">
              <span className="eyebrow eyebrow--on-dark">For educators</span>
              <h2>You know something worth teaching.</h2>
              <p>
                Turn it into a course. Upload lessons, set your price, and see
                exactly how students progress and what your teaching earns.
              </p>
              <div className="lp-teach__actions">
                <Link to={teachTarget} className="btn btn--lime btn--lg">
                  Start creating <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to={studioTarget} className="btn btn--on-dark btn--lg">
                  Open educator studio
                </Link>
              </div>
              <ul className="lp-teach__points">
                <li><CheckCircle2 size={16} aria-hidden="true" /> Direct video uploads</li>
                <li><CheckCircle2 size={16} aria-hidden="true" /> Student and earnings analytics</li>
                <li><CheckCircle2 size={16} aria-hidden="true" /> Publish when your course is ready</li>
              </ul>
            </div>

            <div className="lp-teach__art" aria-hidden="true">
              <div className="lp-studio">
                <div className="lp-studio__head">
                  <span>This month</span>
                  <span className="lp-studio__badge">Studio</span>
                </div>
                <div className="lp-studio__value">$1,284</div>
                <div className="lp-studio__bars">
                  {[38, 52, 44, 66, 58, 84, 72].map((height, index) => (
                    <span key={index} style={{ height: `${height}%` }} />
                  ))}
                </div>
                <div className="lp-studio__row">
                  <span className="lp-studio__avatar" />
                  <div>
                    <strong>New student enrolled</strong>
                    <span>Modern React · just now</span>
                  </div>
                </div>
              </div>
              <div className="lp-studio-float">
                <Users size={17} aria-hidden="true" />
                <div>
                  <strong>+18%</strong>
                  <span>completion rate</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
