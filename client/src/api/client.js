const TOKEN_KEY = 'forma_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage can be blocked in private browsers. The app still works for this tab.
  }
}

/**
 * Small fetch wrapper for the Forma API.
 * Adds the JSON content type and the login token when one exists.
 */
export async function api(path, { method = 'GET', body, signal, headers = {} } = {}) {
  const token = getToken();
  const options = {
    method,
    signal,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  };
  if (body !== undefined) options.body = JSON.stringify(body);

  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch (networkError) {
    if (networkError.name === 'AbortError') throw networkError;
    const error = new Error('Cannot reach the server. Check that the API is running and try again.');
    error.status = 0;
    throw error;
  }

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: 'The server sent an unexpected response.' };
  }

  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status}).`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
