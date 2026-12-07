/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useReducer, useState } from 'react';
import { AmortizationTable } from './components/AmortizationTable';
import { EmiCalculator } from './components/EmiCalculator';
import { Header } from './components/Header';
import { TaskManager } from './components/TaskManager';
import { useTheme } from './hooks/useTheme';
import {
  loadTasksFromStorage,
  saveTasksToStorage,
  taskReducer,
} from './reducers/taskReducer';

const MOBILE_VIEWS = [
  { id: 'all', label: 'Workspace' },
  { id: 'emi', label: 'EMI Calculator' },
  { id: 'tasks', label: 'Task List' },
  { id: 'schedule', label: 'Schedule' },
];

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [activeView, setActiveView] = useState('all');
  const [validLoan, setValidLoan] = useState(null);

  // Efficient state management via useReducer with lazy localStorage initialization
  const [tasks, dispatch] = useReducer(taskReducer, undefined, loadTasksFromStorage);

  // Sync every task mutation back to localStorage
  useEffect(() => {
    saveTasksToStorage(tasks);
  }, [tasks]);

  const handleValidLoanChange = useCallback((nextLoan) => {
    setValidLoan(nextLoan);
  }, []);

  const handleAddEmiTask = useCallback((taskTitle) => {
    dispatch({ type: 'ADD_TASK', payload: { title: taskTitle } });
  }, []);

  const handleViewSchedule = useCallback(() => {
    setActiveView('schedule');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 transition-colors duration-150 dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        activeView={activeView}
        onSelectView={setActiveView}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        {/* Mobile Section Switcher */}
        <div
          role="tablist"
          aria-label="Workspace view"
          className="mb-6 flex items-center gap-1 overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-100 p-1 md:hidden dark:border-zinc-800 dark:bg-zinc-900"
        >
          {MOBILE_VIEWS.map((view) => {
            const isActive = activeView === view.id;
            return (
              <button
                key={view.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveView(view.id)}
                className={`min-h-9 flex-1 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {view.label}
              </button>
            );
          })}
        </div>

        {/* Workspace Heading */}
        <div className="mb-8 max-w-2xl">
          <h1
            className="font-display text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50"
            style={{ textWrap: 'balance' }}
          >
            Loan EMI &amp; Daily Tasks
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-500 sm:text-base dark:text-zinc-400">
            Calculate monthly loan repayments with live validation and keep your
            checklist saved automatically in local storage.
          </p>
        </div>

        {/* Active Workspace Views */}
        {activeView === 'all' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <EmiCalculator
                  onValidChange={handleValidLoanChange}
                  onAddToTasks={handleAddEmiTask}
                  onViewSchedule={handleViewSchedule}
                />
              </div>

              <div className="lg:col-span-5">
                <TaskManager tasks={tasks} dispatch={dispatch} />
              </div>
            </div>

            {validLoan && (
              <AmortizationTable
                principal={validLoan.principal}
                annualRate={validLoan.annualRate}
                totalMonths={validLoan.totalMonths}
              />
            )}
          </div>
        )}

        {activeView === 'emi' && (
          <div className="mx-auto max-w-3xl">
            <EmiCalculator
              onValidChange={handleValidLoanChange}
              onAddToTasks={handleAddEmiTask}
              onViewSchedule={handleViewSchedule}
            />
          </div>
        )}

        {activeView === 'tasks' && (
          <div className="mx-auto max-w-2xl">
            <TaskManager tasks={tasks} dispatch={dispatch} />
          </div>
        )}

        {activeView === 'schedule' && (
          <div>
            {validLoan ? (
              <AmortizationTable
                principal={validLoan.principal}
                annualRate={validLoan.annualRate}
                totalMonths={validLoan.totalMonths}
              />
            ) : (
              <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Enter valid loan parameters in the EMI Calculator to inspect the repayment schedule.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveView('emi')}
                  className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-zinc-950 dark:hover:bg-teal-400"
                >
                  Open EMI Calculator
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="mx-auto mt-8 max-w-6xl border-t border-zinc-200 px-4 py-6 text-xs text-zinc-500 sm:px-6 dark:border-zinc-800 dark:text-zinc-400">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>ClearLedger</span>
          <span>Preferences and tasks are stored locally in your browser.</span>
        </div>
      </footer>
    </div>
  );
}
