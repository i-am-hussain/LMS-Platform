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

const CATEGORY_TONES = {
  blue: "bg-primary-soft text-primary",
  indigo: "bg-[#ede9fe] text-[#6d28d9] dark:bg-[#2a2148] dark:text-[#c4b5fd]",
  green: "bg-[#dcfce7] text-[#15803d] dark:bg-[#143026] dark:text-[#86efac]",
  amber: "bg-[#fef3c7] text-[#b45309] dark:bg-[#3a321a] dark:text-[#fcd34d]",
  violet: "bg-[#f3e8ff] text-[#7e22ce] dark:bg-[#2a2148] dark:text-[#c4b5fd]",
  sky: "bg-[#e0f2fe] text-[#0369a1] dark:bg-[#172a4a] dark:text-[#7dd3fc]",
  slate: "bg-surface-soft text-muted",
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

const STUDIO_BARS = [38, 52, 44, 66, 58, 84, 72];
const studioBarTone = (index) => {
  if (index === 5) return "bg-primary";
  if (index === 6) return "bg-[#9db8fa] dark:bg-primary/55";
  return "bg-[#dfe8fb] dark:bg-primary/25";
};

function HeroPreview({ course }) {
  const isFree = course && Number(course.price) === 0;
  return (
    <div className="relative mx-auto h-[400px] w-full max-w-[620px] overflow-hidden rounded-[26px] border border-[#cad9f3] bg-[linear-gradient(150deg,#e7eeff_0%,#d7e3fb_55%,#c4d5f8_100%)] sm:h-[440px] min-[1024px]:h-[464px] dark:border-primary/25 dark:bg-[linear-gradient(150deg,#152445_0%,#1a3263_55%,#23458f_100%)]">
      <span className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-white/50 dark:bg-white/5" aria-hidden="true" />

      <div className="absolute left-3.5 top-3.5 z-[2] flex items-center gap-2.5 rounded-xl border border-line bg-surface p-2 pr-3.5 shadow-[0_14px_30px_rgba(15,23,42,0.14)]">
        <span className="grid size-8 flex-none place-items-center rounded-[9px] bg-success-soft text-success">
          <CheckCircle2 size={17} aria-hidden="true" />
        </span>
        <div>
          <strong className="block text-[0.76rem] leading-tight text-ink">Lesson complete</strong>
          <span className="text-[0.66rem] text-muted">Your progress is saved</span>
        </div>
      </div>
      <div className="absolute right-4 top-5 z-[2] hidden items-center gap-2.5 rounded-xl border border-line bg-surface p-2 pr-3.5 shadow-[0_14px_30px_rgba(15,23,42,0.14)] sm:flex">
        <span className="grid size-8 flex-none place-items-center rounded-[9px] bg-lime-soft text-lime-strong dark:bg-primary-soft dark:text-primary-dark">
          <TrendingUp size={17} aria-hidden="true" />
        </span>
        <div>
          <strong className="block text-[0.76rem] leading-tight text-ink">Keep your streak</strong>
          <span className="text-[0.66rem] text-muted">Track progress lesson by lesson</span>
        </div>
      </div>

      <Link
        to={course ? `/courses/${course._id}` : "/courses"}
        className="absolute inset-x-4 top-16 z-[1] block rounded-[18px] bg-surface p-3 text-inherit no-underline shadow-[0_26px_50px_rgba(30,58,138,0.22)] transition duration-200 hover:-translate-y-0.5 sm:inset-x-7 min-[1024px]:inset-x-10"
      >
        <div className="relative aspect-[16/7.4] overflow-hidden rounded-xl bg-[#dbe4f5] dark:bg-surface-soft">
          <MediaImage
            src={course?.thumbnailUrl || ""}
            alt={course ? `${course.title} preview` : ""}
            className="size-full object-cover"
            width={720}
            height={405}
            eager
          />
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 py-1.5 pl-2 pr-3 text-[0.7rem] font-bold text-primary-dark shadow-md">
            <PlayCircle size={20} aria-hidden="true" />
            Preview
          </span>
        </div>
        <div className="px-1.5 pb-1.5 pt-3.5">
          <span className="text-[0.66rem] font-bold uppercase tracking-[0.05em] text-primary-dark">
            {course?.category || "Online learning"} · Most popular
          </span>
          <h3 className="mb-2 mt-1.5 font-heading text-[1rem] font-bold leading-[1.3] tracking-[-0.025em] text-ink sm:text-[1.12rem]">
            {course ? course.title : "Your next skill starts here."}
          </h3>
          <div className="flex items-center justify-between gap-2.5 text-[0.76rem] text-muted">
            <span className="inline-flex min-w-0 items-center gap-[7px]">
              <Avatar
                name={course?.educator?.name || "Forma"}
                src={course?.educator?.avatarUrl}
                size="xs"
              />
              <span className="truncate">{course?.educator?.name || "Expert educators on Forma"}</span>
            </span>
            {course && Number(course.ratingCount) > 0 ? (
              <span className="inline-flex flex-none items-center gap-1 font-bold text-ink">
                <Star size={14} fill="currentColor" aria-hidden="true" className="text-star" />
                {Number(course.ratingAverage).toFixed(1)}
              </span>
            ) : (
              <span className="inline-flex flex-none items-center gap-1 font-bold text-ink">
                <Star size={14} fill="currentColor" aria-hidden="true" className="text-star" />
                New
              </span>
            )}
          </div>
          <div className="mt-3">
            <div className="mb-2 flex justify-between gap-2.5 text-[0.7rem] text-muted">
              <span>
                {course
                  ? `${course.lessonCount} lessons · ${formatDuration(course.totalDuration)} · ${course.level}`
                  : "Self-paced video lessons"}
              </span>
              <strong className="font-bold text-ink">{course ? (isFree ? "Free" : formatPrice(course.price)) : ""}</strong>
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
    <div className="overflow-x-clip bg-surface">
      <section className="relative border-b border-line-2 bg-[linear-gradient(180deg,#f4f8ff_0%,var(--surface)_88%)] pb-12 pt-10 sm:pb-14 sm:pt-14 dark:bg-[linear-gradient(180deg,#0d1930_0%,var(--surface)_90%)]">
        <div className="wrap grid grid-cols-1 items-center gap-10 min-[1024px]:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] min-[1024px]:gap-14">
          <div className="min-w-0">
            <span className="eyebrow">Learn with working experts</span>
            <h1 className="mb-4 mt-4 font-heading text-[clamp(2.25rem,9vw,3.65rem)] font-extrabold leading-[1.04] tracking-[-0.045em] text-ink min-[1024px]:text-[clamp(2.7rem,4.2vw,3.65rem)] [&_em]:not-italic [&_em]:text-primary">
              Learn a craft.
              <br />
              Build a career
              <br />
              <em>you love.</em>
            </h1>
            <p className="mb-6 max-w-[520px] text-[0.98rem] leading-[1.68] text-muted sm:text-[1.02rem]">
              Practical video courses from educators who do the work every day.
              Learn on your schedule, track every step, and keep the skills that
              move you forward.
            </p>

            <form
              className="flex h-[54px] max-w-[560px] min-w-0 items-center gap-2 rounded-[14px] border border-line-strong bg-surface pl-3.5 pr-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.07)] transition focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/15 sm:h-[58px] sm:pl-[18px] sm:pr-2"
              onSubmit={handleSearch}
              role="search"
            >
              <Search size={20} aria-hidden="true" className="flex-none text-muted-2" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="What do you want to learn?"
                aria-label="Search courses"
                className="h-full min-w-0 flex-1 border-0 bg-transparent font-sans text-[0.9rem] text-ink outline-none placeholder:text-muted-2 sm:text-[0.95rem]"
              />
              <button type="submit" className="btn btn-primary h-10 flex-none px-3 text-[0.8rem] sm:h-[42px] sm:px-5 sm:text-[0.88rem]">
                <span className="sm:hidden">Search</span>
                <span className="hidden sm:inline">Search courses</span>
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-[0.8rem] text-muted">
              <span>Popular:</span>
              {["Development", "Design", "Data & AI", "Marketing"].map((category) => (
                <Link
                  key={category}
                  to={`/courses?category=${encodeURIComponent(category)}`}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-[0.76rem] font-semibold text-text no-underline transition-colors hover:border-primary hover:text-primary-dark"
                >
                  {category}
                </Link>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 text-[0.78rem] text-muted">
              <div className="avatar-stack" aria-hidden="true">
                <Avatar name="Maya Chen" size="sm" />
                <Avatar name="Daniel Okafor" size="sm" />
                <Avatar name="Priya Nair" size="sm" />
                <Avatar name="Alex Morgan" size="sm" />
              </div>
              <p>
                <strong className="text-ink">4.8/5</strong> average rating &nbsp;·&nbsp;{" "}
                <strong className="text-ink">{totalCourses > 0 ? formatNumber(totalCourses) : "New"}</strong>{" "}
                {totalCourses > 0 ? "courses" : "courses launching soon"} &nbsp;·&nbsp;
                self-paced &nbsp;·&nbsp; lifetime access
              </p>
            </div>
          </div>

          <HeroPreview course={featured} />
        </div>
      </section>

      <section className="border-b border-line-2 py-6" aria-label="Why learn on Forma">
        <div className="wrap grid grid-cols-2 gap-4 min-[720px]:grid-cols-4 min-[1181px]:grid-cols-[0.9fr_repeat(4,1.25fr)] min-[1181px]:gap-6">
          <span className="hidden max-w-[140px] text-[0.76rem] font-semibold leading-[1.45] text-muted min-[1181px]:block">
            Built for focused learning
          </span>
          {VALUE_POINTS.map(({ icon: Icon, title, text }) => (
            <div className="flex min-w-0 items-center gap-2.5" key={title}>
              <span className="grid size-9 flex-none place-items-center rounded-[9px] bg-primary-soft text-primary">
                <Icon size={19} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <strong className="block text-[0.78rem] leading-tight text-ink">{title}</strong>
                <p className="mt-px text-[0.7rem] leading-[1.4] text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface py-10 sm:py-[52px]" id="featured">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Learner favourites</span>
              <h2 className="text-[1.5rem] sm:text-[1.75rem]">Courses worth your evenings.</h2>
              <p className="mt-1.5 text-[0.86rem] text-muted">Start with the classes other learners are taking right now.</p>
            </div>
            <Link to="/courses" className="text-link">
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
                className="btn btn-primary btn-sm"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && courses.length === 0 && (
            <div className="empty-card">
              <span className="empty-icon">
                <GraduationCap size={26} aria-hidden="true" />
              </span>
              <h3>No courses are published yet.</h3>
              <p>
                Be the first educator to share a course. If you are exploring
                locally, run <code className="rounded-md bg-surface-soft px-1.5 py-0.5 text-[0.86em]">npm run seed</code> to load demo courses.
              </p>
              <Link to={teachTarget} className="btn btn-primary mt-2">
                Start teaching <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          )}

          {!loading && !error && courses.length > 0 && (
            <div className="grid grid-cols-1 gap-5 min-[720px]:grid-cols-2 min-[1024px]:grid-cols-3">
              {courses.map((course) => (
                <CourseCard key={course._id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-paper py-10 sm:py-[52px]" id="categories">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Find your next skill</span>
              <h2 className="text-[1.5rem] sm:text-[1.75rem]">One place. Many crafts.</h2>
              <p className="mt-1.5 text-[0.86rem] text-muted">Choose a direction and see every course in that space.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 min-[720px]:grid-cols-4 min-[720px]:gap-3.5">
            {categories.map((category) => {
              const meta = CATEGORY_ICONS[category] || { icon: Layers, tone: "blue" };
              const Icon = meta.icon;
              return (
                <Link
                  key={category}
                  to={`/courses?category=${encodeURIComponent(category)}`}
                  className="flex min-w-0 items-center gap-2.5 rounded-xl border border-line bg-surface p-3 text-ink no-underline transition duration-150 hover:-translate-y-px hover:border-line-strong hover:shadow-[var(--shadow-sm)] sm:gap-3 sm:px-4 sm:py-[15px]"
                >
                  <span className={`grid size-8 flex-none place-items-center rounded-[10px] sm:size-[38px] ${CATEGORY_TONES[meta.tone] || CATEGORY_TONES.blue}`}>
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[0.78rem] font-semibold sm:text-[0.86rem]">{category}</span>
                  <ArrowUpRight size={17} aria-hidden="true" className="hidden flex-none text-muted-2 sm:block" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-surface py-10 sm:py-[52px]" id="how-it-works">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">How Forma works</span>
              <h2 className="text-[1.5rem] sm:text-[1.75rem]">Simple on purpose.</h2>
              <p className="mt-1.5 text-[0.86rem] text-muted">No noise. Just the course, your notes and the next lesson.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 min-[720px]:grid-cols-3">
            {STEPS.map((step) => (
              <article className="rounded-[14px] border border-line bg-surface p-5 sm:p-6" key={step.number}>
                <span className="mb-4 inline-grid size-9 place-items-center rounded-[9px] bg-primary-soft text-[0.72rem] font-bold text-primary-dark">
                  {step.number}
                </span>
                <h3 className="mb-1.5 font-heading text-[1rem] font-bold tracking-[-0.015em] text-ink">{step.title}</h3>
                <p className="text-[0.84rem] leading-[1.6] text-muted">{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-surface pb-16 pt-2 sm:pb-[70px]">
        <div className="wrap">
          <div className="grid grid-cols-1 items-center gap-9 overflow-hidden rounded-[22px] bg-[linear-gradient(140deg,#101c36_0%,#17305f_60%,#1f418f_100%)] px-6 py-8 text-white/75 sm:px-9 sm:py-10 min-[900px]:grid-cols-[1.05fr_0.95fr] min-[900px]:gap-12 min-[900px]:px-12 min-[900px]:py-[46px] dark:bg-[linear-gradient(140deg,#0b1630_0%,#14294f_60%,#1b3a7a_100%)]">
            <div className="min-w-0">
              <span className="eyebrow-light">For educators</span>
              <h2 className="mb-3 mt-2.5 font-heading text-[clamp(1.6rem,2.6vw,2.2rem)] font-extrabold leading-[1.12] tracking-[-0.035em] text-white">
                You know something worth teaching.
              </h2>
              <p className="mb-5 max-w-[470px] text-[0.92rem] leading-[1.7]">
                Turn it into a course. Upload lessons, set your price, and see
                exactly how students progress and what your teaching earns.
              </p>
              <div className="mb-5 flex flex-wrap gap-2.5">
                <Link to={teachTarget} className="btn btn-lg border-transparent bg-lime text-[#1a2a08] hover:bg-lime-strong">
                  Start creating <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to={studioTarget} className="btn btn-on-dark btn-lg">
                  Open educator studio
                </Link>
              </div>
              <ul className="flex flex-col gap-2 text-[0.8rem]">
                <li className="flex items-center gap-2"><CheckCircle2 size={16} aria-hidden="true" className="flex-none text-lime" /> Direct video uploads</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={16} aria-hidden="true" className="flex-none text-lime" /> Student and earnings analytics</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={16} aria-hidden="true" className="flex-none text-lime" /> Publish when your course is ready</li>
              </ul>
            </div>

            <div className="relative min-[900px]:pl-6" aria-hidden="true">
              <div className="mx-auto w-full max-w-[340px] rounded-2xl bg-surface p-4 text-ink shadow-[0_24px_50px_rgba(3,8,20,0.4)] sm:max-w-[300px] min-[900px]:ml-auto min-[900px]:max-w-[340px]">
                <div className="mb-1.5 flex items-center justify-between text-[0.7rem] font-semibold text-muted">
                  <span>This month</span>
                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[0.62rem] font-bold text-primary-dark">Studio</span>
                </div>
                <div className="mb-3 text-[1.8rem] font-extrabold tracking-[-0.04em] text-ink">$1,284</div>
                <div className="mb-3.5 flex h-[78px] items-end gap-2">
                  {STUDIO_BARS.map((height, index) => (
                    <span
                      key={index}
                      className={`flex-1 rounded-t-[5px] ${studioBarTone(index)}`}
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2.5 border-t border-line pt-3">
                  <span className="size-7 flex-none rounded-full bg-primary-soft" />
                  <div>
                    <strong className="block text-[0.72rem] text-ink">New student enrolled</strong>
                    <span className="text-[0.64rem] text-muted">Modern React · just now</span>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-1.5 left-2 flex items-center gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-lime-strong shadow-[0_16px_34px_rgba(3,8,20,0.35)] min-[900px]:left-6">
                <Users size={17} aria-hidden="true" />
                <div>
                  <strong className="block text-[0.76rem] text-ink">+18%</strong>
                  <span className="text-[0.64rem] text-muted">completion rate</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
