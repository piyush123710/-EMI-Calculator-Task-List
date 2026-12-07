/**
 * State management for the minimalist Task List using a pure reducer pattern
 * paired with safe localStorage persistence.
 */

export const TASKS_STORAGE_KEY = 'clearledger_tasks_v1';

const STARTER_TASKS = [
  {
    id: 'starter-1',
    title: 'Compare fixed vs. floating home loan interest rates',
    completed: false,
    createdAt: Date.now() - 3600000,
    updatedAt: Date.now() - 3600000,
  },
  {
    id: 'starter-2',
    title: 'Keep total monthly EMI below 35% of net take-home pay',
    completed: true,
    createdAt: Date.now() - 7200000,
    updatedAt: Date.now() - 1800000,
  },
];

/**
 * Generates a collision-resistant ID without external dependencies.
 * @returns {string}
 */
function createTaskId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Safely reads persisted tasks from localStorage.
 * Seeds starter tasks only on first-ever visit (when key is absent).
 */
export function loadTasksFromStorage() {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (raw === null) {
      return STARTER_TASKS;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    // Validate each item's shape to guard against manual storage edits
    return parsed.filter(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.completed === 'boolean' &&
        typeof item.createdAt === 'number' &&
        typeof item.updatedAt === 'number'
    );
  } catch {
    return [];
  }
}

/**
 * Persists the current task array to localStorage.
 * @param {Array} tasks
 */
export function saveTasksToStorage(tasks) {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota or private-browsing write errors gracefully
  }
}

/**
 * Pure reducer handling all task mutations predictably and immutably.
 * Supported action types:
 * - ADD_TASK
 * - EDIT_TASK
 * - TOGGLE_TASK
 * - DELETE_TASK
 * - CLEAR_COMPLETED
 * - RESTORE_TASK
 */
export function taskReducer(state, action) {
  switch (action.type) {
    case 'ADD_TASK': {
      const trimmedTitle = action.payload.title.trim();
      if (!trimmedTitle) return state;

      const now = Date.now();
      const newTask = {
        id: createTaskId(),
        title: trimmedTitle,
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      return [newTask, ...state];
    }

    case 'EDIT_TASK': {
      const trimmedTitle = action.payload.title.trim();
      if (!trimmedTitle) return state;

      const now = Date.now();
      return state.map((task) =>
        task.id === action.payload.id
          ? { ...task, title: trimmedTitle, updatedAt: now }
          : task
      );
    }

    case 'TOGGLE_TASK': {
      const now = Date.now();
      return state.map((task) =>
        task.id === action.payload.id
          ? { ...task, completed: !task.completed, updatedAt: now }
          : task
      );
    }

    case 'DELETE_TASK': {
      return state.filter((task) => task.id !== action.payload.id);
    }

    case 'CLEAR_COMPLETED': {
      return state.filter((task) => !task.completed);
    }

    case 'RESTORE_TASK': {
      // Avoid duplicates if restored twice
      if (state.some((t) => t.id === action.payload.task.id)) return state;
      const next = [...state];
      const safeIndex = Math.max(0, Math.min(action.payload.index, next.length));
      next.splice(safeIndex, 0, action.payload.task);
      return next;
    }

    default:
      return state;
  }
}
