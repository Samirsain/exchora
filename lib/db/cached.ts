import { cacheLife, cacheTag } from "next/cache";
import { getActiveExchangeRate, getPlatformSettingsSafe } from "@/lib/exchange/service";

export async function getCachedPlatformSettings() {
  "use cache";
  cacheTag("brand-settings");
  cacheLife("minutes");
  return getPlatformSettingsSafe();
}

export async function getCachedActiveRate() {
  "use cache";
  cacheTag("exchange-rate");
  cacheLife("minutes");
  return getActiveExchangeRate();
}

