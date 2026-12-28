import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { User } from './models/User.js';
import { Course } from './models/Course.js';
import { additionalCoursesSeed } from './data/courseCatalog.js';

const EDUCATOR_EMAILS = [
  'maya@forma.demo',
  'daniel@forma.demo',
  'priya@forma.demo',
];

async function seedCourses() {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is missing. Add it to the .env file in the project root, then run "npm run seed:courses" again.');
  }

  await connectDB(env.mongoUri);

  const educators = await User.find({
    email: { $in: EDUCATOR_EMAILS },
    role: 'educator',
  })
    .select('_id email')
    .lean();

  if (educators.length === 0) {
    throw new Error('No demo educators found. Run "npm run seed" first, then run this command again.');
  }

  const educatorByEmail = new Map(educators.map((educator) => [educator.email, educator]));
  const missingEducatorEmails = [
    ...new Set(
      additionalCoursesSeed
        .map((course) => course.educator)
        .filter((email) => !educatorByEmail.has(email))
    ),
  ];
  const eligibleCourses = additionalCoursesSeed.filter((course) => educatorByEmail.has(course.educator));

  if (eligibleCourses.length === 0) {
    throw new Error('None of the catalog educators exist. Run "npm run seed" first, then run this command again.');
  }

  const titles = [...new Set(eligibleCourses.map((course) => course.title))];
  const educatorIds = educators.map((educator) => educator._id);
  const existingCourses = await Course.find({
    educator: { $in: educatorIds },
    title: { $in: titles },
  })
    .select('educator title')
    .lean();

  const existingKeys = new Set(
    existingCourses.map((course) => `${String(course.educator)}:${course.title}`)
  );

  const coursesToCreate = eligibleCourses
    .filter((course) => !existingKeys.has(`${String(educatorByEmail.get(course.educator)._id)}:${course.title}`))
    .map(({ educator: educatorEmail, ...data }) => ({
      ...data,
      educator: educatorByEmail.get(educatorEmail)._id,
      publishedAt: data.status === 'published' ? new Date() : null,
    }));

  const createdCourses = coursesToCreate.length
    ? await Course.insertMany(coursesToCreate)
    : [];

  console.log('\nCourse catalog update complete.');
  console.log(`  Added: ${createdCourses.length}`);
  console.log(`  Already present: ${eligibleCourses.length - createdCourses.length}`);

  if (missingEducatorEmails.length > 0) {
    console.log(`  Skipped courses for missing educators: ${missingEducatorEmails.join(', ')}`);
  }

  await mongoose.connection.close();
}

seedCourses().catch(async (error) => {
  console.error(`\nCourse seed failed: ${error.message}\n`);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
