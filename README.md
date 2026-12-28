# Forma — Full-Stack LMS Platform

Forma is a complete learning platform where **students** find courses, enroll, watch lessons and track progress, and **educators** create courses, upload videos, publish them and follow students, progress and earnings.

Built with **React (Vite)**, **Node.js + Express**, **MongoDB (Mongoose)**, and **ImageKit** for image optimization, video storage, upload signatures and the ImageKit Video Player.

---

## 1. What is included

| Area | What works |
| --- | --- |
| **Authentication** | Email + password sign up and login, JWT sessions, student and educator roles, protected routes, password hashing with bcrypt. |
| **Course catalog** | Public catalog with search (title, description, category, educator), category chips, level and price filters, sorting and pagination. |
| **Course pages** | Outcomes, description, curriculum with free-preview lessons, educator profile, preview player, sticky purchase card. |
| **Enrollment** | Free courses enroll instantly. Paid courses use a clearly labeled **demo checkout** (see section 7). |
| **Learning player** | Lesson sidebar, ImageKit Video Player for ImageKit-hosted videos, "Mark as complete", remembered last lesson, progress bar, completion state. |
| **Student dashboard** | In-progress and completed courses, progress, next lesson, lessons finished, lesson time completed, recommended courses. |
| **Educator studio** | Earnings, student and completion stats, 6-month earnings chart, recent enrollments, course management. |
| **Course editor** | Draft/publish workflow, thumbnail upload, outcomes, lesson builder with reorder, preview toggle, duration, direct ImageKit video uploads, pricing, publishing checklist. |
| **Analytics** | Per-course revenue, students, completion rate, average progress, 6-month chart, lesson-by-lesson completion, student progress table. |
| **ImageKit** | Direct browser uploads with server-signed auth, image resizing/quality/format optimization via `@imagekit/react`, and ImageKit Video Player (`@imagekit/video-player`) for uploaded and ImageKit-hosted videos. |
| **Demo data** | Optional seed with 3 educators, 10 students, 46 courses (45 published + 1 draft) and enrollments across 6 months. `npm run seed:courses` appends the expanded catalog without replacing existing data. |

---

## 2. Quick start

**Requirements:** Node.js 20.19+ (Node 22 or newer recommended) and a MongoDB database (Atlas or local).

```bash
# 1. Install all workspace dependencies (server + client)
npm install

# 2. Paste your environment variables into .env in this folder
#    (see section 3 below; .env.example is the template)

# 3. Optional but recommended: add demo courses and accounts
npm run seed

# 4. Start the API and the React dev server together
npm run dev
```

Open **http://localhost:5173**.

- API: http://localhost:5000
- React dev server: http://localhost:5173 (proxies `/api` to port 5000)

### Production-style run (one server)

```bash
npm run build     # builds client/dist
npm start         # Express serves the API and client/dist on PORT (default 5000)
```

Open http://localhost:5000.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the API with file watching and the Vite dev server. |
| `npm run seed` | Adds demo educators, students, courses and enrollments. Safe to run again: it only replaces `@forma.demo` data. |
| `npm run seed:courses` | Adds the expanded course catalog without deleting existing courses. Safe to run again. |
| `npm run build` | Builds the React app into `client/dist`. |
| `npm start` | Starts the production API server and serves `client/dist` when present. |

---

## 3. Environment variables

Paste your values into the **`.env` file in the project root**. The server reads this file; the browser receives only the public ImageKit settings from `GET /api/config`.

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port. Defaults to `5000`. |
| `MONGO_URI` | **Yes** | MongoDB connection string. Example: `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/forma?retryWrites=true&w=majority` |
| `JWT_SECRET` | **Yes** | A long random string used to sign login tokens. |
| `CLIENT_URL` | No | React dev URL for CORS. Defaults to `http://localhost:5173`. |
| `IMAGEKIT_PUBLIC_KEY` | For uploads | ImageKit public API key (`public_...`). Safe to expose to the browser. |
| `IMAGEKIT_PRIVATE_KEY` | For uploads | ImageKit private API key (`private_...`). Used only on the server to sign uploads. Never commit it. |
| `IMAGEKIT_URL_ENDPOINT` | For uploads | ImageKit URL endpoint, e.g. `https://ik.imagekit.io/your_imagekit_id`. |

