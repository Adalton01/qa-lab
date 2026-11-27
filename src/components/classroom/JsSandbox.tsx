"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

export type RunResult = { logs: string[]; error?: string; durationMs: number; timedOut?: boolean };

const MAX_LOG_CHARS = 12000;
const MAX_LOG_LINES = 200;
const MAX_CODE_CHARS = 50_000;

function capLogs(logs: string[]): string[] {
  const out: string[] = [];
  let total = 0;
  for (const line of logs) {
    if (out.length >= MAX_LOG_LINES) {
      out.push("[Saída truncada: limite de linhas atingido.]");
      break;
    }
    const remaining = MAX_LOG_CHARS - total;
    if (remaining <= 0) {
      out.push("[Saída truncada: limite de caracteres atingido.]");
      break;
    }
    const clipped = line.length > remaining ? `${line.slice(0, remaining)}... [truncado]` : line;
    out.push(clipped);
    total += clipped.length;
  }
  return out;
}

export function runInWorker(code: string, timeoutMs = 4000): { promise: Promise<RunResult>; cancel: () => void } {
  const workerCode = `
    const logs = [];
    const MAX_LOG_CHARS = ${MAX_LOG_CHARS};
    const MAX_LOG_LINES = ${MAX_LOG_LINES};
    let totalChars = 0;
    const fmt = (v) => {
      try {
        if (typeof v === 'string') return v;
        if (typeof v === 'undefined') return 'undefined';
        if (v === null) return 'null';
        if (typeof v === 'function') return '[Function]';
        if (typeof v === 'bigint') return v.toString() + 'n';
        const json = JSON.stringify(v, (_, val) => typeof val === 'bigint' ? val.toString() + 'n' : val);
        return typeof json === 'string' ? json : String(v);
      } catch { return String(v); }
    };
    const pushLog = (line) => {
      if (logs.length >= MAX_LOG_LINES) return;
      const remaining = MAX_LOG_CHARS - totalChars;
      if (remaining <= 0) return;
      const clipped = line.length > remaining ? line.slice(0, remaining) + '... [truncado]' : line;
      logs.push(clipped);
      totalChars += clipped.length;
    };
    ['log','info','warn','error'].forEach((k) => {
      console[k] = (...args) => pushLog((k === 'log' ? '' : k.toUpperCase() + ': ') + args.map(fmt).join(' '));
    });
    const blocked = (name) => () => { throw new Error('API bloqueada no sandbox de estudo: ' + name); };
    self.fetch = blocked('fetch');
    self.XMLHttpRequest = function(){ throw new Error('API bloqueada no sandbox de estudo: XMLHttpRequest'); };
    self.WebSocket = function(){ throw new Error('API bloqueada no sandbox de estudo: WebSocket'); };
    self.importScripts = blocked('importScripts');
    try { Object.defineProperty(self, 'indexedDB', { get() { throw new Error('API bloqueada no sandbox de estudo: indexedDB'); } }); } catch {}
    try { Object.defineProperty(self, 'caches', { get() { throw new Error('API bloqueada no sandbox de estudo: caches'); } }); } catch {}
    self.addEventListener('message', async (e) => {
      const started = Date.now();
      try {
        const code = String(e.data?.code ?? '');
        if (!code.trim()) {
          self.postMessage({ logs: [], durationMs: Date.now() - started });
          return;
        }
        const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
        const fn = new AsyncFunction(code);
        const result = await fn();
        if (result !== undefined) pushLog('=> ' + fmt(result));
        self.postMessage({ logs, durationMs: Date.now() - started });
      } catch (err) {
        const msg = err && err.stack ? String(err.stack) : String(err);
        self.postMessage({ logs, error: msg, durationMs: Date.now() - started });
      }
    });
  `;
  const blob = new Blob([workerCode], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);
  const worker = new Worker(url);
  let settled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let resolvePromise!: (value: RunResult) => void;

  const cleanup = () => {
    if (timer) clearTimeout(timer);
    worker.terminate();
    URL.revokeObjectURL(url);
  };

  const promise = new Promise<RunResult>((resolve) => {
    resolvePromise = resolve;
    const finish = (value: RunResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({ ...value, logs: capLogs(value.logs || []) });
    };
    timer = setTimeout(() => {
      finish({ logs: [], error: `Execução interrompida: limite de ${timeoutMs}ms excedido.`, durationMs: timeoutMs, timedOut: true });
    }, timeoutMs);
    worker.onmessage = (e) => finish(e.data as RunResult);
    worker.onerror = (e) => finish({ logs: [], error: e.message || "Erro no sandbox.", durationMs: 0 });
    worker.postMessage({ code: code.slice(0, MAX_CODE_CHARS) });
  });

  const cancel = () => {
    if (settled) return;
    settled = true;
    cleanup();
    resolvePromise({ logs: [], error: "Execução interrompida.", durationMs: 0 });
  };

  return { promise, cancel };
}

