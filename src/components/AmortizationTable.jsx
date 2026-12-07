import { useMemo, useState } from 'react';
import { formatINR, generateAmortizationSchedule } from '../utils/emi';

/**
 * Displays a compact, high-density repayment schedule grouped by year or month
 * with tabular numerals for exact decimal/column alignment.
 */
export function AmortizationTable({
  principal,
  annualRate,
  totalMonths,
}) {
  const [granularity, setGranularity] = useState('yearly');

  const monthlyRows = useMemo(
    () => generateAmortizationSchedule(principal, annualRate, totalMonths),
    [principal, annualRate, totalMonths]
  );

  const yearlyRows = useMemo(() => {
    const grouped = new Map();

    for (const row of monthlyRows) {
      const existing = grouped.get(row.year);
      if (existing) {
        existing.principalPaid += row.principalPaid;
        existing.interestPaid += row.interestPaid;
        existing.totalPaid += row.emi;
        existing.endingBalance = row.remainingBalance;
      } else {
        grouped.set(row.year, {
          year: row.year,
          principalPaid: row.principalPaid,
          interestPaid: row.interestPaid,
          totalPaid: row.emi,
          endingBalance: row.remainingBalance,
        });
      }
    }

    return Array.from(grouped.values());
  }, [monthlyRows]);

  return (
    <section
      aria-labelledby="amortization-heading"
      className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            id="amortization-heading"
            className="font-display text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
          >
            Repayment Schedule
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Principal and interest breakdown across {totalMonths} months
          </p>
        </div>

        <div
          role="group"
          aria-label="Schedule granularity"
          className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
        >
          <button
            type="button"
            onClick={() => setGranularity('yearly')}
            aria-pressed={granularity === 'yearly'}
            className={`min-h-9 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
              granularity === 'yearly'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Yearly
          </button>
          <button
            type="button"
            onClick={() => setGranularity('monthly')}
            aria-pressed={granularity === 'monthly'}
            className={`min-h-9 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
              granularity === 'monthly'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 border-b border-zinc-200 bg-white text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th className="py-2.5 pr-4">{granularity === 'yearly' ? 'Year' : 'Month'}</th>
                <th className="px-3 py-2.5 text-right">Principal</th>
                <th className="px-3 py-2.5 text-right">Interest</th>
                <th className="px-3 py-2.5 text-right">Total Paid</th>
                <th className="py-2.5 pl-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 font-mono text-xs tabular-nums dark:divide-zinc-800/70">
              {granularity === 'yearly'
                ? yearlyRows.map((row) => (
                    <tr
                      key={row.year}
                      className="h-10 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                    >
                      <td className="py-2 pr-4 font-sans font-medium text-zinc-800 dark:text-zinc-200">
                        Year {row.year}
                      </td>
                      <td className="px-3 py-2 text-right text-zinc-700 dark:text-zinc-300">
                        {formatINR(row.principalPaid)}
                      </td>
                      <td className="px-3 py-2 text-right text-zinc-500 dark:text-zinc-400">
                        {formatINR(row.interestPaid)}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-zinc-900 dark:text-zinc-100">
                        {formatINR(row.totalPaid)}
                      </td>
                      <td className="py-2 pl-3 text-right text-zinc-700 dark:text-zinc-300">
                        {formatINR(row.endingBalance)}
                      </td>
                    </tr>
                  ))
                : monthlyRows.map((row) => (
                    <tr
                      key={row.month}
                      className="h-10 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                    >
                      <td className="py-2 pr-4 font-sans font-medium text-zinc-800 dark:text-zinc-200">
                        Month {row.month}
                      </td>
                      <td className="px-3 py-2 text-right text-zinc-700 dark:text-zinc-300">
                        {formatINR(row.principalPaid)}
                      </td>
                      <td className="px-3 py-2 text-right text-zinc-500 dark:text-zinc-400">
                        {formatINR(row.interestPaid)}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-zinc-900 dark:text-zinc-100">
                        {formatINR(row.emi)}
                      </td>
                      <td className="py-2 pl-3 text-right text-zinc-700 dark:text-zinc-300">
                        {formatINR(row.remainingBalance)}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
