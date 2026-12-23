import mongoose from "mongoose";
import { CATEGORIES, LEVELS } from "../config/constants.js";

const lessonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      maxlength: [140, "Lesson title cannot be longer than 140 characters"],
      default: "",
    },
    description: {
      type: String,
      trim: true,
      maxlength: [
        2000,
        "Lesson description cannot be longer than 2000 characters",
      ],
      default: "",
    },
    videoUrl: {
      type: String,
      trim: true,
      default: "",
    },
    videoFileId: {
      type: String,
      trim: true,
      default: "",
    },
    thumbnailUrl: {
      type: String,
      trim: true,
      default: "",
    },
    duration: {
      type: Number,
      min: [0, "Duration cannot be negative"],
      max: [10000, "Duration is too large"],
      default: 0,
    },
    isPreview: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true },
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
      maxlength: [100, "Course title cannot be longer than 100 characters"],
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [160, "Subtitle cannot be longer than 160 characters"],
      default: "",
    },
    description: {
      type: String,
      trim: true,
      maxlength: [8000, "Description cannot be longer than 8000 characters"],
      default: "",
    },
    category: {
      type: String,
      enum: {
        values: CATEGORIES,
        message: "Choose a valid category",
      },
      default: "Development",
    },
    level: {
      type: String,
      enum: {
        values: LEVELS,
        message: "Choose a valid level",
      },
      default: "Beginner",
    },
    thumbnailUrl: {
      type: String,
      trim: true,
      default: "",
    },
    thumbnailFileId: {
      type: String,
      trim: true,
      default: "",
    },
    price: {
      type: Number,
      min: [0, "Price cannot be negative"],
      max: [9999, "Price cannot be more than 9999"],
      default: 0,
    },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },
    lessons: {
      type: [lessonSchema],
      default: [],
    },
    outcomes: {
      type: [String],
      default: [],
    },
    educator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    enrollmentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

courseSchema.index({ status: 1, createdAt: -1 });
courseSchema.index({ status: 1, enrollmentCount: -1 });

courseSchema.set("toJSON", {
  transform(_doc, ret) {
    return ret;
  },
});

export const Course = mongoose.model("Course", courseSchema);
