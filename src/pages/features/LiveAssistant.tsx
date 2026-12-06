import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Mic, MicOff, Radio, Volume2 } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

const OUTPUT_SAMPLE_RATE = 24000;

function decodePcm16Base64ToFloat32(base64Data: string): Float32Array {
  const binaryString = atob(base64Data);
  const byteLen = binaryString.length;
  const bytes = new Uint8Array(byteLen);
  for (let i = 0; i < byteLen; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sampleCount = Math.floor(byteLen / 2);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

const LiveAssistant: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [status, setStatus] = useState('Desconectado');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sessionRef = useRef<any>(null);
  const nextPlayTimeRef = useRef<number>(0);

  const cleanupResources = () => {
    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    processorRef.current = null;

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }

    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (sessionRef.current && typeof sessionRef.current.close === 'function') {
      try {
        sessionRef.current.close();
      } catch {
        // ignore
      }
    }
    sessionRef.current = null;
    nextPlayTimeRef.current = 0;
  };

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, []);

  const playIncomingPcmChunk = (base64Pcm: string) => {
    const outCtx = outputCtxRef.current;
    if (!outCtx) return;

    const float32 = decodePcm16Base64ToFloat32(base64Pcm);
    if (float32.length === 0) return;

    const buffer = outCtx.createBuffer(1, float32.length, OUTPUT_SAMPLE_RATE);
    buffer.getChannelData(0).set(float32);

    const source = outCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(outCtx.destination);

    const startTime = Math.max(outCtx.currentTime, nextPlayTimeRef.current);
    source.start(startTime);
    nextPlayTimeRef.current = startTime + buffer.duration;
  };

  const connectLive = async () => {
    setErrorMsg(null);
    const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      setStatus('Requiere sesión local con clave Live');
      setErrorMsg(
        'Por seguridad, el bundle de producción no incluye GEMINI_API_KEY en el navegador. El asistente de voz en vivo funciona en entorno local (.env.local) o mediante un token efímero en servidor.'
      );
      return;
    }

    try {
      setStatus('Iniciando audio...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const ai = new GoogleGenAI({ apiKey });
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const inputCtx = new AudioCtx({ sampleRate: 16000 });
      const outputCtx = new AudioCtx({ sampleRate: OUTPUT_SAMPLE_RATE });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextPlayTimeRef.current = outputCtx.currentTime;

      setStatus('Conectando a Gemini Live...');

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-latest',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction:
            'Eres un experto asistente técnico de MedSunPool. Ayudas a los vendedores y técnicos con información sobre bombas, filtros, químicos y mantenimiento de piscinas. Habla en español conciso.',
        },
        callbacks: {
          onopen: () => {
            setStatus('Conectado - Escuchando...');
            setIsConnected(true);

            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = e => {
              const inputData = e.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                const clamped = Math.max(-1, Math.min(1, inputData[i]));
                int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
              }

              let binary = '';
              const bytes = new Uint8Array(int16.buffer);
              for (let i = 0; i < bytes.byteLength; i++) {
                binary += String.fromCharCode(bytes[i]);
              }
              const base64Data = btoa(binary);

              void sessionPromise.then(session => {
                sessionRef.current = session;
                session.sendRealtimeInput({
                  media: {
                    mimeType: 'audio/pcm;rate=16000',
                    data: base64Data,
                  },
                });
              });
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: (msg: LiveServerMessage) => {
            const parts = msg.serverContent?.modelTurn?.parts || [];
            for (const part of parts) {
              const audioData = part?.inlineData?.data;
              if (audioData) {
                playIncomingPcmChunk(audioData);
              }
            }
          },
          onclose: () => {
            setStatus('Desconectado');
            setIsConnected(false);
            cleanupResources();
          },
          onerror: e => {
            console.error(e);
            setStatus('Error de conexión');
            setIsConnected(false);
            setErrorMsg('No se pudo mantener la sesión de voz en tiempo real.');
            cleanupResources();
          },
        },
      });

      void sessionPromise
        .then(s => {
          sessionRef.current = s;
        })
        .catch(() => {});
    } catch (e: any) {
      console.error(e);
      setStatus('Error al iniciar micrófono');
      setErrorMsg(e?.message || 'Comprueba los permisos del micrófono.');
      cleanupResources();
    }
  };

  const disconnect = () => {
    cleanupResources();
    setIsConnected(false);
    setStatus('Desconectado');
  };

  return (
    <div className="max-w-2xl mx-auto text-center pt-10">
      <div
        className={`w-32 h-32 mx-auto rounded-full flex items-center justify-center mb-6 transition-all duration-500 ${
          isConnected
            ? 'bg-red-100 animate-pulse shadow-[0_0_30px_rgba(239,68,68,0.4)]'
            : 'bg-gray-100'
        }`}
      >
        {isConnected ? (
          <Mic size={48} className="text-red-500" />
        ) : (
          <MicOff size={48} className="text-gray-400" />
        )}
      </div>

      <h2 className="text-2xl font-bold text-navy mb-2">Asistente de Voz MedSunPool</h2>
      <p className="text-gray-500 mb-6">{status}</p>

      {errorMsg && (
        <div className="mb-6 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-xs text-left max-w-lg mx-auto">
          {errorMsg}
        </div>
      )}

      <div className="flex justify-center gap-4">
        {!isConnected ? (
          <button
            type="button"
            onClick={connectLive}
            className="bg-navy text-white px-8 py-3 rounded-full font-medium hover:scale-105 transition-transform flex items-center gap-2 shadow-lg"
          >
            <Radio size={20} />
            Iniciar Conversación
          </button>
        ) : (
          <button
            type="button"
            onClick={disconnect}
            className="bg-red-500 text-white px-8 py-3 rounded-full font-medium hover:scale-105 transition-transform shadow-lg"
          >
            Terminar
          </button>
        )}
      </div>

      <div className="mt-12 p-6 bg-white rounded-xl shadow-soft text-left">
        <h3 className="font-bold text-navy mb-2 flex items-center gap-2">
          <Volume2 size={18} />
          Instrucciones
        </h3>
        <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
          <li>Asegúrate de permitir el acceso al micrófono.</li>
          <li>Puedes preguntar sobre inventario, soluciones químicas o instalación de bombas.</li>
          <li>La respuesta de audio es decodificada y reproducida en tiempo real mediante Web Audio API (PCM 24 kHz).</li>
        </ul>
      </div>
    </div>
  );
};

export default LiveAssistant;
