import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Mic, MicOff, Upload, Image as ImageIcon, Copy, Check, Terminal, Power } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Conversor Geek :: Binário 5-bit / ASCII / Hex" },
      { name: "description", content: "Converta texto em binário (sequência 5 dígitos), ASCII e hexadecimal com estilo geek." },
    ],
  }),
});

function toBinary5(text: string): string {
  return text
    .toUpperCase()
    .split("")
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (ch >= "A" && ch <= "Z") return (code - 64).toString(2).padStart(5, "0");
      if (ch === " ") return "·····";
      return code.toString(2).padStart(5, "0");
    })
    .join(" ");
}
const toAscii = (t: string) => t.split("").map((c) => c.charCodeAt(0)).join(" ");
const toHex = (t: string) => t.split("").map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")).join(" ");
const toBinary8 = (t: string) => t.split("").map((c) => c.charCodeAt(0).toString(2).padStart(8, "0")).join(" ");

type ResultKey = "bin5" | "bin8" | "ascii" | "hex";

const ACCENT: Record<ResultKey, { color: string; ring: string; chip: string }> = {
  bin5: { color: "text-neon-green", ring: "border-neon-green/40 hover:border-neon-green hover:shadow-[0_0_24px_rgba(0,255,128,0.25)]", chip: "bg-neon-green/15 text-neon-green border-neon-green/40" },
  bin8: { color: "text-neon-cyan", ring: "border-neon-cyan/40 hover:border-neon-cyan hover:shadow-[0_0_24px_rgba(0,200,255,0.25)]", chip: "bg-neon-cyan/15 text-neon-cyan border-neon-cyan/40" },
  ascii: { color: "text-amber-300", ring: "border-amber-300/40 hover:border-amber-300 hover:shadow-[0_0_24px_rgba(255,200,0,0.25)]", chip: "bg-amber-300/15 text-amber-300 border-amber-300/40" },
  hex: { color: "text-neon-magenta", ring: "border-neon-magenta/40 hover:border-neon-magenta hover:shadow-[0_0_24px_rgba(255,0,200,0.25)]", chip: "bg-neon-magenta/15 text-neon-magenta border-neon-magenta/40" },
};

