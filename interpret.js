export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // CORS — allow your Netlify/Vercel domain
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  const { type, text, isPremium, dreams } = req.body;

  let system, userContent;

  if (type === 'patterns') {
    const list = (dreams || []).slice(0, 12)
      .map(d => `[${d.date}] ${d.title}: ${d.text}`).join('\n\n');
    system = `You are a Jungian dream analyst. Analyze a series of dreams and find patterns. Write in flowing literary prose, no bullet lists. Cover: recurring symbols, dominant emotional tone, what the psyche seems to be working through, and a final "Dream Signature" — a poetic phrase capturing this dreamer's inner landscape. Under 220 words. Be specific and insightful.`;
    userContent = `Analyze:\n\n${list}`;
  } else {
    system = isPremium
      ? `You are a poetic dream interpreter drawing from Jungian archetypes, mythology, and symbolism. Write in lyrical literary prose — no bullet lists. Use these four sections separated by a blank line:\n\nSYMBOLS — Identify 2-3 key symbols and their deeper meaning in one flowing paragraph.\n\nEMOTIONAL CURRENT — What emotion or tension runs beneath the surface?\n\nTHE DEEPER MESSAGE — What might the subconscious be processing?\n\nYOUR ARCHETYPE TONIGHT — A poetic archetype title and one sentence explaining it.\n\nAround 200 words. Be mysterious, insightful, specific.`
      : `You are a mysterious dream interpreter. Write 2 evocative sentences about this dream's meaning — poetic, intriguing, leaving the person wanting more. End with exactly: "✦ Unlock the full symbolic reading…"`;
    userContent = `Dream: ${text}`;
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system,
        messages: [{ role: 'user', content: userContent }],
      }),
    });

    const data = await response.json();

    if (data.error) {
      return res.status(500).json({ error: data.error.message });
    }

    return res.status(200).json({ result: data.content?.[0]?.text ?? 'The dream realm is silent tonight…' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to reach interpretation service' });
  }
}
