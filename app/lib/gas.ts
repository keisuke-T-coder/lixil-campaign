export type GasPayload = {
  action: "list" | "create";
  data?: Record<string, unknown>;
};

export async function callGas(payload: GasPayload) {
  const gasUrl = process.env.GAS_WEB_APP_URL;

  if (!gasUrl) {
    return {
      ok: true,
      mock: true,
      message: "GAS_WEB_APP_URL is not configured. Returning mock response."
    };
  }

  const response = await fetch(gasUrl, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify(payload),
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`GAS request failed: ${response.status}`);
  }

  return response.json();
}
