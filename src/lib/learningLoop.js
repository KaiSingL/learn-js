// Local learning-loop state: the learner's own models and a small spaced
// review queue. Pure helpers first, storage second, mirroring quizStorage.

export const LEARNING_LOOP_STORAGE_KEY = "learnjs.learning-loop.v1";
export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14, 30];
const DAY_MS = 24 * 60 * 60 * 1000;

export function emptyLearningLoop() {
  return { models: {}, reviews: [] };
}

function cleanReview(item) {
  if (!item || typeof item !== "object") return null;
  if (typeof item.id !== "string" || !item.id) return null;
  if (typeof item.prompt !== "string" || !item.prompt) return null;
  if (typeof item.answer !== "string" || !item.answer) return null;
  const lessonId = Number(item.lessonId);
  const dueAt = Number(item.dueAt);
  const stage = Number(item.stage);
  if (!Number.isFinite(lessonId) || !Number.isFinite(dueAt)) return null;
  return {
    id: item.id,
    lessonId,
    kind: typeof item.kind === "string" ? item.kind : "question",
    prompt: item.prompt,
    answer: item.answer,
    dueAt,
    stage: Number.isFinite(stage) && stage > 0 ? Math.floor(stage) : 0,
  };
}

export function parseLearningLoop(raw) {
  if (!raw) return emptyLearningLoop();
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return emptyLearningLoop();
    const models = {};
    const sourceModels =
      parsed.models && typeof parsed.models === "object" && !Array.isArray(parsed.models)
        ? parsed.models
        : {};
    Object.keys(sourceModels).forEach(function (key) {
      if (typeof sourceModels[key] === "string" && sourceModels[key].trim()) {
        models[key] = sourceModels[key];
      }
    });
    const reviews = [];
    const seen = {};
    const sourceReviews = Array.isArray(parsed.reviews) ? parsed.reviews : [];
    sourceReviews.forEach(function (item) {
      const review = cleanReview(item);
      if (review && !seen[review.id]) {
        seen[review.id] = true;
        reviews.push(review);
      }
    });
    return { models, reviews };
  } catch (err) {
    return emptyLearningLoop();
  }
}

export function serializeLearningLoop(state) {
  return JSON.stringify({ v: 1, models: state.models, reviews: state.reviews });
}

export function readLearningLoop(storage) {
  try {
    return parseLearningLoop(storage.getItem(LEARNING_LOOP_STORAGE_KEY));
  } catch (err) {
    return emptyLearningLoop();
  }
}

export function writeLearningLoop(storage, state) {
  try {
    storage.setItem(LEARNING_LOOP_STORAGE_KEY, serializeLearningLoop(state));
    return true;
  } catch (err) {
    return false;
  }
}

export function clearLearningLoop(storage) {
  try {
    storage.removeItem(LEARNING_LOOP_STORAGE_KEY);
    return true;
  } catch (err) {
    return false;
  }
}

// A new or missed item returns tomorrow. Re-scheduling the same id replaces
// the old entry instead of stacking duplicates.
export function scheduleReview(state, review, now) {
  const at = typeof now === "number" ? now : Date.now();
  const next = {
    id: review.id,
    lessonId: review.lessonId,
    kind: review.kind || "question",
    prompt: review.prompt,
    answer: review.answer,
    stage: 0,
    dueAt: at + REVIEW_INTERVAL_DAYS[0] * DAY_MS,
  };
  return {
    models: state.models,
    reviews: state.reviews
      .filter(function (item) {
        return item.id !== next.id;
      })
      .concat([next]),
  };
}

export function gradeReview(state, reviewId, remembered, now) {
  const at = typeof now === "number" ? now : Date.now();
  return {
    models: state.models,
    reviews: state.reviews.map(function (item) {
      if (item.id !== reviewId) return item;
      if (!remembered) {
        return { ...item, stage: 0, dueAt: at + REVIEW_INTERVAL_DAYS[0] * DAY_MS };
      }
      const stage = Math.min(item.stage + 1, REVIEW_INTERVAL_DAYS.length - 1);
      return { ...item, stage, dueAt: at + REVIEW_INTERVAL_DAYS[stage] * DAY_MS };
    }),
  };
}

export function dueReviews(state, now) {
  const at = typeof now === "number" ? now : Date.now();
  return state.reviews
    .filter(function (item) {
      return item.dueAt <= at;
    })
    .sort(function (a, b) {
      return a.dueAt - b.dueAt;
    });
}

export function removeReview(state, reviewId) {
  return {
    models: state.models,
    reviews: state.reviews.filter(function (item) {
      return item.id !== reviewId;
    }),
  };
}

// Save a My note with its recall review as one decision: an unchanged
// save changes nothing (and must not reschedule), clearing the note
// clears its review, and a changed note schedules a fresh recall.
export function applyModelSave(state, lessonId, title, text, now) {
  const model = String(text || "").trim();
  const existing = state.models[String(lessonId)] || "";
  if (model === existing) return { state: state, changed: false, cleared: false };
  let next = saveModel(state, lessonId, model);
  if (!model) {
    next = removeReview(next, "model:" + lessonId);
    return { state: next, changed: true, cleared: true };
  }
  next = scheduleReview(
    next,
    {
      id: "model:" + lessonId,
      lessonId: lessonId,
      kind: "model",
      prompt: "Explain Lesson " + lessonId + ", " + title + ", in your own words.",
      answer: model,
    },
    now
  );
  return { state: next, changed: true, cleared: false };
}

export function saveModel(state, lessonId, text) {
  const models = { ...state.models };
  const trimmed = text.trim();
  if (trimmed) models[String(lessonId)] = trimmed;
  else delete models[String(lessonId)];
  return { models, reviews: state.reviews };
}
