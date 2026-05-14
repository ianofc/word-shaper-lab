import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Mic, MicOff, Upload, Image as ImageIcon, Copy, Check, Terminal } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Conversor Geek :: Binário 5-bit / ASCII / Hex" },
      { name: "description", content: "Converta texto em binário (sequência 5 dígitos), ASCII e hexadecimal com estilo geek." },
    ],
  }),
});

// 5-bit binary conversion (A=00001, B=00010, ... Z=11010). Non-letters use ASCII fallback.
function toBinary5(text: string): string {
  return text
    .toUpperCase()
    .split("")
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (ch >= "A" && ch <= "Z") {
        const n = code - 64; // A=1
        return n.toString(2).padStart(5, "0");
      }
      if (ch === " ") return "·····";
      return code.toString(2).padStart(5, "0");
    })
    .join(" ");
}

function toAscii(text: string): string {
  return text.split("").map((c) => c.charCodeAt(0)).join(" ");
}

function toHex(text: string): string {
  return text
    .split("")
    .map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"))
    .join(" ");
}

function toBinary8(text: string): string {
  return text
    .split("")
    .map((c) => c.charCodeAt(0).toString(2).padStart(8, "0"))
    .join(" ");
}

type ResultKey = "bin5" | "ascii" | "hex" | "bin8";

