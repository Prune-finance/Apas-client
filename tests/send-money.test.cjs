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

function createHarness({ response, authError, payoutError, changeStage = false } = {}) {
  const calls = [];
  let stage = "TEST";
  let tokenNumber = 0;
  const exports = {};
  const context = {
    exports,
    window: { localStorage: { getItem: () => stage } },
    require: (name) => {
      if (name === "zod") return require("zod");
      assert.equal(name, "@/lib/axios");
      return {
        default: (service) => ({
          post: async (endpoint, body) => {
            calls.push({ service, endpoint, body: JSON.parse(JSON.stringify(body)), stage });
            if (service === "auth") {
              if (authError) throw authError;
              if (changeStage) stage = "LIVE";
              tokenNumber += 1;
              return { data: response || { data: {
                twoFactorToken: String(tokenNumber).padStart(43, "a"),
                expiresIn: 120,
              } } };
            }
            if (payoutError) throw payoutError;
            return { data: { status: true } };
          },
        }),
      };
    },
  };
  vm.runInNewContext(compiled, context);
  return { send: exports.sendAuthorizedMoney, calls };
}

for (const [currency, endpoint] of Object.entries({
  EUR: "/payout/send-money",
  GBP: "/payout/send-gbp",
  GHS: "/payout/send-ghs",
  USD: "/payout/send-usd",
})) {
  for (const beneficiaryType of ["INDIVIDUAL", "COMPANY"]) {
    test(`${currency} ${beneficiaryType} authorizes the exact payout before sending`, async () => {
      const { send, calls } = createHarness();
      const transfer = { amount: 50, reference: "reference-1", beneficiaryType, optional: undefined };
      const result = await send(currency, transfer, "012345");
      assert.equal(result.data.status, true);
      assert.equal(calls.length, 2);
      assert.equal(calls[0].service, "auth");
      assert.equal(calls[0].endpoint, "/auth/transfer/authorize");
      assert.equal(calls[0].body.code, "012345");
      assert.equal(calls[0].body.currency, currency);
      assert.equal(calls[1].service, "payouts");
      assert.equal(calls[1].endpoint, endpoint);
      const { twoFactorToken, ...payout } = calls[1].body;
      assert.match(twoFactorToken, /^[A-Za-z0-9_-]{43}$/);
      assert.deepEqual(payout, calls[0].body.transfer);
      assert.equal(payout.reference, transfer.reference);
      assert.equal(payout.beneficiaryType, beneficiaryType);
      assert.equal("code" in calls[1].body, false);
      assert.equal("twoFactorToken" in transfer, false);
      assert.equal(calls[0].stage, calls[1].stage);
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

test("does not submit a payout when authenticator verification fails", async () => {
  const { send, calls } = createHarness({ authError: new Error("Invalid authentication code") });
  await assert.rejects(send("EUR", { amount: 50 }, "123456"), /Invalid authentication code/);
  assert.equal(calls.length, 1);
});

test("does not submit a payout when the issued token response is malformed", async () => {
  for (const response of [
    { data: { twoFactorToken: "123456", expiresIn: 120 } },
    { data: { twoFactorToken: "a".repeat(43), expiresIn: 0 } },
    { meta: { token: "login-token" } },
  ]) {
    const { send, calls } = createHarness({ response });
    await assert.rejects(send("EUR", { amount: 50 }, "123456"));
    assert.equal(calls.length, 1);
  }
});

test("does not submit a payout if the environment changes during authorization", async () => {
  const { send, calls } = createHarness({ changeStage: true });
  await assert.rejects(send("EUR", { amount: 50 }, "123456"), /environment changed/);
  assert.equal(calls.length, 1);
});

test("propagates payout failures and obtains a fresh token on the next attempt", async () => {
  const { send, calls } = createHarness({ payoutError: new Error("Transfer rejected") });
  await assert.rejects(send("EUR", { amount: 50 }, "123456"), /Transfer rejected/);
  await assert.rejects(send("EUR", { amount: 50 }, "654321"), /Transfer rejected/);
  assert.equal(calls.length, 4);
  assert.notEqual(calls[1].body.twoFactorToken, calls[3].body.twoFactorToken);
  assert.equal(calls[2].body.code, "654321");
});

test("snapshots the transfer before awaiting authorization", async () => {
  const { send, calls } = createHarness();
  const transfer = { amount: 50, beneficiary: { name: "Original" } };
  const pending = send("EUR", transfer, "123456");
  transfer.amount = 100;
  transfer.beneficiary.name = "Changed";
  await pending;
  assert.equal(calls[1].body.amount, 50);
  assert.equal(calls[1].body.beneficiary.name, "Original");
});
