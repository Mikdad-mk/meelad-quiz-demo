import { Schema, models, model } from "mongoose";

const QuizConfigSchema = new Schema(
  {
    quizStartTime: { type: Date },
    quizEndTime: { type: Date },
    isActive: { type: Boolean, default: false },
    timerEnabled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const QuestionSchema = new Schema(
  {
    title: { type: String, required: true },
    subtitle: { type: String },
    options: [{ id: String, label: String }],
    correctAnswer: { type: String, required: true }, // Store the correct answer ID
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    category: { type: String, required: true }, // Add category field
  },
  { timestamps: true }
);

const ParticipantSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    answers: { type: Map, of: String, default: {} },
    correctAnswers: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    score: { type: Number, default: 0 }, // Percentage score
    completedAt: { type: Date },
    submissionTime: { type: Number, default: 0 }, // Time taken to complete quiz in seconds
    quizStartTime: { type: Date }, // When quiz was started
    isWinner: { type: Boolean, default: false }, // Whether this participant is a winner
    winnerCategory: { type: String }, // Type of winner (e.g., 'overall', 'score_group')
    violationCount: { type: Number, default: 0 },
    violations: {
      type: [
        new Schema(
          {
            type: { type: String },
            at: { type: Date },
            details: { type: String },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    banned: { type: Boolean, default: false },
    bannedReason: { type: String },
    bannedAt: { type: Date },
  },
  { timestamps: true }
);

export const QuizConfig = models.QuizConfig || model("QuizConfig", QuizConfigSchema);
export const Question = models.Question || model("Question", QuestionSchema);
// Ensure Participant model picks up new schema fields during dev hot reloads
// If an older compiled model exists without new paths, recompile it
const existingParticipantModel = models.Participant as unknown as { schema?: { paths?: Record<string, unknown> } };
if (existingParticipantModel && existingParticipantModel.schema) {
  const paths = existingParticipantModel.schema.paths || {};
  const needsRecompile = !("banned" in paths) || !("bannedReason" in paths) || !("bannedAt" in paths) || !("violationCount" in paths) || !("violations" in paths);
  if (needsRecompile) {
    delete models.Participant;
  }
}
export const Participant = models.Participant || model("Participant", ParticipantSchema);


