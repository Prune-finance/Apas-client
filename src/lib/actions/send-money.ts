import { z } from "zod";
import axios from "axios";
import createAxiosInstance from "@/lib/axios";

const currencySchema = z.enum(["EUR", "GBP", "GHS", "USD"]);
const endpoints = {
  EUR: "/payout/send-money",
  GBP: "/payout/send-gbp",
  GHS: "/payout/send-ghs",
  USD: "/payout/send-usd",
};

export function isInvalidSendAuthenticationCode(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  const message: unknown = error.response?.data?.message;
  return typeof message === "string" &&
    /^(invalid authentication code|invalid or already used authentication code)\.?$/i.test(message.trim());
}

export async function sendAuthorizedMoney(
  currency: string,
  transfer: Record<string, unknown>,
  code: string
) {
  if (!/^\d{6}$/.test(code)) throw new Error("Enter the 6-digit authentication code");
  const selectedCurrency = currencySchema.parse(currency);
  const payouts = createAxiosInstance("payouts");
  return payouts.post(endpoints[selectedCurrency], { ...transfer, twoFactorToken: code });
}
