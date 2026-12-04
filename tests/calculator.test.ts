import { describe, expect, it } from "vitest";
import { calculateExchangeQuote, type RateConfigurationInput } from "@/lib/exchange/calculator";

const baseRate: RateConfigurationInput = {
  id: "rate_1",
  fromCurrency: "USD",
  toCurrency: "INR",
  rate: "86.5000",
  feeType: "FIXED",
  feeValue: "100.0000",
  minAmount: "50.00",
  maxAmount: "25000.00",
  isActive: true,
  isServiceEnabled: true,
  effectiveFrom: new Date(Date.now() - 3600_000),
  expiresAt: null,
};

describe("Exchora Exchange Calculation Engine (Decimal.js)", () => {
  it("computes the PRD Section 8 benchmark accurately ($100 @ 86.50 - 100 fixed fee)", () => {
    const res = calculateExchangeQuote("100", baseRate);
    expect(res.valid).toBe(true);
    if (!res.valid) return;
    expect(res.usdAmount).toBe("100.00");
    expect(res.grossInr).toBe("8650.00");
    expect(res.serviceFee).toBe("100.00");
    expect(res.netInr).toBe("8550.00");
  });

  it("handles decimal precision without IEEE-754 float drift", () => {
    const pctRate: RateConfigurationInput = {
      ...baseRate,
      rate: "86.7525",
      feeType: "PERCENTAGE",
      feeValue: "1.25",
    };
    const res = calculateExchangeQuote("199.99", pctRate);
    expect(res.valid).toBe(true);
    if (!res.valid) return;
    // 199.99 * 86.7525 = 17349.632475 -> 17349.63
    // 17349.63 * 1.25 / 100 = 216.870375 -> 216.87
    // Net = 17349.63 - 216.87 = 17132.76
    expect(res.grossInr).toBe("17349.63");
    expect(res.serviceFee).toBe("216.87");
    expect(res.netInr).toBe("17132.76");
  });

  it("rejects amounts below minimum or above maximum", () => {
    const below = calculateExchangeQuote("49.99", baseRate);
    expect(below.valid).toBe(false);
    if (!below.valid) expect(below.code).toBe("BELOW_MINIMUM");

    const above = calculateExchangeQuote("25000.01", baseRate);
    expect(above.valid).toBe(false);
    if (!above.valid) expect(above.code).toBe("ABOVE_MAXIMUM");
  });

  it("rejects more than 2 decimal places or non-positive USD amounts", () => {
    const prec = calculateExchangeQuote("100.123", baseRate);
    expect(prec.valid).toBe(false);
    if (!prec.valid) expect(prec.code).toBe("INVALID_PRECISION");

    const zero = calculateExchangeQuote("0", baseRate);
    expect(zero.valid).toBe(false);
    if (!zero.valid) expect(zero.code).toBe("INVALID_AMOUNT");
  });

  it("rejects paused service, inactive, expired, or future scheduled rates", () => {
    const paused = calculateExchangeQuote("100", { ...baseRate, isServiceEnabled: false });
    expect(paused.valid).toBe(false);
    if (!paused.valid) expect(paused.code).toBe("SERVICE_DISABLED");

    const future = calculateExchangeQuote("100", {
      ...baseRate,
      effectiveFrom: new Date(Date.now() + 86400_000),
    });
    expect(future.valid).toBe(false);
    if (!future.valid) expect(future.code).toBe("RATE_NOT_EFFECTIVE");

    const expired = calculateExchangeQuote("100", {
      ...baseRate,
      expiresAt: new Date(Date.now() - 1000),
    });
    expect(expired.valid).toBe(false);
    if (!expired.valid) expect(expired.code).toBe("RATE_EXPIRED");
  });
});

