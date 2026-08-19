/* ==========================================================================
   storage.js
   Small wrapper around localStorage for saving the child's progress.
   Everything is namespaced under "dca_" (Draw Cute Animals) so it never
   collides with other sites.
   ========================================================================== */

const STORAGE_KEY = "dca_progress_v1";

const DEFAULT_PROGRESS = {
  stars: 0,
  quizScore: 0,
  quizBest: 0,
  quizAnswered: 0,
  completedDrawings: [],   // animal ids finished in Draw mode
  completedColorings: [],  // animal ids finished in Color mode
  achievements: [],        // achievement ids unlocked
  soundOn: true,
  musicOn: true,
  lastDrawings: {},        // animalId -> dataURL of saved sketch
};

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_PROGRESS, ...parsed };
  } catch (e) {
    console.warn("Could not read saved progress, starting fresh.", e);
    return { ...DEFAULT_PROGRESS };
  }
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {
    console.warn("Could not save progress (storage may be full/disabled).", e);
  }
}

function resetProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) { /* ignore */ }
  return { ...DEFAULT_PROGRESS };
}
