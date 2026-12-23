import mongoose from 'mongoose';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { Quiz } from '../models/Quiz.js';
import { QuizAttempt } from '../models/QuizAttempt.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

async function findCourse(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Course not found.');
  const course = await Course.findById(id);
  if (!course) throw new ApiError(404, 'Course not found.');
  return course;
}

function publicQuestion(question) {
  return {
    _id: String(question._id),
    question: question.question,
    options: question.options || [],
  };
}

/** GET /api/courses/:courseId/quiz — quiz for an enrolled student (no answer key). */
export const getCourseQuiz = asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.courseId);
  const isOwner = String(course.educator) === String(req.user._id);
  const enrollment = isOwner ? null : await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (!isOwner && !enrollment) throw new ApiError(403, 'Enroll in this course to take the quiz.');

  const quiz = await Quiz.findOne({ course: course._id });
  if (!quiz || quiz.questions.length === 0) {
    return res.json({ quiz: null, attempts: [], best: null });
  }
  const attempts = await QuizAttempt.find({ quiz: quiz._id, student: req.user._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .select('score total percent passed createdAt');
  const best = attempts.reduce(
    (top, attempt) => (!top || attempt.percent > top.percent ? attempt : top),
    null
  );

  res.json({
    quiz: {
      _id: String(quiz._id),
      title: quiz.title,
      passPercent: quiz.passPercent,
      questions: quiz.questions.map(publicQuestion),
    },
    attempts: attempts.map((attempt) => ({
      _id: String(attempt._id),
      score: attempt.score,
      total: attempt.total,
      percent: attempt.percent,
      passed: attempt.passed,
      createdAt: attempt.createdAt,
    })),
    best: best
      ? {
          score: best.score,
          total: best.total,
          percent: best.percent,
          passed: best.passed,
          createdAt: best.createdAt,
        }
      : null,
  });
});

/** POST /api/courses/:courseId/quiz/attempt — grade and save an attempt. */
export const submitQuizAttempt = asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.courseId);
  const enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (!enrollment) throw new ApiError(403, 'Enroll in this course to take the quiz.');

  const quiz = await Quiz.findOne({ course: course._id });
  if (!quiz || quiz.questions.length === 0) throw new ApiError(404, 'This course has no quiz.');

  const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
  let score = 0;
  const review = quiz.questions.map((question, index) => {
    const selected = Number.isInteger(answers[index]) ? answers[index] : -1;
    const correct = selected === question.correctIndex;
    if (correct) score += 1;
    return {
      questionId: String(question._id),
      selected,
      correctIndex: question.correctIndex,
      correct,
    };
  });
  const total = quiz.questions.length;
  const percent = Math.round((score / total) * 100);
  const passed = percent >= quiz.passPercent;

  const attempt = await QuizAttempt.create({
    quiz: quiz._id,
    course: course._id,
    student: req.user._id,
    answers: quiz.questions.map((_q, index) => (Number.isInteger(answers[index]) ? answers[index] : -1)),
    score,
    total,
    percent,
    passed,
  });

  res.status(201).json({
    attempt: {
      _id: String(attempt._id),
      score,
      total,
      percent,
      passed,
      createdAt: attempt.createdAt,
    },
    passPercent: quiz.passPercent,
    review,
  });
});

/** GET /api/educator/courses/:id/quiz — full quiz with answers for the owner. */
export const getEducatorQuiz = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Course not found.');
  const course = await Course.findById(id);
  if (!course) throw new ApiError(404, 'Course not found.');
  if (String(course.educator) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only edit quizzes for your own courses.');
  }
  const quiz = await Quiz.findOne({ course: course._id });
  const attempts = await QuizAttempt.countDocuments({ course: course._id });
  res.json({
    quiz: quiz
      ? {
          title: quiz.title,
          passPercent: quiz.passPercent,
          questions: quiz.questions.map((question) => ({
            _id: String(question._id),
            question: question.question,
            options: question.options || [],
            correctIndex: question.correctIndex,
          })),
        }
      : { title: 'Course quiz', passPercent: 60, questions: [] },
    attemptCount: attempts,
  });
});

/** PUT /api/educator/courses/:id/quiz — create or replace the course quiz. */
export const saveEducatorQuiz = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Course not found.');
  const course = await Course.findById(id);
  if (!course) throw new ApiError(404, 'Course not found.');
  if (String(course.educator) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only edit quizzes for your own courses.');
  }

  const title = String(req.body.title ?? 'Course quiz').trim().slice(0, 140) || 'Course quiz';
  const rawPass = Number(req.body.passPercent ?? 60);
  const passPercent = Number.isFinite(rawPass) ? Math.min(100, Math.max(0, Math.round(rawPass))) : 60;
  const rawQuestions = Array.isArray(req.body.questions) ? req.body.questions : [];
  if (rawQuestions.length > 50) throw new ApiError(400, 'A quiz can have at most 50 questions.');

  const questions = rawQuestions.map((item, index) => {
    const question = String(item?.question ?? '').trim().slice(0, 600);
    if (!question) throw new ApiError(400, `Question ${index + 1} needs text.`);
    const options = (Array.isArray(item.options) ? item.options : [])
      .map((option) => String(option ?? '').trim().slice(0, 300))
      .filter(Boolean)
      .slice(0, 6);
    if (options.length < 2) throw new ApiError(400, `Question ${index + 1} needs at least 2 options.`);
    const correctIndex = Number.isInteger(Number(item.correctIndex)) ? Number(item.correctIndex) : 0;
    if (correctIndex < 0 || correctIndex >= options.length) {
      throw new ApiError(400, `Question ${index + 1} needs a valid correct answer.`);
    }
    return { question, options, correctIndex };
  });

  const quiz = await Quiz.findOneAndUpdate(
    { course: course._id },
    { course: course._id, title, passPercent, questions },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.json({
    quiz: {
      title: quiz.title,
      passPercent: quiz.passPercent,
      questions: quiz.questions.map((question) => ({
        _id: String(question._id),
        question: question.question,
        options: question.options || [],
        correctIndex: question.correctIndex,
      })),
    },
    message: 'Quiz saved.',
  });
});
