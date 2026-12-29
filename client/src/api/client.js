let tokenGetter = null;

/** Clerk sets this so the API wrapper can read the current session token. */
export function setTokenGetter(getter) {
  tokenGetter = getter;
}

async function readToken() {
  if (!tokenGetter) return null;
  try {
    return await tokenGetter();
  } catch {
    return null;
  }
}

/**
 * Small fetch wrapper for the Forma API.
 * Adds the JSON content type and the Clerk session token when one exists.
 */
export async function api(
  path,
  { method = "GET", body, signal, headers = {} } = {},
) {
  const token = await readToken();
  const options = {
    method,
    signal,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  };
  if (body !== undefined) options.body = JSON.stringify(body);

  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch (networkError) {
    if (networkError.name === "AbortError") throw networkError;
    const error = new Error(
      "Cannot reach the server. Check that the API is running and try again.",
    );
    error.status = 0;
    throw error;
  }

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: "The server sent an unexpected response." };
  }

  if (!response.ok) {
    const error = new Error(
      data.message || `Request failed (${response.status}).`,
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
