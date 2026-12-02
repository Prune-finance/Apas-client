import { z } from "zod";
import createAxiosInstance from "@/lib/axios";

const currencySchema = z.enum(["EUR", "GBP", "GHS", "USD"]);
const authorizationSchema = z.object({
  data: z.object({
    twoFactorToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    expiresIn: z.number().positive(),
  }),
});
const endpoints = {
  EUR: "/payout/send-money",
  GBP: "/payout/send-gbp",
  GHS: "/payout/send-ghs",
  USD: "/payout/send-usd",
};

export async function sendAuthorizedMoney(
  currency: string,
  transfer: Record<string, unknown>,
  code: string
) {
  if (!/^\d{6}$/.test(code)) throw new Error("Enter the 6-digit authentication code");
  const selectedCurrency = currencySchema.parse(currency);
  const stage = window.localStorage.getItem("stage") || "TEST";
  // Bind authorization to the exact JSON sent to payouts, including its reference.
  const body: Record<string, unknown> = JSON.parse(JSON.stringify(transfer));
  const auth = createAxiosInstance("auth");
  const payouts = createAxiosInstance("payouts");
  const { data } = await auth.post("/auth/transfer/authorize", {
    code,
    currency: selectedCurrency,
    transfer: body,
  });
  const { twoFactorToken } = authorizationSchema.parse(data).data;
  if ((window.localStorage.getItem("stage") || "TEST") !== stage) {
    throw new Error("The environment changed. Review the transfer and authorize it again.");
  }
  return payouts.post(endpoints[selectedCurrency], { ...body, twoFactorToken });
}
