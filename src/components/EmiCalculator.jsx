import { AlertCircle, Check, Plus, RotateCcw } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import {
  calculateEmi,
  DEFAULT_EMI_INPUTS,
  EMI_LIMITS,
  formatINR,
  validateEmiInputs,
} from '../utils/emi';

const EMI_STORAGE_KEY = 'clearledger_emi_inputs_v1';

/**
 * Loads previously saved EMI calculator inputs from localStorage safely.
 */
function loadSavedInputs() {
  try {
    const raw = localStorage.getItem(EMI_STORAGE_KEY);
    if (!raw) return DEFAULT_EMI_INPUTS;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed.amount === 'string' &&
      typeof parsed.rate === 'string' &&
      typeof parsed.tenure === 'string' &&
      (parsed.tenureUnit === 'years' || parsed.tenureUnit === 'months')
    ) {
      return {
        amount: parsed.amount,
        rate: parsed.rate,
        tenure: parsed.tenure,
        tenureUnit: parsed.tenureUnit,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_EMI_INPUTS;
}

/**
 * Reusable Loan EMI Calculator component with strict input validation,
 * synchronized range sliders, principal/interest breakdown, and tabular numerals.
 */
export function EmiCalculator({
  onValidChange,
  onAddToTasks,
  onViewSchedule,
}) {
  const [inputs, setInputs] = useState(loadSavedInputs);
  const [savedNotice, setSavedNotice] = useState(false);

  const amountId = useId();
  const rateId = useId();
  const tenureId = useId();

  // Persist inputs to localStorage so values survive page reloads
  useEffect(() => {
    try {
      localStorage.setItem(EMI_STORAGE_KEY, JSON.stringify(inputs));
    } catch {
      // Ignore storage write errors
    }
  }, [inputs]);

  const validation = useMemo(() => validateEmiInputs(inputs), [inputs]);

  const summary = useMemo(() => {
    if (!validation.isValid || !validation.parsed) return null;
    return calculateEmi(
      validation.parsed.principal,
      validation.parsed.annualRate,
      validation.parsed.totalMonths
    );
  }, [validation]);

  useEffect(() => {
    if (!onValidChange) return;
    if (validation.parsed && summary) {
      onValidChange({
        principal: validation.parsed.principal,
        annualRate: validation.parsed.annualRate,
        totalMonths: validation.parsed.totalMonths,
        summary,
      });
    } else {
      onValidChange(null);
    }
  }, [validation.parsed, summary, onValidChange]);

  const handleFieldChange = (field, value) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  const handleTenureUnitChange = (nextUnit) => {
    setInputs((prev) => {
      if (prev.tenureUnit === nextUnit) return prev;
      const numeric = Number(prev.tenure);
      if (!Number.isFinite(numeric) || numeric <= 0) {
        return { ...prev, tenureUnit: nextUnit };
      }

      const converted =
        nextUnit === 'months'
          ? String(Math.min(EMI_LIMITS.MAX_MONTHS, Math.max(1, Math.round(numeric * 12))))
          : String(Number((numeric / 12).toFixed(1)));

      return {
        ...prev,
        tenureUnit: nextUnit,
        tenure: converted,
      };
    });
  };

  const handleReset = () => {
    setInputs(DEFAULT_EMI_INPUTS);
  };

  const handleSaveScenarioToTasks = () => {
    if (!onAddToTasks || !summary || !validation.parsed) return;
    const tenureLabel =
      inputs.tenureUnit === 'years'
        ? `${inputs.tenure} yr`
        : `${inputs.tenure} mo`;
    const title = `Loan check: ${formatINR(validation.parsed.principal)} at ${validation.parsed.annualRate}% for ${tenureLabel} — EMI ${formatINR(summary.monthlyEmi)}/mo`;
    onAddToTasks(title);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  // Safe slider values clamped inside slider range even while typing out-of-range
  const sliderAmount = Math.min(
    10000000,
    Math.max(EMI_LIMITS.MIN_AMOUNT, Number(inputs.amount) || EMI_LIMITS.MIN_AMOUNT)
  );
  const sliderRate = Math.min(
    30,
    Math.max(EMI_LIMITS.MIN_RATE, Number(inputs.rate) || EMI_LIMITS.MIN_RATE)
  );
  const maxTenureSlider = inputs.tenureUnit === 'years' ? 30 : 360;
  const sliderTenure = Math.min(
    maxTenureSlider,
    Math.max(1, Number(inputs.tenure) || 1)
  );

  return (
    <section
      aria-labelledby="emi-calculator-heading"
      className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2
            id="emi-calculator-heading"
            className="font-display text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
          >
            Loan EMI Calculator
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Adjust amount, interest rate, and tenure to estimate monthly repayments.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 dark:focus-visible:outline-teal-400"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {/* Inputs Group */}
      <div className="mt-6 space-y-6">
        {/* Loan Amount */}
        <div>
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor={amountId}
              className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Loan Amount
            </label>
            <div className="relative w-44">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-sm text-zinc-500 dark:text-zinc-400"
              >
                ₹
              </span>
              <input
                id={amountId}
                type="number"
                inputMode="decimal"
                min={EMI_LIMITS.MIN_AMOUNT}
                max={EMI_LIMITS.MAX_AMOUNT}
                step="1000"
                value={inputs.amount}
                onChange={(e) => handleFieldChange('amount', e.target.value)}
                aria-invalid={Boolean(validation.errors.amount)}
                aria-describedby={validation.errors.amount ? `${amountId}-error` : undefined}
                className={`h-10 w-full rounded-lg border bg-zinc-50 pl-7 pr-3 text-right font-mono text-sm tabular-nums text-zinc-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-zinc-950 dark:text-zinc-100 ${
                  validation.errors.amount
                    ? 'border-red-500 focus-visible:outline-red-600 dark:border-red-500'
                    : 'border-zinc-200 focus-visible:outline-teal-700 dark:border-zinc-700 dark:focus-visible:outline-teal-400'
                }`}
              />
            </div>
          </div>

          <input
            type="range"
            aria-label="Loan amount slider"
            min={EMI_LIMITS.MIN_AMOUNT}
            max={10000000}
            step={10000}
            value={sliderAmount}
            onChange={(e) => handleFieldChange('amount', e.target.value)}
            className="minimal-slider mt-3 w-full cursor-pointer bg-zinc-200 dark:bg-zinc-800"
          />
          <div className="mt-1.5 flex justify-between text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500">
            <span>₹1,000</span>
            <span>₹1,00,00,000</span>
          </div>

          {validation.errors.amount && (
            <p
              id={`${amountId}-error`}
              role="alert"
              className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{validation.errors.amount}</span>
            </p>
          )}
        </div>

        {/* Annual Interest Rate */}
        <div>
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor={rateId}
              className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Interest Rate (p.a.)
            </label>
            <div className="relative w-32">
              <input
                id={rateId}
                type="number"
                inputMode="decimal"
                min={EMI_LIMITS.MIN_RATE}
                max={EMI_LIMITS.MAX_RATE}
                step="0.1"
                value={inputs.rate}
                onChange={(e) => handleFieldChange('rate', e.target.value)}
                aria-invalid={Boolean(validation.errors.rate)}
                aria-describedby={validation.errors.rate ? `${rateId}-error` : undefined}
                className={`h-10 w-full rounded-lg border bg-zinc-50 pl-3 pr-7 text-right font-mono text-sm tabular-nums text-zinc-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-zinc-950 dark:text-zinc-100 ${
                  validation.errors.rate
                    ? 'border-red-500 focus-visible:outline-red-600 dark:border-red-500'
                    : 'border-zinc-200 focus-visible:outline-teal-700 dark:border-zinc-700 dark:focus-visible:outline-teal-400'
                }`}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-sm text-zinc-500 dark:text-zinc-400"
              >
                %
              </span>
            </div>
          </div>

          <input
            type="range"
            aria-label="Annual interest rate slider"
            min={EMI_LIMITS.MIN_RATE}
            max={30}
            step={0.1}
            value={sliderRate}
            onChange={(e) => handleFieldChange('rate', e.target.value)}
            className="minimal-slider mt-3 w-full cursor-pointer bg-zinc-200 dark:bg-zinc-800"
          />
          <div className="mt-1.5 flex justify-between text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500">
            <span>0.1%</span>
            <span>30%</span>
          </div>

          {validation.errors.rate && (
            <p
              id={`${rateId}-error`}
              role="alert"
              className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{validation.errors.rate}</span>
            </p>
          )}
        </div>

        {/* Loan Tenure */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor={tenureId}
              className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Loan Tenure
            </label>

            <div className="flex items-center gap-2">
              <input
                id={tenureId}
                type="number"
                inputMode="decimal"
                min={1}
                max={maxTenureSlider}
                step={inputs.tenureUnit === 'months' ? '1' : '0.5'}
                value={inputs.tenure}
                onChange={(e) => handleFieldChange('tenure', e.target.value)}
                aria-invalid={Boolean(validation.errors.tenure)}
                aria-describedby={validation.errors.tenure ? `${tenureId}-error` : undefined}
                className={`h-10 w-24 rounded-lg border bg-zinc-50 px-3 text-right font-mono text-sm tabular-nums text-zinc-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-zinc-950 dark:text-zinc-100 ${
                  validation.errors.tenure
                    ? 'border-red-500 focus-visible:outline-red-600 dark:border-red-500'
                    : 'border-zinc-200 focus-visible:outline-teal-700 dark:border-zinc-700 dark:focus-visible:outline-teal-400'
                }`}
              />

              {/* Segmented unit selector */}
              <div
                role="group"
                aria-label="Tenure unit"
                className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <button
                  type="button"
                  onClick={() => handleTenureUnitChange('years')}
                  aria-pressed={inputs.tenureUnit === 'years'}
                  className={`min-h-9 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                    inputs.tenureUnit === 'years'
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  Years
                </button>
                <button
                  type="button"
                  onClick={() => handleTenureUnitChange('months')}
                  aria-pressed={inputs.tenureUnit === 'months'}
                  className={`min-h-9 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                    inputs.tenureUnit === 'months'
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  Months
                </button>
              </div>
            </div>
          </div>

          <input
            type="range"
            aria-label="Loan tenure slider"
            min={1}
            max={maxTenureSlider}
            step={1}
            value={sliderTenure}
            onChange={(e) => handleFieldChange('tenure', e.target.value)}
            className="minimal-slider mt-3 w-full cursor-pointer bg-zinc-200 dark:bg-zinc-800"
          />
          <div className="mt-1.5 flex justify-between text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500">
            <span>{inputs.tenureUnit === 'years' ? '1 yr' : '1 mo'}</span>
            <span>{inputs.tenureUnit === 'years' ? '30 yrs' : '360 mos'}</span>
          </div>

          {validation.errors.tenure && (
            <p
              id={`${tenureId}-error`}
              role="alert"
              className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{validation.errors.tenure}</span>
            </p>
          )}
        </div>
      </div>

      {/* Results Divider & Summary */}
      <div className="mt-7 border-t border-zinc-200 pt-6 dark:border-zinc-800">
        {summary ? (
          <div>
            {/* Primary Output: Monthly EMI + Key Totals */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Monthly EMI
                </p>
                <p
                  data-testid="monthly-emi-output"
                  className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-teal-700 dark:text-teal-400"
                >
                  {formatINR(summary.monthlyEmi)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Total Interest
                </p>
                <p
                  data-testid="total-interest-output"
                  className="mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100"
                >
                  {formatINR(summary.totalInterest)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Total Payment
                </p>
                <p
                  data-testid="total-payment-output"
                  className="mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100"
                >
                  {formatINR(summary.totalPayment)}
                </p>
              </div>
            </div>

            {/* Principal vs. Interest Ratio Bar */}
            <div className="mt-6">
              <div
                aria-hidden="true"
                className="flex h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
              >
                <div
                  className="bg-teal-700 transition-all duration-200 dark:bg-teal-400"
                  style={{ width: `${summary.principalPercentage}%` }}
                />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-xs bg-teal-700 dark:bg-teal-400"
                  />
                  <span>
                    Principal {formatINR(summary.principalAmount)} ({summary.principalPercentage.toFixed(1)}%)
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-xs bg-zinc-300 dark:bg-zinc-700"
                  />
                  <span>
                    Interest {formatINR(summary.totalInterest)} ({summary.interestPercentage.toFixed(1)}%)
                  </span>
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            {(onAddToTasks || onViewSchedule) && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
                <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {summary.totalMonths} monthly installments
                </span>

                <div className="flex flex-wrap items-center gap-3">
                  {onViewSchedule && (
                    <button
                      type="button"
                      onClick={onViewSchedule}
                      className="min-h-10 px-2 text-xs font-medium text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-zinc-300 dark:hover:text-zinc-50 dark:focus-visible:outline-teal-400"
                    >
                      View schedule
                    </button>
                  )}

                  {onAddToTasks && (
                    <button
                      type="button"
                      onClick={handleSaveScenarioToTasks}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:bg-teal-500 dark:text-zinc-950 dark:hover:bg-teal-400 dark:focus-visible:outline-teal-400"
                    >
                      {savedNotice ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Added to tasks</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save to tasks</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
            <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
            <span>Fix the highlighted input values above to view your EMI calculation.</span>
          </div>
        )}
      </div>
    </section>
  );
}