function Index() {
  const [text, setText] = useState("LOVABLE");
  const [bgUrl, setBgUrl] = useState<string | null>(null);
  const [opacity, setOpacity] = useState(70);
  const [listening, setListening] = useState(false);
  const [copied, setCopied] = useState<ResultKey | null>(null);
  const recognitionRef = useRef<any>(null);

  const results = useMemo(
    () => ({
      bin5: toBinary5(text),
      ascii: toAscii(text),
      hex: toHex(text),
      bin8: toBinary8(text),
    }),
    [text]
  );

  const startListening = () => {
    const SR =
      (typeof window !== "undefined" && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) ||
      null;
    if (!SR) {
      alert("Reconhecimento de voz não suportado neste navegador.");
      return;
    }
    const rec = new SR();
    rec.lang = "pt-BR";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setText(transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
    recognitionRef.current = rec;
    setListening(true);
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const onUploadBg = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setBgUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const copy = async (key: ResultKey, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  // 1 - opacity/100 = transparency of overlay over image. User wants image transparency: image alpha = 1 - overlayDarkness.
  // We render image with opacity = (100 - opacity)/100? Actually: "transparência de 70%" -> image is 30% visible.
  // We'll interpret slider value as TRANSPARENCY %. So image opacity = (100 - value)/100.
  const imageOpacity = (100 - opacity) / 100;

  return (
    <div className="relative min-h-screen overflow-hidden bg-background font-mono text-neon-green">
      {/* Background image layer */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center transition-opacity duration-300"
        style={{
          backgroundImage: bgUrl ? `url(${bgUrl})` : "radial-gradient(ellipse at center, oklch(0.2 0.05 270) 0%, oklch(0.08 0.02 270) 70%)",
          opacity: bgUrl ? imageOpacity : 1,
        }}
      />
      {/* Scanlines + vignette */}
      <div aria-hidden className="scanlines pointer-events-none fixed inset-0 z-10" />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 40%, oklch(0.05 0.02 270 / 0.6) 100%)",
        }}
      />

      <main className="relative z-20 mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Header */}
        <header className="mb-10 text-center">
          <div className="mb-3 flex items-center justify-center gap-2 text-neon-cyan">
            <Terminal className="h-5 w-5" />
            <span className="text-xs uppercase tracking-[0.4em]">root@geek:~#</span>
          </div>
          <h1 className="font-display text-3xl font-black uppercase text-neon-green text-glow animate-flicker sm:text-5xl">
            Conversor Binário
          </h1>
          <p className="mt-2 text-sm text-neon-cyan/80 sm:text-base">
            // Sequência 5-dígitos • ASCII • Hexadecimal
          </p>
        </header>

        {/* Input panel */}
        <section className="mb-6 rounded-lg border border-neon-green/40 bg-black/60 p-4 backdrop-blur-sm shadow-[0_0_30px_rgba(0,255,128,0.15)] sm:p-6">
          <label className="mb-2 block text-xs uppercase tracking-widest text-neon-cyan">
            &gt; Digite ou fale uma palavra
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="HELLO_WORLD"
              className="flex-1 rounded-md border border-neon-green/40 bg-black/70 px-4 py-3 font-mono text-lg uppercase text-neon-green outline-none placeholder:text-neon-green/30 focus:border-neon-green focus:shadow-[0_0_15px_var(--neon-green)]"
            />
            <button
              onClick={listening ? stopListening : startListening}
              className={`flex items-center justify-center gap-2 rounded-md border px-5 py-3 font-display text-sm uppercase tracking-wider transition-all ${
                listening
                  ? "border-neon-magenta bg-neon-magenta/20 text-neon-magenta shadow-[0_0_15px_var(--neon-magenta)]"
                  : "border-neon-cyan text-neon-cyan hover:bg-neon-cyan/10 hover:shadow-[0_0_15px_var(--neon-cyan)]"
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {listening ? "Ouvindo..." : "Falar"}
            </button>
          </div>
        </section>

        {/* Results */}
        <section className="grid gap-4">
          <ResultBlock label="Binário · 5 dígitos (A=00001 … Z=11010)" value={results.bin5} onCopy={() => copy("bin5", results.bin5)} copied={copied === "bin5"} />
          <ResultBlock label="Binário · 8 bits (ASCII)" value={results.bin8} onCopy={() => copy("bin8", results.bin8)} copied={copied === "bin8"} />
          <ResultBlock label="ASCII · decimal" value={results.ascii} onCopy={() => copy("ascii", results.ascii)} copied={copied === "ascii"} />
          <ResultBlock label="Hexadecimal" value={results.hex} onCopy={() => copy("hex", results.hex)} copied={copied === "hex"} />
        </section>

        {/* Background controls */}
        <section className="mt-8 rounded-lg border border-neon-magenta/40 bg-black/60 p-4 backdrop-blur-sm sm:p-6">
          <h2 className="mb-3 flex items-center gap-2 font-display text-sm uppercase tracking-wider text-neon-magenta">
            <ImageIcon className="h-4 w-4" /> Plano de fundo
          </h2>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-neon-magenta/60 px-4 py-2 text-xs uppercase tracking-wider text-neon-magenta hover:bg-neon-magenta/10">
              <Upload className="h-4 w-4" />
              {bgUrl ? "Trocar imagem" : "Enviar imagem"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUploadBg(e.target.files[0])}
              />
            </label>
            {bgUrl && (
              <button
                onClick={() => setBgUrl(null)}
                className="text-xs uppercase tracking-wider text-neon-cyan/70 hover:text-neon-cyan"
              >
                remover
              </button>
            )}
            <div className="flex-1">
              <div className="mb-1 flex justify-between text-xs text-neon-cyan/80">
                <span>Transparência</span>
                <span className="font-bold text-neon-green">{opacity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-full accent-[var(--neon-green)]"
              />
            </div>
          </div>
        </section>

        <footer className="mt-10 text-center text-xs text-neon-cyan/50">
          <span className="animate-pulse">█</span> sistema online · pronto para entrada
        </footer>
      </main>
    </div>
  );
}

function ResultBlock({
  label,
  value,
  onCopy,
  copied,
}: {
  label: string;
  value: string;
  onCopy: () => void;
  copied: boolean;
}) {
  return (
    <div className="group rounded-lg border border-neon-green/30 bg-black/60 p-4 backdrop-blur-sm transition-all hover:border-neon-green/60 hover:shadow-[0_0_20px_rgba(0,255,128,0.2)]">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs uppercase tracking-widest text-neon-cyan">// {label}</span>
        <button
          onClick={onCopy}
          className="flex items-center gap-1 rounded border border-neon-green/40 px-2 py-1 text-[10px] uppercase tracking-wider text-neon-green/80 hover:bg-neon-green/10 hover:text-neon-green"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "copiado" : "copiar"}
        </button>
      </div>
      <p className="break-all font-mono text-sm leading-relaxed text-neon-green text-glow sm:text-base">
        {value || <span className="text-neon-green/30">// aguardando entrada...</span>}
      </p>
    </div>
  );
}
