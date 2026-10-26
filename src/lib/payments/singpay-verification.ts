const SINGPAY_BASE_URL = process.env.SINGPAY_BASE_URL || "https://gateway.singpay.ga/v1/";
const TERMINAL_FAILURES = new Set([
  "passworderror",
  "balanceerror",
  "timeouterror",
  "error",
]);

export type VerifiedSingPayTransaction = {
  id: string;
  reference: string;
  amount: number;
  status: string;
  result: string;
};

function asObject(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function unwrapTransaction(value: unknown): Record<string, unknown> | null {
  const root = asObject(value);
  if (!root) return null;
  return asObject(root.transaction) ?? root;
}

function parseAmount(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (typeof value === "string" && !/^\d+(?:\.0+)?$/.test(value.trim())) return null;
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

function parseTransaction(value: unknown): VerifiedSingPayTransaction | null {
  const tx = unwrapTransaction(value);
  if (!tx) return null;
  const id = tx.id ?? tx._id;
  const amount = parseAmount(tx.amount);
  if (
    (typeof id !== "string" && typeof id !== "number") ||
    typeof tx.reference !== "string" ||
    amount === null ||
    typeof tx.status !== "string" ||
    typeof tx.result !== "string"
  ) return null;

  return {
    id: String(id),
    reference: tx.reference,
    amount,
    status: tx.status,
    result: tx.result,
  };
}

function credentials() {
  const clientId = process.env.SINGPAY_CLIENT_ID;
  const clientSecret = process.env.SINGPAY_CLIENT_SECRET;
  const wallet = process.env.SINGPAY_WALLET;
  if (!clientId || !clientSecret || !wallet) return null;
  return {
    "x-client-id": clientId,
    "x-client-secret": clientSecret,
    "x-wallet": wallet,
  };
}

async function getSingPayJson(path: string): Promise<unknown | null> {
  const headers = credentials();
  if (!headers) return null;
  try {
    const url = new URL(path, SINGPAY_BASE_URL);
    const response = await fetch(url, {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export async function verifySingPayByReference(
  reference: string,
  expectedAmount: unknown,
): Promise<VerifiedSingPayTransaction | null> {
  const expected = parseAmount(expectedAmount);
  if (expected === null) return null;

  const search = await getSingPayJson(
    `transaction/api/search/by-reference/${encodeURIComponent(reference)}`,
  );
  const found = parseTransaction(search);
  if (!found || found.reference !== reference) return null;

  return verifySingPayById(found.id, reference, expected);
}

export async function verifySingPayById(
  id: string,
  expectedReference: string,
  expectedAmount: unknown,
): Promise<VerifiedSingPayTransaction | null> {
  const expected = parseAmount(expectedAmount);
  if (!id || expected === null) return null;

  const response = await getSingPayJson(
    `transaction/api/status/${encodeURIComponent(id)}`,
  );
  const verified = parseTransaction(response);
  if (
    !verified ||
    verified.id !== id ||
    verified.reference !== expectedReference ||
    verified.amount !== expected
  ) return null;

  return verified;
}

export function terminalPaymentStatus(
  transaction: VerifiedSingPayTransaction,
): "success" | "failed" | null {
  const status = transaction.status.toLowerCase();
  const result = transaction.result.toLowerCase();
  if (status !== "terminate") return null;
  if (result === "success") return "success";
  if (TERMINAL_FAILURES.has(result)) return "failed";
  return null;
}

export function verifiedTransactionSummary(transaction: VerifiedSingPayTransaction) {
  return {
    id: transaction.id,
    reference: transaction.reference,
    amount: transaction.amount,
    status: transaction.status,
    result: transaction.result,
  };
}
