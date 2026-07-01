export async function parseJsonResponse(res) {
  const contentType = res.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    const text = await res.text();
    if (text.trimStart().startsWith("<!DOCTYPE") || text.trimStart().startsWith("<html")) {
      throw new Error(
        `Server returned HTML instead of JSON (${res.status}). Restart the dev server from the theoh folder.`
      );
    }
    throw new Error(text || `Unexpected response (${res.status}).`);
  }

  return res.json();
}
