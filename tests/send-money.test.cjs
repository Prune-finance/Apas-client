const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const source = fs.readFileSync(
  path.join(__dirname, "../src/lib/actions/send-money.ts"),
  "utf8"
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

function createHarness({ payoutError } = {}) {
  const calls = [];
  const exports = {};
  const context = {
    exports,
    require: (name) => {
      if (name === "zod") return require("zod");
      if (name === "axios") return { default: require("axios") };
      assert.equal(name, "@/lib/axios");
      return {
        default: (service) => ({
          post: async (endpoint, body) => {
            calls.push({ service, endpoint, body: JSON.parse(JSON.stringify(body)) });
            if (payoutError) throw payoutError;
            return { data: { status: true } };
          },
        }),
      };
    },
  };
  vm.runInNewContext(compiled, context);
  return {
    send: exports.sendAuthorizedMoney,
    isInvalidCode: exports.isInvalidSendAuthenticationCode,
    calls,
  };
}

for (const [currency, endpoint] of Object.entries({
  EUR: "/payout/send-money",
  GBP: "/payout/send-gbp",
  GHS: "/payout/send-ghs",
  USD: "/payout/send-usd",
})) {
  for (const beneficiaryType of ["INDIVIDUAL", "COMPANY"]) {
    test(`${currency} ${beneficiaryType} sends the code with the existing payout`, async () => {
      const { send, calls } = createHarness();
      const transfer = { amount: 50, reference: "reference-1", beneficiaryType };
      const result = await send(currency, transfer, "012345");
      assert.equal(result.data.status, true);
      assert.equal(calls.length, 1);
      assert.equal(calls[0].service, "payouts");
      assert.equal(calls[0].endpoint, endpoint);
      assert.deepEqual(calls[0].body, { ...transfer, twoFactorToken: "012345" });
      assert.equal("twoFactorToken" in transfer, false);
    });
  }
}

test("rejects missing, short, long, and non-numeric codes before any request", async () => {
  const { send, calls } = createHarness();
  for (const code of ["", "12345", "1234567", "abcdef", " 123456"]) {
    await assert.rejects(send("EUR", { amount: 50 }, code), /6-digit/);
  }
  assert.equal(calls.length, 0);
});

test("rejects unsupported currencies instead of defaulting to EUR", async () => {
  const { send, calls } = createHarness();
  await assert.rejects(send("NGN", { amount: 50 }, "123456"));
  assert.equal(calls.length, 0);
});

test("propagates payout failures and uses the new code on retry", async () => {
  const { send, calls } = createHarness({ payoutError: new Error("Transfer rejected") });
  await assert.rejects(send("EUR", { amount: 50 }, "123456"), /Transfer rejected/);
  await assert.rejects(send("EUR", { amount: 50 }, "654321"), /Transfer rejected/);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].body.twoFactorToken, "123456");
  assert.equal(calls[1].body.twoFactorToken, "654321");
});

test("uses the entered code even if the transfer contains a token", async () => {
  const { send, calls } = createHarness();
  await send("EUR", { amount: 50, twoFactorToken: "old-token" }, "012345");
  assert.equal(calls[0].body.twoFactorToken, "012345");
});

test("recognizes invalid and reused authentication code responses", () => {
  const { isInvalidCode } = createHarness();
  for (const message of ["Invalid authentication code", "Invalid or already used authentication code"]) {
    assert.equal(isInvalidCode({ isAxiosError: true, response: { status: 401, data: { message } } }), true);
  }
});

test("does not mistake unrelated failures for invalid authentication codes", () => {
  const { isInvalidCode } = createHarness();
  for (const error of [
    new Error("Invalid authentication code"),
    { isAxiosError: true, response: { status: 401, data: { message: "Not Authorized" } } },
    { isAxiosError: true, response: { status: 401, data: { message: "Too many attempts. Please try again later" } } },
    { isAxiosError: true, response: { status: 500, data: {} } },
    { isAxiosError: true },
  ]) {
    assert.equal(isInvalidCode(error), false);
  }
});
