/**
 * Mock contact endpoint: logs what it receives and saves nothing. The form posts here
 * after every step, each time with all the answers so far and any UTM values.
 */
export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);

  if (typeof payload?.email !== 'string' || !payload.email.includes('@')) {
    return Response.json({ error: 'A valid email is required.' }, { status: 400 });
  }

  console.log('[api/contact]', JSON.stringify(payload, null, 2));
  return Response.json({ ok: true });
}