export function JsSandbox({ initialCode, title }: { initialCode: string; title?: string }) {
  const [code, setCode] = useState(initialCode);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const cancelRef = useRef<(() => void) | null>(null);
  const runIdRef = useRef(0);

  const run = async () => {
    if (cancelRef.current) cancelRef.current();
    const runId = ++runIdRef.current;
    setRunning(true);
    setResult(null);
    const { promise, cancel } = runInWorker(code);
    cancelRef.current = cancel;
    const next = await promise;
    if (runIdRef.current !== runId) return;
    cancelRef.current = null;
    setResult(next);
    setRunning(false);
  };

  const stop = () => {
    runIdRef.current += 1;
    if (cancelRef.current) {
      cancelRef.current();
      cancelRef.current = null;
    }
    setRunning(false);
    setResult({ logs: [], error: "Execução interrompida pelo usuário.", durationMs: 0 });
  };

  return (
    <div className="mt-3 rounded-xl border border-border-subtle bg-bg-secondary p-4" data-testid="js-sandbox">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-text-muted">{title ?? "Sandbox JS (controlado)"}</p>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => { runIdRef.current += 1; if (cancelRef.current) { cancelRef.current(); cancelRef.current = null; } setCode(initialCode); setResult(null); setRunning(false); }}>Restaurar</Button>
          {running ? (
            <Button variant="secondary" onClick={stop} data-testid="js-sandbox-stop">Interromper</Button>
          ) : (
            <Button variant="secondary" onClick={run} data-testid="js-sandbox-run">Executar JS</Button>
          )}
        </div>
      </div>
      <p className="mb-2 text-xs text-text-muted">
        Executa JavaScript básico em Web Worker isolado, sem DOM, sem rede e com timeout. Não executa Node.js, Playwright, Mocha/Chai/Supertest ou k6. Limites: ambiente de estudo, não é isolamento de segurança total do navegador. Código muito longo (acima de 50 mil caracteres) é truncado; loops ou alocações extremas são interrompidos por tempo, não por memória.
      </p>
      <textarea
        aria-label="Editor de código JavaScript"
        data-testid="js-sandbox-editor"
        className="min-h-40 w-full rounded-md border border-border-subtle bg-bg-primary p-3 font-mono text-base text-text-primary"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
      />
      {running && <p className="mt-2 text-xs text-text-muted" data-testid="js-sandbox-running">Executando...</p>}
      {result && (
        <div className="mt-3 rounded-md border border-border-subtle bg-bg-primary p-3" data-testid="js-sandbox-result">
          <p className="text-xs text-text-muted">Resultado ({result.durationMs}ms)</p>
          {result.logs.length > 0 && <pre className="mt-2 whitespace-pre-wrap text-sm text-text-primary" data-testid="js-sandbox-logs">{result.logs.join("\n")}</pre>}
          {result.error && <pre className="mt-2 whitespace-pre-wrap text-sm text-status-danger" data-testid="js-sandbox-error">{result.error}</pre>}
          {!result.error && result.logs.length === 0 && <p className="mt-2 text-sm text-text-muted" data-testid="js-sandbox-empty">Código executado sem saída no console e sem valor retornado.</p>}
        </div>
      )}
    </div>
  );
}
