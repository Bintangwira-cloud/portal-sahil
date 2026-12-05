import { NextRequest, NextResponse } from "next/server";
import { EdgeTTS } from "node-edge-tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// In-memory cooldown to avoid spamming Google AI Studio when 429 rate limit is reached
let geminiTtsCooldownUntil = 0;

function pcmToWav(pcmBuffer: Buffer, sampleRate = 24000): Buffer {
  const wavHeader = Buffer.alloc(44);
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const chunkSize = 36 + dataSize;

  wavHeader.write("RIFF", 0);
  wavHeader.writeUInt32LE(chunkSize, 4);
  wavHeader.write("WAVE", 8);
  wavHeader.write("fmt ", 12);
  wavHeader.writeUInt32LE(16, 16);
  wavHeader.writeUInt16LE(1, 20); // PCM format
  wavHeader.writeUInt16LE(numChannels, 22);
  wavHeader.writeUInt32LE(sampleRate, 24);
  wavHeader.writeUInt32LE(byteRate, 28);
  wavHeader.writeUInt16LE(blockAlign, 32);
  wavHeader.writeUInt16LE(bitsPerSample, 34);
  wavHeader.write("data", 36);
  wavHeader.writeUInt32LE(dataSize, 40);

  return Buffer.concat([wavHeader, pcmBuffer]);
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const text = searchParams.get("text") || "";
    const requestedVoice = searchParams.get("voice") || "gemini"; // "gemini" | "ar-SA-HamedNeural"
    const apiKey = process.env.GEMINI_API_KEY;

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    const sanitizedText = text.slice(0, 600);

    // 1. PRIMARY: Official Google Gemini Native TTS (with multi-model fallback, rate limit cooldown & instant failover to Edge TTS)
    const isGeminiAvailable = apiKey && (requestedVoice === "gemini" || requestedVoice.startsWith("gemini")) && Date.now() > geminiTtsCooldownUntil;
    if (isGeminiAvailable) {
      const ttsModels = ["gemini-3.1-flash-tts", "gemini-2.5-flash-preview-tts"];
      for (const ttsModel of ttsModels) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 2500);

          const url = `https://generativelanguage.googleapis.com/v1beta/models/${ttsModel}:generateContent?key=${apiKey}`;
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: sanitizedText,
                    },
                  ],
                },
              ],
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: "Charon", // Deep, masculine, resonant Saudi/Arabic ustadz persona
                    },
                  },
                },
              },
            }),
          });
          clearTimeout(timeoutId);

          if (res.ok) {
            const data = await res.json();
            const base64Audio = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              const pcmBuffer = Buffer.from(base64Audio, "base64");
              const wavBuffer = pcmToWav(pcmBuffer, 24000);

              return new NextResponse(new Uint8Array(wavBuffer), {
                status: 200,
                headers: {
                  "Content-Type": "audio/wav",
                  "Content-Length": wavBuffer.length.toString(),
                  "Cache-Control": "public, max-age=86400, s-maxage=86400",
                  "X-TTS-Engine": `Gemini-${ttsModel}-Charon`,
                },
              });
            }
          } else if (res.status === 429) {
            console.warn(`Gemini TTS (${ttsModel}) 429 rate limit. Setting 60s cooldown for Google AI Studio.`);
            geminiTtsCooldownUntil = Date.now() + 60 * 1000;
          }
        } catch (geminiErr: any) {
          console.warn(`Gemini TTS (${ttsModel}) error/timeout:`, geminiErr.message || geminiErr);
        }
      }
    }

    // 2. SECONDARY FALLBACK: Microsoft Edge Neural TTS (ar-SA-HamedNeural)
    const tts = new EdgeTTS({
      voice: "ar-SA-HamedNeural",
      lang: "ar-SA",
      outputFormat: "audio-24khz-48kbitrate-mono-mp3",
    });

    const chunks: Buffer[] = [];
    for await (const chunk of tts.streamAudio(sanitizedText)) {
      if (Buffer.isBuffer(chunk)) {
        chunks.push(chunk);
      }
    }

    if (chunks.length > 0) {
      const audioBuffer = Buffer.concat(chunks);
      return new NextResponse(new Uint8Array(audioBuffer), {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Content-Length": audioBuffer.length.toString(),
          "Cache-Control": "public, max-age=86400, s-maxage=86400",
          "X-TTS-Engine": "EdgeTTS-HamedNeural",
        },
      });
    }

    return NextResponse.json({ error: "Failed to generate audio stream" }, { status: 500 });
  } catch (error: any) {
    console.error("Error in /api/tts:", error);
    return NextResponse.json(
      { error: "TTS generation failed", message: error?.message || String(error) },
      { status: 500 }
    );
  }
}
