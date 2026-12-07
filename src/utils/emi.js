/**
 * Pure loan EMI calculation, input validation, and amortization utilities.
 * Keeping financial formulas isolated from React UI makes them easy to test and reuse.
 */

export const EMI_LIMITS = {
  MIN_AMOUNT: 1000,
  MAX_AMOUNT: 100000000, // ₹10 Crore
  MIN_RATE: 0.1,
  MAX_RATE: 40,
  MIN_MONTHS: 1,
  MAX_MONTHS: 360, // 30 years
};

export const DEFAULT_EMI_INPUTS = {
  amount: '1000000',
  rate: '8.5',
  tenure: '5',
  tenureUnit: 'years',
};

/**
 * Validates raw string inputs for principal, annual interest rate, and tenure.
 * Returns field-level error messages and normalized numeric values when valid.
 * @param {{ amount: string, rate: string, tenure: string, tenureUnit: 'years' | 'months' }} inputs
 */
export function validateEmiInputs(inputs) {
  const errors = {};

  const trimmedAmount = String(inputs.amount ?? '').trim();
  const parsedAmount = Number(trimmedAmount);
  if (!trimmedAmount) {
    errors.amount = 'Loan amount is required.';
  } else if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    errors.amount = 'Enter a valid loan amount greater than zero.';
  } else if (parsedAmount < EMI_LIMITS.MIN_AMOUNT) {
    errors.amount = `Minimum loan amount is ${formatINR(EMI_LIMITS.MIN_AMOUNT)}.`;
  } else if (parsedAmount > EMI_LIMITS.MAX_AMOUNT) {
    errors.amount = `Maximum loan amount is ${formatINR(EMI_LIMITS.MAX_AMOUNT)}.`;
  }

  const trimmedRate = String(inputs.rate ?? '').trim();
  const parsedRate = Number(trimmedRate);
  if (!trimmedRate) {
    errors.rate = 'Annual interest rate is required.';
  } else if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
    errors.rate = 'Interest rate must be greater than 0%.';
  } else if (parsedRate < EMI_LIMITS.MIN_RATE || parsedRate > EMI_LIMITS.MAX_RATE) {
    errors.rate = `Enter an annual rate between ${EMI_LIMITS.MIN_RATE}% and ${EMI_LIMITS.MAX_RATE}%.`;
  }

  const trimmedTenure = String(inputs.tenure ?? '').trim();
  const parsedTenure = Number(trimmedTenure);
  let totalMonths = 0;

  if (!trimmedTenure) {
    errors.tenure = 'Loan tenure is required.';
  } else if (!Number.isFinite(parsedTenure) || parsedTenure <= 0) {
    errors.tenure = 'Tenure must be greater than zero.';
  } else if (inputs.tenureUnit === 'months') {
    if (!Number.isInteger(parsedTenure)) {
      errors.tenure = 'Enter tenure as a whole number of months.';
    } else if (
      parsedTenure < EMI_LIMITS.MIN_MONTHS ||
      parsedTenure > EMI_LIMITS.MAX_MONTHS
    ) {
      errors.tenure = `Tenure must be between ${EMI_LIMITS.MIN_MONTHS} and ${EMI_LIMITS.MAX_MONTHS} months.`;
    } else {
      totalMonths = parsedTenure;
    }
  } else {
    const maxYears = EMI_LIMITS.MAX_MONTHS / 12;
    const computedMonths = Math.round(parsedTenure * 12);
    if (parsedTenure > maxYears) {
      errors.tenure = `Tenure cannot exceed ${maxYears} years.`;
    } else if (computedMonths < EMI_LIMITS.MIN_MONTHS) {
      errors.tenure = 'Tenure must equal at least 1 month.';
    } else {
      totalMonths = computedMonths;
    }
  }

  const isValid = Object.keys(errors).length === 0;

  return {
    isValid,
    errors,
    parsed: isValid
      ? {
          principal: parsedAmount,
          annualRate: parsedRate,
          totalMonths,
        }
      : null,
  };
}

/**
 * Calculates monthly EMI, total interest payable, and principal/interest split
 * using the standard reducing-balance amortization formula:
 * EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 * @param {number} principal
 * @param {number} annualRate
 * @param {number} totalMonths
 */
export function calculateEmi(principal, annualRate, totalMonths) {
  const monthlyRate = annualRate / (12 * 100);

  let monthlyEmi = 0;
  if (monthlyRate === 0) {
    monthlyEmi = principal / totalMonths;
  } else {
    const growthFactor = Math.pow(1 + monthlyRate, totalMonths);
    monthlyEmi = (principal * monthlyRate * growthFactor) / (growthFactor - 1);
  }

  const totalPayment = monthlyEmi * totalMonths;
  const totalInterest = Math.max(0, totalPayment - principal);
  const principalPercentage = totalPayment > 0 ? (principal / totalPayment) * 100 : 100;
  const interestPercentage = totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0;

  return {
    principalAmount: principal,
    monthlyEmi,
    totalInterest,
    totalPayment,
    principalPercentage,
    interestPercentage,
    totalMonths,
  };
}

/**
 * Generates a full month-by-month repayment schedule for the given loan parameters.
 * @param {number} principal
 * @param {number} annualRate
 * @param {number} totalMonths
 */
export function generateAmortizationSchedule(principal, annualRate, totalMonths) {
  const { monthlyEmi } = calculateEmi(principal, annualRate, totalMonths);
  const monthlyRate = annualRate / (12 * 100);
  const rows = [];

  let balance = principal;

  for (let month = 1; month <= totalMonths; month++) {
    const interestPaid = balance * monthlyRate;
    const isFinalMonth = month === totalMonths;
    const principalPaid = isFinalMonth
      ? balance
      : Math.min(balance, monthlyEmi - interestPaid);
    const actualEmi = principalPaid + interestPaid;
    balance = Math.max(0, balance - principalPaid);

    rows.push({
      month,
      year: Math.ceil(month / 12),
      emi: actualEmi,
      principalPaid,
      interestPaid,
      remainingBalance: balance < 0.01 ? 0 : balance,
    });
  }

  return rows;
}

/**
 * Formats numbers using Indian currency grouping (e.g. ₹10,00,000).
 * @param {number} value
 * @param {number} [maximumFractionDigits=0]
 */
export function formatINR(value, maximumFractionDigits = 0) {
  if (!Number.isFinite(value)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(value);
}
