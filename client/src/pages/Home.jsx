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
  Sparkles,
  Sprout,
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
import { formatDuration, formatNumber } from "../utils/format.js";

const CATEGORY_ICONS = {
  Development: { icon: Code2, tone: "lime" },
  Design: { icon: Palette, tone: "peach" },
  Business: { icon: Briefcase, tone: "sky" },
  Marketing: { icon: Megaphone, tone: "sand" },
  "Data & AI": { icon: BrainCircuit, tone: "mint" },
  Photography: { icon: Camera, tone: "peach" },
  Music: { icon: Music2, tone: "sky" },
  Writing: { icon: PenLine, tone: "sand" },
  "Personal Growth": { icon: Sprout, tone: "lime" },
};

const VALUE_POINTS = [
  {
    icon: Clock3,
    title: "Learn at your pace",
    text: "Lessons are short and ready when you are.",
  },
  {
    icon: BarChart3,
    title: "Progress tracking",
    text: "Tick off lessons and pick up where you stopped.",
  },
  {
    icon: GraduationCap,
    title: "Taught by practitioners",
    text: "Educators who do the work every day.",
  },
  {
    icon: MonitorPlay,
    title: "Smooth video lessons",
    text: "ImageKit streaming and optimization built in.",
  },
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
  return (
    <div className="hero-art">
      <div className="hero-art__disc" aria-hidden="true" />
      <div className="hero-art__doodle" aria-hidden="true">
        <Sparkles size={28} />
      </div>

      <div className="hero-preview">
        <div className="hero-preview__media">
          <MediaImage
            src={course?.thumbnailUrl || ""}
            alt={course ? `${course.title} preview` : ""}
            className="hero-preview__img"
            width={720}
            height={405}
            eager
          />
          <span className="hero-preview__tag">
            {course?.category || "Online learning"}
          </span>
        </div>
        <div className="hero-preview__body">
          <span className="hero-preview__kicker">
            {course ? "Popular right now" : "Start learning today"}
          </span>
          <h3>{course ? course.title : "Your next skill starts here."}</h3>
          <div className="hero-preview__tutor">
            <Avatar
              name={course?.educator?.name || "Forma"}
              src={course?.educator?.avatarUrl}
              size="xs"
            />
            <span>{course?.educator?.name || "Expert educators on Forma"}</span>
          </div>
          <div className="hero-preview__progress">
            <div>
              <span>
                {course
                  ? `${course.lessonCount} lessons · ${formatDuration(course.totalDuration)}`
                  : "Self-paced video lessons"}
              </span>
              <strong>40%</strong>
            </div>
            <div className="progress">
              <span style={{ width: "40%" }} />
            </div>
          </div>
        </div>
      </div>

      <div className="hero-float hero-float--top">
        <span className="hero-float__icon">
          <TrendingUp size={18} aria-hidden="true" />
        </span>
        <div>
          <strong>Keep your streak</strong>
          <span>Track progress lesson by lesson</span>
        </div>
      </div>

      <div className="hero-float hero-float--bottom">
        <span className="hero-float__icon hero-float__icon--orange">
          <PlayCircle size={19} aria-hidden="true" />
        </span>
        <div>
          <strong>{course ? "Press play and learn" : "Built for focus"}</strong>
          <span>
            {course
              ? "Free preview lessons available"
              : "Short, practical video lessons"}
          </span>
        </div>
      </div>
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

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <span className="eyebrow">
              <Sparkles size={15} aria-hidden="true" /> Online courses that
              stick
            </span>
            <h1>
              Learn a craft.
              <br />
              <span className="hero__highlight">Build</span> a career
              <br />
              <em>you love.</em>
            </h1>
            <p className="hero__lead">
              Practical courses from educators who do the work. Learn on your
              schedule, track every step, and keep the skills that move you
              forward.
            </p>

            <form
              className="hero__search"
              onSubmit={handleSearch}
              role="search"
            >
              <Search size={20} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="What do you want to learn?"
                aria-label="Search courses"
              />
              <button type="submit" className="btn btn--dark">
                Find a course
              </button>
            </form>

            <div className="hero__chips">
              <span>Popular:</span>
              {["Development", "Design", "Data & AI", "Marketing"].map(
                (category) => (
                  <Link
                    key={category}
                    to={`/courses?category=${encodeURIComponent(category)}`}
                  >
                    {category}
                  </Link>
                ),
              )}
            </div>

            <div className="hero__proof">
              <div className="avatar-stack" aria-hidden="true">
                <Avatar name="Maya Chen" size="sm" />
                <Avatar name="Daniel Okafor" size="sm" />
                <Avatar name="Priya Nair" size="sm" />
                <Avatar name="Alex Morgan" size="sm" />
              </div>
              <p>
                <strong>
                  {totalCourses > 0 ? formatNumber(totalCourses) : "New"}
                </strong>{" "}
                {totalCourses > 0
                  ? `courses ready to explore`
                  : "courses launching soon"}{" "}
                · self-paced · lifetime access
              </p>
            </div>
          </div>

          <HeroPreview course={featured} />
        </div>
      </section>

      <section className="value-strip" aria-label="Why learn on Forma">
        <div className="container value-strip__grid">
          {VALUE_POINTS.map(({ icon: Icon, title, text }) => (
            <div className="value-item" key={title}>
              <span className="value-item__icon">
                <Icon size={21} aria-hidden="true" />
              </span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="featured">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Learner favourites</span>
              <h2>Courses worth your evenings.</h2>
              <p>Start with the classes other learners are taking right now.</p>
            </div>
            <Link to="/courses" className="btn btn--ghost">
              View all courses <ArrowRight size={17} aria-hidden="true" />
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
              <Link
                to={
                  user?.role === "educator"
                    ? "/educator/courses/new"
                    : "/register?role=educator"
                }
                className="btn btn--dark"
              >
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

      <section className="section section--tint" id="categories">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Find your next skill</span>
              <h2>One place. Many crafts.</h2>
              <p>Choose a direction and see every course in that space.</p>
            </div>
          </div>
          <div className="cat-grid">
            {categories.map((category) => {
              const meta = CATEGORY_ICONS[category] || {
                icon: Layers,
                tone: "lime",
              };
              const Icon = meta.icon;
              return (
                <Link
                  key={category}
                  to={`/courses?category=${encodeURIComponent(category)}`}
                  className={`cat-tile cat-tile--${meta.tone}`}
                >
                  <span className="cat-tile__icon">
                    <Icon size={24} aria-hidden="true" />
                  </span>
                  <span className="cat-tile__name">{category}</span>
                  <ArrowUpRight
                    size={19}
                    aria-hidden="true"
                    className="cat-tile__arrow"
                  />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" id="how-it-works">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">How Forma works</span>
              <h2>Simple on purpose.</h2>
              <p>No noise. Just the course, your notes and the next lesson.</p>
            </div>
          </div>
          <div className="steps-grid">
            {STEPS.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-card__number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--teach">
        <div className="container">
          <div className="teach-banner">
            <div className="teach-banner__copy">
              <span className="eyebrow eyebrow--lime">For educators</span>
              <h2>
                You know something
                <br />
                worth teaching.
              </h2>
              <p>
                Turn it into a course. Upload lessons with ImageKit, set your
                price, and see exactly how students progress and what your
                teaching earns.
              </p>
              <div className="teach-banner__actions">
                <Link
                  to={
                    user?.role === "educator"
                      ? "/educator/courses/new"
                      : "/register?role=educator"
                  }
                  className="btn btn--lime"
                >
                  Start creating <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link
                  to={
                    user?.role === "educator"
                      ? "/educator"
                      : "/register?role=educator"
                  }
                  className="btn btn--on-dark"
                >
                  Open educator studio
                </Link>
              </div>
              <ul className="teach-banner__points">
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" /> Direct video
                  uploads to ImageKit
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" /> Student and
                  earnings analytics
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" /> Publish when
                  your course is ready
                </li>
              </ul>
            </div>

            <div className="teach-banner__art" aria-hidden="true">
              <div className="studio-mock">
                <div className="studio-mock__head">
                  <span>This month</span>
                  <span className="studio-mock__badge">Studio</span>
                </div>
                <div className="studio-mock__value">$1,284</div>
                <div className="studio-mock__bars">
                  {[38, 52, 44, 66, 58, 84, 72].map((height, index) => (
                    <span key={index} style={{ height: `${height}%` }} />
                  ))}
                </div>
                <div className="studio-mock__row">
                  <span className="studio-mock__avatar" />
                  <div>
                    <strong>New student enrolled</strong>
                    <span>Modern React · just now</span>
                  </div>
                </div>
              </div>
              <div className="studio-float">
                <Users size={18} aria-hidden="true" />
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
