export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Nur POST-Anfragen erlaubt." });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.AGENT_PLATFORM_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "Kein API-Schlüssel auf dem Server hinterlegt (GEMINI_API_KEY fehlt).",
    });
  }

  try {
    const { imageBase64, mimeType = "image/jpeg", prompt } = req.body || {};
    if (!imageBase64) {
      return res.status(400).json({ error: "Es wurde kein Bild übertragen." });
    }

    const cleanBase64 = String(imageBase64).replace(/^data:[^;]+;base64,/, "");
    const instruction =
      prompt ||
      "Entziffere den handgeschriebenen Text auf diesem Bild so genau wie möglich und gib nur den erkannten Text aus.";

    const model = "gemini-3.5-flash-lite";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const googleResponse = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: instruction },
              {
                inlineData: {
                  mimeType,
                  data: cleanBase64,
                },
              },
            ],
          },
        ],
      }),
    });

    const data = await googleResponse.json();

    if (!googleResponse.ok) {
      return res.status(googleResponse.status).json({
        error: data?.error?.message || "Fehler bei der Anfrage an Google.",
      });
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part?.text || "")
        .join("")
        .trim() || "";

    return res.status(200).json({ text });
  } catch (err) {
    return res.status(500).json({
      error: err?.message || "Unerwarteter Serverfehler.",
    });
  }
}
