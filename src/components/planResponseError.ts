export async function planResponseError(response: Response): Promise<Error> {
  const fallback = `Plan request failed (${response.status}).`;
  try {
    const body = (await response.json()) as { error?: string };
    return new Error(body.error || fallback);
  } catch {
    return new Error(fallback);
  }
}