The app still runs **without ImageKit keys** for local testing: the course editor shows a link field instead of upload buttons, and every lesson uses a normal HTML5 video element. Add the three ImageKit values and restart the server to turn on uploads and the ImageKit Video Player for videos hosted on your ImageKit endpoint. Lessons that use a video link from another host always play in the HTML5 player.

`.env` is listed in `.gitignore`. Do not commit real keys.

### MongoDB Atlas in 4 steps

1. Create a free cluster at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas).
2. Add a database user (Database Access) and allow your IP (Network Access).
3. Choose **Connect → Drivers** and copy the connection string.
4. Replace the password placeholder and add a database name (`/forma`) before the `?`, then paste it as `MONGO_URI` in `.env`.

The server fails fast with a clear message when `MONGO_URI` or `JWT_SECRET` is missing.

### ImageKit in 3 steps

1. Create an account at [imagekit.io](https://imagekit.io) and open **Developer Options → API Keys**.
2. Copy the **Public key**, **Private key** and **URL endpoint** into `.env`.
3. Restart the server (`npm run dev` or `npm start`). Your ImageKit URL endpoint looks like `https://ik.imagekit.io/your_id`; the ID after the slash is used by the video player.

How uploads work:

1. The educator picks a file in the course editor.
2. The browser asks `GET /api/imagekit/auth` (educator login required) for a short-lived `token`, `expire` and `signature`.
3. The browser uploads the file **directly to ImageKit** with `upload()` from `@imagekit/react`. Large videos never pass through the Express server.
4. The returned `url` and `fileId` are saved with the course when the educator saves.

Uploaded files are stored in ImageKit under `/forma/courses/<courseId>/thumbnail` and `/forma/courses/<courseId>/lessons`.

---

## 4. Demo accounts

Run `npm run seed` first. All demo accounts use the password **`Password123!`**.

| Role | Email |
| --- | --- |
| Educator | `maya@forma.demo` |
| Educator | `daniel@forma.demo` |
| Educator | `priya@forma.demo` |
| Student | `alex@forma.demo` |

The login page has **Student demo** and **Educator demo** buttons that fill these details for you. The other seeded students (`jordan@forma.demo`, `sam@forma.demo`, etc.) share the same password and exist to make analytics realistic.

Seed thumbnails come from Unsplash and seed lesson videos are public sample clips (ImageKit demo video, W3C, MDN). Your own uploads use ImageKit.

---

## 5. Project structure

```
.
├── .env                     # Your environment variables (gitignored)
├── .env.example             # Template with comments
├── package.json             # Workspace scripts (dev, build, start, seed)
├── server/
│   ├── package.json
│   └── src/
│       ├── server.js        # Starts the API after checking env + MongoDB
│       ├── app.js           # Express app, routes, static client, errors
│       ├── seed.js          # Demo data
│       ├── config/          # env, database, constants, ImageKit client
│       ├── models/          # User, Course (with lessons), Enrollment
│       ├── middleware/      # JWT auth, role guard, error handler
│       ├── controllers/     # auth, config, courses, enrollments, educator
│       ├── routes/          # /api/auth, /api/courses, ...
│       └── utils/           # serializers, progress calculations, JWT helper
└── client/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx, App.jsx, index.css
        ├── api/client.js
        ├── context/         # Auth, public config, toasts
        ├── components/      # Navbar, CourseCard, VideoPlayer, ImageKitUpload, ...
        ├── pages/           # Home, Courses, CourseDetail, Learn, Dashboard, ...
        ├── styles/          # CSS split by area
        └── utils/format.js
```

### Data model

- **User** — name, email, hashed password, role (`student` | `educator`), headline, bio, avatarUrl.
- **Course** — title, subtitle, description, category, level, thumbnail, price, status (`draft` | `published`), outcomes, `educator`, embedded `lessons`, `enrollmentCount`, `publishedAt`.
- **Lesson** (embedded) — title, description, `videoUrl`, `videoFileId`, thumbnail, duration (minutes), `isPreview`.
- **Enrollment** — `student`, `course`, `amountPaid`, `paymentMethod` (`free` | `demo`), `completedLessons`, `lastLessonId`, timestamps. Unique per student + course.

Progress is calculated from completed lessons against the current lesson list, so editing the curriculum keeps progress accurate.

### API overview

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check. |
| `GET` | `/api/config` | Public | ImageKit public settings, categories, levels, currency. |
| `GET` | `/api/imagekit/auth` | Educator | Short-lived upload signature. |
| `POST` | `/api/auth/register` | Public | Create a student or educator account. |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT. |
| `GET` | `/api/auth/me` | Logged in | Current user. |
| `PATCH` | `/api/auth/me` | Logged in | Update name, headline, bio, avatar URL. |
| `GET` | `/api/courses` | Public | Search, filter, sort and page published courses. |
| `GET` | `/api/courses/:id` | Public / optional login | Course detail. Locked lesson video URLs are withheld. |
| `POST` | `/api/courses` | Educator | Create a draft or publish. |
| `PUT` | `/api/courses/:id` | Owner | Edit, publish or unpublish. |
| `DELETE` | `/api/courses/:id` | Owner | Delete only when no students are enrolled. |
| `POST` | `/api/enrollments` | Logged in | Enroll in a published course. |
| `GET` | `/api/enrollments/mine` | Logged in | Enrolled courses with progress. |
| `PATCH` | `/api/enrollments/:courseId/progress` | Enrolled student | Mark complete/incomplete and remember the last lesson. |
| `GET` | `/api/educator/overview` | Educator | Studio stats, 6-month chart, courses, recent enrollments. |
| `GET` | `/api/educator/courses/:id/analytics` | Owner | Course analytics with lessons and student rows. |

---

## 6. Publishing rules

A course can be saved as a **draft** as soon as it has a title. To **publish**, it needs:

- a title of at least 3 characters,
- a description of at least 20 characters,
- a thumbnail,
- at least one lesson, and
- every started lesson must have a title, a video and a duration greater than 0.

Unpublishing a course removes it from the catalog and stops new enrollments. Students already enrolled keep access to their lessons. Courses with enrolled students cannot be deleted.

---

## 7. Demo checkout and earnings (important)

Paid enrollment is intentionally a **demo checkout**. When a student confirms, Forma:

- creates the enrollment,
- records `amountPaid = course.price` and `paymentMethod = "demo"`,
- increments the course enrollment count, and
- includes the amount in the educator's revenue, earnings chart and course analytics.

**No real payment is processed and no money moves.** The UI says this clearly on the purchase card and in the checkout dialog. To charge real money, replace the `enroll` handler in `server/src/controllers/enrollment.controller.js` with a payment provider flow (for example Stripe Checkout or Razorpay) and create the enrollment from the provider's verified webhook instead of directly from the browser request.

Other production notes:

- **Video access:** The API hides locked lesson `videoUrl` values from non-enrolled users, but ImageKit media URLs are public by default. For a strict paywall, mark videos private in ImageKit and serve signed URLs to enrolled students.
- **Upload size:** The editor limits images to 5 MB and videos to 500 MB. ImageKit plan limits still apply.
- **Tokens:** Login tokens last 7 days and are stored in `localStorage`.
- **Deleting media:** Removing a lesson or course removes its database record. It does not delete files from your ImageKit media library.
- **No password reset or email verification yet.** Add an email provider before a public launch.
- **Sample seed videos** are public clips from other hosts. Upload your own lessons through ImageKit for real courses.

---

## 8. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Missing required environment variable: MONGO_URI, JWT_SECRET` | Paste both values in `.env` in the project root, then restart. |
| MongoDB connection timeout | Check the Atlas user password, database user permissions and Network Access IP allowlist. |
| Login page demo buttons fail | Run `npm run seed` against the same `MONGO_URI`. |
| Upload buttons are disabled or missing | Add all three `IMAGEKIT_*` variables and restart the server. Check the server log for ImageKit errors. |
| Upload fails with 401/403 | Recheck the ImageKit public key, private key and URL endpoint; make sure you are logged in as an educator. |
| Video does not play | Use a direct video URL (MP4/WebM) when pasting a link. Check that the URL is reachable in a browser tab. |
| `npm start` shows an API 404 for the site | Run `npm run build` first so `client/dist` exists, then start again. |

---

## 9. Ideas for the next version

- Real payments with webhooks and educator payouts
- Quizzes, assignments and certificates
- Reviews and ratings
- Course wishlists and coupons
- Profile page with avatar upload
- Email verification and password reset
- Code-splitting the ImageKit video player for a smaller first load
