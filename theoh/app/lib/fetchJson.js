export async function parseJsonResponse(res) {
  const contentType = res.headers.get("content-type") || "";
  const text = await res.text();

  if (!contentType.includes("application/json")) {
    if (text.trimStart().startsWith("<!DOCTYPE") || text.trimStart().startsWith("<html")) {
      throw new Error(
        `Server returned HTML instead of JSON (${res.status}). Run "npm run dev" from the theoh folder.`
      );
    }
    throw new Error(text || `Unexpected response (${res.status}).`);
  }

  try {
    return text ? JSON.parse(text) : null;
  } catch {
    if (text.trimStart().startsWith("<!DOCTYPE") || text.trimStart().startsWith("<html")) {
      throw new Error(
        `Server returned HTML instead of JSON (${res.status}). Run "npm run dev" from the theoh folder.`
      );
    }
    throw new Error(`Invalid JSON response (${res.status}).`);
  }
}
