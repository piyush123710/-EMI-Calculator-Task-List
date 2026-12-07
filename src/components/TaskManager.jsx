import { AlertCircle, Check, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
];

/**
 * Minimalist Task List component supporting add, inline edit, toggle, delete with undo,
 * status filtering, and efficient reducer-driven state updates persisted to localStorage.
 */
export function TaskManager({ tasks, dispatch }) {
  const [newTitle, setNewTitle] = useState('');
  const [inputError, setInputError] = useState('');
  const [filter, setFilter] = useState('all');

  // Inline editing state
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editError, setEditError] = useState('');
  const editInputRef = useRef(null);

  // Lightweight undo banner state after task deletion
  const [recentlyDeleted, setRecentlyDeleted] = useState(null);
  const undoTimerRef = useRef(null);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const counts = useMemo(() => {
    const completed = tasks.filter((t) => t.completed).length;
    return {
      total: tasks.length,
      completed,
      active: tasks.length - completed,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (filter === 'active') return tasks.filter((t) => !t.completed);
    if (filter === 'completed') return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setInputError('Enter a task description before adding.');
      return;
    }

    dispatch({ type: 'ADD_TASK', payload: { title: trimmed } });
    setNewTitle('');
    setInputError('');
  };

  const startEditing = (task) => {
    setEditingId(task.id);
    setEditingTitle(task.title);
    setEditError('');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingTitle('');
    setEditError('');
  };

  const commitEdit = (id) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      setEditError('Task title cannot be empty.');
      return;
    }
    dispatch({ type: 'EDIT_TASK', payload: { id, title: trimmed } });
    cancelEditing();
  };

  const handleEditKeyDown = (e, id) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitEdit(id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEditing();
    }
  };

  const handleDeleteTask = (task, indexInAll) => {
    if (editingId === task.id) {
      cancelEditing();
    }

    dispatch({ type: 'DELETE_TASK', payload: { id: task.id } });

    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
    setRecentlyDeleted({ task, index: indexInAll });
    undoTimerRef.current = window.setTimeout(() => {
      setRecentlyDeleted(null);
    }, 4500);
  };

  const handleUndoDelete = () => {
    if (!recentlyDeleted) return;
    dispatch({
      type: 'RESTORE_TASK',
      payload: { task: recentlyDeleted.task, index: recentlyDeleted.index },
    });
    setRecentlyDeleted(null);
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
  };

  return (
    <section
      aria-labelledby="task-list-heading"
      className="flex flex-col rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="task-list-heading"
          className="font-display text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
        >
          Task List
        </h2>
        <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
          <span>{counts.active} active</span>
          <span aria-hidden="true">·</span>
          <span>{counts.completed} done</span>
        </div>
      </div>

      {/* Add Task Form */}
      <form onSubmit={handleAddSubmit} noValidate className="mt-5">
        <label htmlFor="new-task-input" className="sr-only">
          Add a new task
        </label>
        <div className="flex items-center gap-2">
          <input
            id="new-task-input"
            type="text"
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
              if (inputError) setInputError('');
            }}
            placeholder="Add a financial or daily task..."
            aria-invalid={Boolean(inputError)}
            aria-describedby={inputError ? 'new-task-error' : undefined}
            className={`h-10 min-w-0 flex-1 rounded-lg border bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 ${
              inputError
                ? 'border-red-500 focus-visible:outline-red-600 dark:border-red-500'
                : 'border-zinc-200 focus-visible:outline-teal-700 dark:border-zinc-700 dark:focus-visible:outline-teal-400'
            }`}
          />
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 dark:focus-visible:outline-teal-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>

        {inputError && (
          <p
            id="new-task-error"
            role="alert"
            className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{inputError}</span>
          </p>
        )}
      </form>

      {/* Filter Bar & Clear Completed */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <div
          role="group"
          aria-label="Filter tasks"
          className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
        >
          {FILTERS.map((item) => {
            const isActive = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                aria-pressed={isActive}
                className={`min-h-9 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                  isActive
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {counts.completed > 0 && (
          <button
            type="button"
            onClick={() => dispatch({ type: 'CLEAR_COMPLETED' })}
            className="min-h-9 px-2 text-xs font-medium text-zinc-500 whitespace-nowrap transition-colors hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-zinc-400 dark:hover:text-zinc-100 dark:focus-visible:outline-teal-400"
          >
            Clear completed
          </button>
        )}
      </div>

      {/* Undo Banner */}
      {recentlyDeleted && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
        >
          <span className="truncate">
            Removed &ldquo;{recentlyDeleted.task.title}&rdquo;
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 font-medium text-teal-700 whitespace-nowrap shrink-0 hover:underline dark:text-teal-400"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Undo</span>
          </button>
        </div>
      )}

      {/* Task List Items */}
      <div className="mt-2 flex-1">
        {filteredTasks.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {tasks.length === 0
                ? 'No tasks yet. Add your first task above.'
                : filter === 'active'
                  ? 'All tasks are completed.'
                  : 'No completed tasks yet.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {filteredTasks.map((task) => {
              const isEditing = editingId === task.id;
              const originalIndex = tasks.findIndex((t) => t.id === task.id);

              return (
                <li
                  key={task.id}
                  className="group flex items-start justify-between gap-3 py-3"
                >
                  {isEditing ? (
                    <div className="flex w-full flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          ref={editInputRef}
                          type="text"
                          value={editingTitle}
                          onChange={(e) => {
                            setEditingTitle(e.target.value);
                            if (editError) setEditError('');
                          }}
                          onKeyDown={(e) => handleEditKeyDown(e, task.id)}
                          aria-label="Edit task title"
                          aria-invalid={Boolean(editError)}
                          className={`h-10 min-w-0 flex-1 rounded-lg border bg-zinc-50 px-3 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-zinc-950 dark:text-zinc-100 ${
                            editError
                              ? 'border-red-500 focus-visible:outline-red-600'
                              : 'border-zinc-300 focus-visible:outline-teal-700 dark:border-zinc-700 dark:focus-visible:outline-teal-400'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => commitEdit(task.id)}
                          aria-label="Save task edit"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-teal-700 text-white shrink-0 transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-zinc-950 dark:hover:bg-teal-400"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditing}
                          aria-label="Cancel task edit"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 shrink-0 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      {editError && (
                        <p
                          role="alert"
                          className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{editError}</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            dispatch({ type: 'TOGGLE_TASK', payload: { id: task.id } })
                          }
                          aria-label={
                            task.completed
                              ? `Mark "${task.title}" as active`
                              : `Mark "${task.title}" as completed`
                          }
                          aria-pressed={task.completed}
                          className="mt-0.5 flex h-10 w-10 -my-2 -ml-2 items-center justify-center rounded-lg shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400"
                        >
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors duration-150 ${
                              task.completed
                                ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-zinc-950'
                                : 'border-zinc-300 bg-white hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:border-zinc-500'
                            }`}
                          >
                            {task.completed && (
                              <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                            )}
                          </span>
                        </button>

                        <span
                          onDoubleClick={() => startEditing(task)}
                          title="Double-click to edit"
                          className={`min-w-0 flex-1 break-words pt-0.5 text-sm leading-relaxed transition-colors ${
                            task.completed
                              ? 'text-zinc-400 line-through dark:text-zinc-500'
                              : 'text-zinc-800 dark:text-zinc-200'
                          }`}
                        >
                          {task.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditing(task)}
                          aria-label={`Edit "${task.title}"`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 dark:focus-visible:outline-teal-400"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task, originalIndex)}
                          aria-label={`Delete "${task.title}"`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:text-zinc-500 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