function Index() {
  const [text, setText] = useState("LOVABLE");
  const [bgUrl, setBgUrl] = useState<string | null>(null);
  const [opacity, setOpacity] = useState(70);
  const [scanlines, setScanlines] = useState(true);
  const [listening, setListening] = useState(false);
  const [copied, setCopied] = useState<ResultKey | null>(null);
  const recognitionRef = useRef<any>(null);

  const results = useMemo(
    () => ({ bin5: toBinary5(text), bin8: toBinary8(text), ascii: toAscii(text), hex: toHex(text) }),
    [text]
  );

  const startListening = () => {
    const SR = (typeof window !== "undefined" && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) || null;
    if (!SR) return alert("Reconhecimento de voz não suportado neste navegador.");
    const rec = new SR();
    rec.lang = "pt-BR";
    rec.interimResults = false;
    rec.onresult = (e: any) => setText(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
    recognitionRef.current = rec;
    setListening(true);
  };
  const stopListening = () => { recognitionRef.current?.stop(); setListening(false); };

  const onUploadBg = (file: File) => {
    const r = new FileReader();
    r.onload = () => setBgUrl(r.result as string);
    r.readAsDataURL(file);
  };

  const copy = async (key: ResultKey, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const imageOpacity = (100 - opacity) / 100;

  return (
    <div className="relative min-h-screen overflow-hidden bg-background font-mono text-neon-green">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center transition-opacity duration-300"
        style={{
          backgroundImage: bgUrl ? `url(${bgUrl})` : "radial-gradient(ellipse at center, oklch(0.2 0.05 270) 0%, oklch(0.08 0.02 270) 70%)",
          opacity: bgUrl ? imageOpacity : 1,
        }}
      />
      {scanlines && <div aria-hidden className="scanlines pointer-events-none fixed inset-0 z-10" />}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-10" style={{ background: "radial-gradient(ellipse at center, transparent 40%, oklch(0.05 0.02 270 / 0.6) 100%)" }} />

      <main className="relative z-20 mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-14">
        <header className="mb-8 text-center animate-fade-in">
          <div className="mb-3 flex items-center justify-center gap-2 text-neon-cyan">
            <Terminal className="h-5 w-5" />
            <span className="text-xs uppercase tracking-[0.4em]">root@geek:~#</span>
          </div>
          <h1 className="font-display text-3xl font-black uppercase text-neon-green text-glow animate-flicker sm:text-5xl">
            Conversor Binário
          </h1>
          <p className="mt-2 text-sm text-neon-cyan/80 sm:text-base">
            // 5-dígitos · ASCII · Hexadecimal
          </p>
        </header>

        {/* Input */}
        <section className="mb-6 rounded-lg border border-neon-green/40 bg-black/60 p-4 backdrop-blur-sm shadow-[0_0_30px_rgba(0,255,128,0.15)] sm:p-6 animate-fade-in">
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
              className={`flex items-center justify-center gap-2 rounded-md border px-5 py-3 font-display text-sm uppercase tracking-wider transition-all hover-scale ${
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

        {/* Results grid */}
        <section className="grid gap-4 sm:grid-cols-2">
          <ResultCard k="bin5" label="Binário · 5 dígitos" tag="A=00001 … Z=11010" value={results.bin5} onCopy={() => copy("bin5", results.bin5)} copied={copied === "bin5"} />
          <ResultCard k="bin8" label="Binário · 8 bits" tag="ASCII" value={results.bin8} onCopy={() => copy("bin8", results.bin8)} copied={copied === "bin8"} />
          <ResultCard k="ascii" label="ASCII" tag="decimal" value={results.ascii} onCopy={() => copy("ascii", results.ascii)} copied={copied === "ascii"} />
          <ResultCard k="hex" label="Hexadecimal" tag="0x" value={results.hex} onCopy={() => copy("hex", results.hex)} copied={copied === "hex"} />
        </section>

        {/* Controls */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          {/* Background */}
          <div className="rounded-lg border border-neon-magenta/40 bg-black/60 p-4 backdrop-blur-sm sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-sm uppercase tracking-wider text-neon-magenta">
              <ImageIcon className="h-4 w-4" /> Plano de fundo
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-md border border-neon-magenta/60 px-3 py-2 text-xs uppercase tracking-wider text-neon-magenta hover:bg-neon-magenta/10">
                <Upload className="h-4 w-4" />
                {bgUrl ? "Trocar" : "Enviar"}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onUploadBg(e.target.files[0])} />
              </label>
              {bgUrl && (
                <button onClick={() => setBgUrl(null)} className="text-xs uppercase tracking-wider text-neon-cyan/70 hover:text-neon-cyan">
                  remover
                </button>
              )}
            </div>
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-xs text-neon-cyan/80">
                <span>Transparência</span>
                <span className="font-bold text-neon-green">{opacity}%</span>
              </div>
              <input type="range" min={0} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-[var(--neon-green)]" />
            </div>
          </div>

          {/* Scanlines toggle */}
          <div className="rounded-lg border border-neon-cyan/40 bg-black/60 p-4 backdrop-blur-sm sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-sm uppercase tracking-wider text-neon-cyan">
              <Power className="h-4 w-4" /> Efeito Scanlines
            </h2>
            <p className="mb-3 text-xs text-neon-cyan/70">Linhas CRT retro sobre o fundo neon.</p>
            <button
              onClick={() => setScanlines((v) => !v)}
              className={`flex w-full items-center justify-between rounded-md border px-4 py-3 font-display text-sm uppercase tracking-wider transition-all hover-scale ${
                scanlines
                  ? "border-neon-green bg-neon-green/10 text-neon-green shadow-[0_0_15px_rgba(0,255,128,0.25)]"
                  : "border-neon-green/30 text-neon-green/50"
              }`}
            >
              <span>{scanlines ? "Ligado" : "Desligado"}</span>
              <span className={`flex h-6 w-12 items-center rounded-full border ${scanlines ? "border-neon-green bg-neon-green/20" : "border-neon-green/30"}`}>
                <span className={`h-4 w-4 rounded-full bg-neon-green transition-all ${scanlines ? "ml-7" : "ml-1 opacity-40"}`} />
              </span>
            </button>
          </div>
        </section>

        <footer className="mt-12 border-t border-neon-green/20 pt-6 text-center">
          <p className="text-xs text-neon-cyan/60">
            <span className="animate-pulse text-neon-green">█</span> sistema online
          </p>
          <p className="mt-2 font-display text-xs uppercase tracking-[0.3em] text-neon-green/80 text-glow sm:text-sm">
            Desenvolvido por Ian da Silva Almeida Santos
          </p>
        </footer>
      </main>
    </div>
  );
}

function ResultCard({
  k, label, tag, value, onCopy, copied,
}: {
  k: ResultKey; label: string; tag: string; value: string; onCopy: () => void; copied: boolean;
}) {
  const a = ACCENT[k];
  return (
    <div className={`group rounded-lg border bg-black/60 p-4 backdrop-blur-sm transition-all animate-fade-in ${a.ring}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`font-display text-xs uppercase tracking-widest ${a.color}`}>{label}</span>
          <span className={`rounded border px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${a.chip}`}>{tag}</span>
        </div>
        <button
          onClick={onCopy}
          className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] uppercase tracking-wider transition-all ${
            copied ? "border-neon-green bg-neon-green/20 text-neon-green shadow-[0_0_10px_var(--neon-green)]" : `${a.chip} hover:scale-105`
          }`}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "copiado!" : "copiar"}
        </button>
      </div>
      <p className={`break-all font-mono text-sm leading-relaxed text-glow ${a.color}`}>
        {value || <span className="opacity-30">// aguardando entrada...</span>}
      </p>
    </div>
  );
}
