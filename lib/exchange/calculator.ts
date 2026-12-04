import Decimal from "decimal.js";

Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

export type ExchangeFeeType = "FIXED" | "PERCENTAGE";

export interface RateConfigurationInput {
  id?: string;
  fromCurrency?: string;
  toCurrency?: string;
  rate: string | number;
  feeType: ExchangeFeeType;
  feeValue: string | number;
  minAmount: string | number;
  maxAmount: string | number;
  isActive: boolean;
  isServiceEnabled?: boolean;
  effectiveFrom?: Date | string;
  expiresAt?: Date | string | null;
}

export interface ExchangeCalculationResult {
  valid: true;
  usdAmount: string;
  exchangeRate: string;
  feeType: ExchangeFeeType;
  feeValue: string;
  grossInr: string;
  serviceFee: string;
  netInr: string;
  minAmount: string;
  maxAmount: string;
  effectiveFeePercentOfGross: string;
}

export interface ExchangeCalculationError {
  valid: false;
  code:
    | "SERVICE_DISABLED"
    | "NO_ACTIVE_RATE"
    | "RATE_NOT_EFFECTIVE"
    | "RATE_EXPIRED"
    | "INVALID_AMOUNT"
    | "INVALID_PRECISION"
    | "BELOW_MINIMUM"
    | "ABOVE_MAXIMUM"
    | "INVALID_FEE_CONFIG"
    | "NON_POSITIVE_NET";
  message: string;
}

export type ExchangeCalculationOutput =
  | ExchangeCalculationResult
  | ExchangeCalculationError;

function parseDecimal(val: string | number): Decimal | null {
  try {
    if (typeof val === "number" && !Number.isFinite(val)) {
      return null;
    }
    const raw = typeof val === "string" ? val.trim() : String(val);
    if (!raw) return null;
    const d = new Decimal(raw);
    if (!d.isFinite()) return null;
    return d;
  } catch {
    return null;
  }
}

export function calculateExchangeQuote(
  usdInput: string | number,
  rateConfig: RateConfigurationInput | null | undefined,
  now: Date = new Date()
): ExchangeCalculationOutput {
  if (!rateConfig) {
    return {
      valid: false,
      code: "NO_ACTIVE_RATE",
      message: "No active USD to INR exchange rate is currently configured.",
    };
  }

  if (rateConfig.isServiceEnabled === false) {
    return {
      valid: false,
      code: "SERVICE_DISABLED",
      message: "Exchange submissions are temporarily paused by the administrator.",
    };
  }

  if (!rateConfig.isActive) {
    return {
      valid: false,
      code: "NO_ACTIVE_RATE",
      message: "This exchange rate configuration is inactive.",
    };
  }

  if (rateConfig.effectiveFrom) {
    const eff = new Date(rateConfig.effectiveFrom);
    if (eff > now) {
      return {
        valid: false,
        code: "RATE_NOT_EFFECTIVE",
        message: "The configured exchange rate is not yet effective.",
      };
    }
  }

  if (rateConfig.expiresAt) {
    const exp = new Date(rateConfig.expiresAt);
    if (exp <= now) {
      return {
        valid: false,
        code: "RATE_EXPIRED",
        message: "The active exchange rate has expired.",
      };
    }
  }

  const usd = parseDecimal(usdInput);
  if (!usd || usd.lte(0)) {
    return {
      valid: false,
      code: "INVALID_AMOUNT",
      message: "Enter a positive USD amount greater than 0.",
    };
  }

  if (usd.decimalPlaces() > 2) {
    return {
      valid: false,
      code: "INVALID_PRECISION",
      message: "USD amount supports at most 2 decimal places.",
    };
  }

  const rate = parseDecimal(rateConfig.rate);
  const feeVal = parseDecimal(rateConfig.feeValue);
  const minAmt = parseDecimal(rateConfig.minAmount);
  const maxAmt = parseDecimal(rateConfig.maxAmount);

  if (!rate || rate.lte(0) || !feeVal || feeVal.lt(0) || !minAmt || !maxAmt || maxAmt.lt(minAmt)) {
    return {
      valid: false,
      code: "INVALID_FEE_CONFIG",
      message: "Exchange rate or fee configuration is invalid.",
    };
  }

  if (usd.lt(minAmt)) {
    return {
      valid: false,
      code: "BELOW_MINIMUM",
      message: `Minimum exchange amount is $${minAmt.toFixed(2)}.`,
    };
  }

  if (usd.gt(maxAmt)) {
    return {
      valid: false,
      code: "ABOVE_MAXIMUM",
      message: `Maximum exchange amount is $${maxAmt.toFixed(2)}.`,
    };
  }

  const normalizedUsd = usd.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const grossInr = normalizedUsd.mul(rate).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  const serviceFee =
    rateConfig.feeType === "PERCENTAGE"
      ? grossInr.mul(feeVal).div(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      : feeVal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  const netInr = grossInr.sub(serviceFee).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  if (netInr.lte(0)) {
    return {
      valid: false,
      code: "NON_POSITIVE_NET",
      message: "Calculated net INR payout must be greater than zero.",
    };
  }

  const effectivePct = grossInr.gt(0)
    ? serviceFee.div(grossInr).mul(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    : new Decimal(0);

  return {
    valid: true,
    usdAmount: normalizedUsd.toFixed(2),
    exchangeRate: rate.toFixed(4),
    feeType: rateConfig.feeType,
    feeValue: feeVal.toFixed(4),
    grossInr: grossInr.toFixed(2),
    serviceFee: serviceFee.toFixed(2),
    netInr: netInr.toFixed(2),
    minAmount: minAmt.toFixed(2),
    maxAmount: maxAmt.toFixed(2),
    effectiveFeePercentOfGross: effectivePct.toFixed(2),
  };
}

