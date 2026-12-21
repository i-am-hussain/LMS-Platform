/**
 * Seed demo content so you can explore Forma right away:
 *   npm run seed
 *
 * Creates 3 educators, 10 students, 10 courses (9 published + 1 draft) and
 * enrollments spread across the last six months. All demo accounts use the
 * password "Password123!".
 *
 * Thumbnails come from Unsplash and lesson videos are public sample clips.
 * Your own uploads go through ImageKit.
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { User } from './models/User.js';
import { Course } from './models/Course.js';
import { Enrollment } from './models/Enrollment.js';

const DEMO_PASSWORD = 'Password123!';

const VIDEOS = [
  'https://ik.imagekit.io/demo/sample-video.mp4',
  'https://media.w3.org/2010/05/sintel/trailer.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
];

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;

const educatorsSeed = [
  {
    name: 'Maya Chen',
    email: 'maya@forma.demo',
    headline: 'Product designer & front-end engineer',
    bio: 'Maya has shipped interfaces for startups and large product teams for ten years. She teaches the practical parts of design and front-end work: clear layouts, reusable components and shipping without fear.',
  },
  {
    name: 'Daniel Okafor',
    email: 'daniel@forma.demo',
    headline: 'Data scientist & AI educator',
    bio: 'Daniel turns messy data into useful decisions. He has taught Python and machine learning to thousands of learners and believes you learn best by building small, real things.',
  },
  {
    name: 'Priya Nair',
    email: 'priya@forma.demo',
    headline: 'Brand strategist & storytelling coach',
    bio: 'Priya helps founders and creators find words and pictures that people remember. Her courses mix timeless storytelling ideas with today’s channels and tools.',
  },
];

const studentsSeed = [
  ['Alex Morgan', 'alex@forma.demo'],
  ['Jordan Lee', 'jordan@forma.demo'],
  ['Sam Patel', 'sam@forma.demo'],
  ['Taylor Brooks', 'taylor@forma.demo'],
  ['Riley Kim', 'riley@forma.demo'],
  ['Casey Nguyen', 'casey@forma.demo'],
  ['Morgan Diaz', 'morgan@forma.demo'],
  ['Jamie Fowler', 'jamie@forma.demo'],
  ['Avery Singh', 'avery@forma.demo'],
  ['Quinn Carter', 'quinn@forma.demo'],
];

function lessons(prefix, items) {
  return items.map(([title, description, duration, isPreview = false], index) => ({
    title,
    description,
    duration,
    isPreview,
    videoUrl: VIDEOS[index % VIDEOS.length],
    videoFileId: '',
    thumbnailUrl: '',
  }));
}

const coursesSeed = [
  {
    educator: 'maya@forma.demo',
    title: 'Modern React: Build Real Interfaces',
    subtitle: 'Go from components to complete, production-ready UIs.',
    category: 'Development',
    level: 'Intermediate',
    price: 49.99,
    status: 'published',
    thumbnailUrl: img('photo-1461749280684-dccba630e2f6'),
    description:
      'Learn how modern React apps are built in the real world. You will plan a UI, break it into components, manage state with hooks, fetch data safely and structure a project that stays easy to change. Each lesson is short, focused and made for busy learners.',
    outcomes: [
      'Break a design into small, reusable React components',
      'Use hooks for state, side effects and shared data',
      'Fetch API data and show helpful loading and error states',
      'Structure routes and layouts for a multi-page app',
      'Spot common performance problems before they ship',
    ],
    lessons: lessons('react', [
      ['Thinking in components', 'See how a screen becomes a tree of small, reusable pieces.', 8, true],
      ['State and events without the confusion', 'Use useState and event handlers to make interfaces respond.', 12],
      ['Effects and data fetching', 'Load data at the right time and handle every state gracefully.', 14],
      ['Composition and custom hooks', 'Share logic between components without repeating yourself.', 11],
      ['Shipping a fast, accessible build', 'Measure what matters and remove the bumps before launch.', 13],
    ]),
  },
  {
    educator: 'maya@forma.demo',
    title: 'UI Design Foundations: Layout, Type & Color',
    subtitle: 'A calm, practical system for interfaces that feel right.',
    category: 'Design',
    level: 'Beginner',
    price: 34.99,
    status: 'published',
    thumbnailUrl: img('photo-1561070791-2526d30994b5'),
    description:
      'Good interface design is not about decoration. It is about hierarchy, spacing and clear choices. This course gives you a repeatable system for layout, type and color so your screens look intentional and work well on every size.',
    outcomes: [
      'Build layouts with spacing, alignment and a clear grid',
      'Pair typefaces and set a readable type scale',
      'Create a color system with accessible contrast',
      'Design simple components that stay consistent',
      'Give useful, kind feedback on design work',
    ],
    lessons: lessons('ui', [
      ['Why hierarchy beats decoration', 'Learn what the eye notices first and how to use that.', 7, true],
      ['Spacing, grids and rhythm', 'Make layouts feel steady with a small set of rules.', 10],
      ['Type that is easy to read', 'Choose fonts, sizes and line lengths with confidence.', 9],
      ['Color with contrast and purpose', 'Build a palette that works for everyone.', 11],
    ]),
  },
  {
    educator: 'maya@forma.demo',
    title: 'Figma to Front-End: A Practical Workflow',
    subtitle: 'Hand off designs that developers actually thank you for.',
    category: 'Design',
    level: 'Intermediate',
    price: 0,
    status: 'published',
    thumbnailUrl: img('photo-1586717791821-3f44a563fa4c'),
    description:
      'A free, hands-on class about the space between design and code. You will prepare a Figma file, name layers properly, measure spacing, export assets and turn a small landing page into clean HTML and CSS. A great first step before a bigger build.',
    outcomes: [
      'Organise Figma layers and components for hand-off',
      'Measure spacing and type so nothing gets lost in translation',
      'Export images and icons at the right sizes',
      'Turn a design into semantic HTML and modern CSS',
    ],
    lessons: lessons('figma', [
      ['The hand-off mindset', 'What developers need from a design file to move fast.', 6, true],
      ['Layers, components and naming', 'Make your file easy to read for someone else.', 9],
      ['Measuring and exporting', 'Use a simple spacing system and export clean assets.', 8],
      ['From frame to page', 'Build the layout with semantic HTML and CSS.', 12],
    ]),
  },
  {
    educator: 'daniel@forma.demo',
    title: 'Python for Data Analysis',
    subtitle: 'Clean, explore and explain real data with pandas.',
    category: 'Data & AI',
    level: 'Beginner',
    price: 44.99,
    status: 'published',
    thumbnailUrl: img('photo-1551288049-bebda4e38f71'),
    description:
      'Start with a spreadsheet-sized question and finish with a clear answer. You will load real datasets, fix messy values, group and compare results, and make charts that tell one honest story. No prior Python experience is needed.',
    outcomes: [
      'Load data from CSV and Excel into pandas',
      'Clean missing and inconsistent values safely',
      'Group, join and summarise tables',
      'Choose the right chart for your question',
      'Present findings in a short, clear report',
    ],
    lessons: lessons('python', [
      ['Your first notebook', 'Run Python, load a CSV and look around.', 9, true],
      ['Cleaning messy data', 'Handle blanks, duplicates and odd types.', 12],
      ['Grouping and summarising', 'Turn rows into answers with groupby.', 13],
      ['Merging tables', 'Join datasets without losing or duplicating rows.', 10],
      ['Charts that tell the truth', 'Pick simple visuals that support your point.', 11],
    ]),
  },
  {
    educator: 'daniel@forma.demo',
    title: 'AI Agents Explained: From Prompts to Workflows',
    subtitle: 'Understand how agents plan, use tools and stay useful.',
    category: 'Data & AI',
    level: 'Intermediate',
    price: 59.99,
    status: 'published',
    thumbnailUrl: img('photo-1677442136019-21780ecad995'),
    description:
      'Cut through the hype and learn how AI agents actually work. We will look at prompts, tool use, memory and guardrails, then design a small assistant that helps with a real task. You will leave knowing what agents can do well and where a human must stay in the loop.',
    outcomes: [
      'Explain the loop behind an AI agent in plain words',
      'Write prompts with clear goals and limits',
      'Decide when an agent should use a tool',
      'Design simple guardrails and human review steps',
      'Evaluate whether an agent is actually helping',
    ],
    lessons: lessons('ai', [
      ['What makes an agent an agent?', 'Goals, tools, memory and a loop.', 8, true],
      ['Prompts that set good boundaries', 'Give clear goals, context and limits.', 10],
      ['Tools, memory and planning', 'How models take actions and remember what happened.', 12],
      ['Guardrails and human review', 'Keep quality high when the work matters.', 11],
    ]),
  },
  {
    educator: 'daniel@forma.demo',
    title: 'Public Speaking with Confidence',
    subtitle: 'A free short course for talks that feel like you.',
    category: 'Personal Growth',
    level: 'Beginner',
    price: 0,
    status: 'published',
    thumbnailUrl: img('photo-1475721027785-f74eccf877e2'),
    description:
      'Most people do not need to become performers. They need a simple structure and a few ways to steady their nerves. This free course walks through preparing a short talk, opening with clarity, handling questions and using your voice and body with purpose.',
    outcomes: [
      'Structure a short talk in minutes',
      'Open with a clear, memorable line',
      'Use breathing and pauses to steady yourself',
      'Handle questions when you do not know the answer',
    ],
    lessons: lessons('speak', [
      ['Start with one sentence', 'Find the single idea your talk must land.', 5, true],
      ['A structure you can trust', 'Open, three points, close. Keep it simple.', 8],
      ['Voice, pace and pauses', 'Use your breath to sound more like yourself.', 7],
      ['Questions and curveballs', 'Stay calm and useful when the plan changes.', 6],
    ]),
  },
  {
    educator: 'priya@forma.demo',
    title: 'Content Marketing That Compounds',
    subtitle: 'Publish less, matter more, and build an audience that returns.',
    category: 'Marketing',
    level: 'Beginner',
    price: 29.99,
    status: 'published',
    thumbnailUrl: img('photo-1533750349088-cd871a92f312'),
    description:
      'Stop chasing every new channel. This course helps you choose a few topics you can own, create useful content consistently and measure what actually brings people back. You will leave with a simple 30-day publishing plan.',
    outcomes: [
      'Choose a focused content territory',
      'Turn one idea into several useful pieces',
      'Write headlines and openings people care about',
      'Measure returning readers instead of vanity numbers',
      'Plan a realistic month of publishing',
    ],
    lessons: lessons('content', [
      ['Own a small, useful territory', 'Pick topics you can be the clearest voice on.', 7, true],
      ['One idea, many pieces', 'Repurpose without sounding repetitive.', 9],
      ['Headlines and honest hooks', 'Earn attention without tricking anyone.', 8],
      ['A simple monthly plan', 'Make publishing fit into a busy week.', 10],
    ]),
  },
  {
    educator: 'priya@forma.demo',
    title: 'Photography Essentials: Light, Framing, Story',
    subtitle: 'Make better photos with whatever camera you already own.',
    category: 'Photography',
    level: 'Beginner',
    price: 24.99,
    status: 'published',
    thumbnailUrl: img('photo-1516035069371-29a1b244cc32'),
    description:
      'A camera is a tool for paying attention. In four short lessons you will learn to read light, frame with intent, choose a moment and edit gently. The ideas work for a phone, a mirrorless camera or anything in between.',
    outcomes: [
      'Read soft and hard light before you shoot',
      'Frame with intent using simple composition rules',
      'Capture moments that say something',
      'Edit photos gently and consistently',
    ],
    lessons: lessons('photo', [
      ['See the light first', 'Soft, hard, warm, cool: train your eye.', 6, true],
      ['Framing with intent', 'Use lines, space and scale on purpose.', 9],
      ['Waiting for the moment', 'Anticipate action instead of chasing it.', 8],
      ['A gentle edit', 'Make small changes that keep the photo honest.', 7],
    ]),
  },
  {
    educator: 'priya@forma.demo',
    title: 'The Art of Clear Writing',
    subtitle: 'Short, useful lessons for emails, essays and posts.',
    category: 'Writing',
    level: 'Beginner',
    price: 19.99,
    status: 'published',
    thumbnailUrl: img('photo-1455390582262-044cdead277a'),
    description:
      'Clear writing is a kindness to your reader. This course covers the habits behind good sentences: knowing your point, cutting what does not help, choosing plain words and editing with fresh eyes. Useful for work, study and the internet.',
    outcomes: [
      'Find the one point of a piece before drafting',
      'Cut filler without losing warmth',
      'Write openings that respect the reader’s time',
      'Edit your own work with a simple checklist',
    ],
    lessons: lessons('writing', [
      ['Know your one point', 'If the reader remembers one thing, what is it?', 5, true],
      ['Cut the filler', 'Shorten without making it cold.', 7],
      ['Openings that respect time', 'Get to the useful part quickly.', 6],
      ['The editing checklist', 'Four passes that catch most problems.', 8],
    ]),
  },
  {
    educator: 'daniel@forma.demo',
    title: 'Brand Strategy for Small Teams',
    subtitle: 'A draft course — publish it from the educator studio.',
    category: 'Business',
    level: 'Intermediate',
    price: 39.99,
    status: 'draft',
    thumbnailUrl: img('photo-1554224155-6726b3ff858f'),
    description:
      'This draft shows how a work-in-progress course looks in the educator studio. Add a description, record the lessons and publish when you are ready.',
    outcomes: [
      'Define who you serve and why they choose you',
      'Write a simple positioning statement',
      'Turn strategy into everyday decisions',
    ],
    lessons: lessons('brand', [
      ['Who are you really for?', 'A draft lesson about choosing a clear audience.', 7, true],
      ['Positioning in one sentence', 'A draft lesson about making a promise you can keep.', 9],
    ]),
  },
];

async function seed() {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is missing. Add it to the .env file in the project root, then run "npm run seed" again.');
  }

  await connectDB(env.mongoUri);

  // Remove previous demo data only. Real accounts and courses are left alone.
  const demoUsers = await User.find({ email: /@forma\.demo$/ }).select('_id').lean();
  const demoUserIds = demoUsers.map((user) => user._id);
  const demoCourses = await Course.find({ educator: { $in: demoUserIds } }).select('_id').lean();
  const demoCourseIds = demoCourses.map((course) => course._id);

  await Enrollment.deleteMany({
    $or: [{ student: { $in: demoUserIds } }, { course: { $in: demoCourseIds } }],
  });
  await Course.deleteMany({ _id: { $in: demoCourseIds } });
  await User.deleteMany({ _id: { $in: demoUserIds } });

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const educators = await User.insertMany(
    educatorsSeed.map((educator) => ({ ...educator, password: passwordHash, role: 'educator' }))
  );
  const students = await User.insertMany(
    studentsSeed.map(([name, email]) => ({ name, email, password: passwordHash, role: 'student' }))
  );

  const educatorByEmail = new Map(educators.map((educator) => [educator.email, educator]));

  const courses = [];
  for (const seedCourse of coursesSeed) {
    const { educator: educatorEmail, ...data } = seedCourse;
    const course = await Course.create({
      ...data,
      educator: educatorByEmail.get(educatorEmail)._id,
      publishedAt: data.status === 'published' ? new Date() : null,
    });
    courses.push(course);
  }

  const publishedCourses = courses.filter((course) => course.status === 'published');
  const now = new Date();
  const enrollmentsToCreate = [];

  students.forEach((student, studentIndex) => {
    // Each student takes three different published courses.
    for (let slot = 0; slot < 3; slot += 1) {
      const course = publishedCourses[(studentIndex * 2 + slot * 3) % publishedCourses.length];
      const monthsAgo = (studentIndex * 2 + slot) % 6;
      const day = Math.min(20, 1 + ((studentIndex * 3 + slot * 5) % 24));
      const enrolledAt = new Date(now.getFullYear(), now.getMonth() - monthsAgo, day, 10 + slot, 0, 0);
      if (enrolledAt > now) enrolledAt.setTime(now.getTime() - 86400000);

      const lessonIds = course.lessons.map((lesson) => lesson._id);
      const fraction = slot === 0 ? 1 : slot === 1 ? 0.5 : 0.25;
      const completeCount = Math.max(1, Math.floor(lessonIds.length * fraction));
      const completedLessons = lessonIds.slice(0, completeCount).map((lessonId, index) => ({
        lessonId,
        completedAt: new Date(enrolledAt.getTime() + (index + 1) * 86400000),
      }));
      const lastAccessedAt = new Date(
        Math.min(now.getTime(), enrolledAt.getTime() + (completeCount + 1) * 86400000)
      );

      enrollmentsToCreate.push({
        student: student._id,
        course: course._id,
        amountPaid: course.price,
        paymentMethod: course.price > 0 ? 'demo' : 'free',
        completedLessons,
        lastLessonId: lessonIds[Math.max(0, completeCount - 1)],
        enrolledAt,
        lastAccessedAt,
        completedAt: completeCount === lessonIds.length ? completedLessons[completedLessons.length - 1].completedAt : null,
      });
    }
  });

  await Enrollment.insertMany(enrollmentsToCreate);

  // Keep the denormalised counter in sync with real enrollment records.
  for (const course of courses) {
    const count = enrollmentsToCreate.filter((item) => String(item.course) === String(course._id)).length;
    await Course.updateOne({ _id: course._id }, { $set: { enrollmentCount: count } });
  }

  console.log('\nDemo data ready.');
  console.log(`  Courses: ${courses.length} (${publishedCourses.length} published, ${courses.length - publishedCourses.length} draft)`);
  console.log(`  Enrollments: ${enrollmentsToCreate.length}`);
  console.log('\nLog in with:');
  console.log('  Educator  maya@forma.demo / Password123!');
  console.log('  Educator  daniel@forma.demo / Password123!');
  console.log('  Educator  priya@forma.demo / Password123!');
  console.log('  Student   alex@forma.demo / Password123!\n');

  await mongoose.connection.close();
}

seed().catch(async (error) => {
  console.error(`\nSeed failed: ${error.message}\n`);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
