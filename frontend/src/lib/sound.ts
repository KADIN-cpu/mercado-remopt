// Sons do painel gerados no próprio navegador (Web Audio API), sem arquivos de áudio.
// Navegadores só tocam som depois de um clique na página, por isso existe o botão "Ativar som".

let context: AudioContext | null = null;

/** Libera o áudio. Precisa ser chamada dentro de um clique. */
export async function enableSound(): Promise<boolean> {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') await context.resume();
    return context.state === 'running';
  } catch {
    return false;
  }
}

export function soundEnabled(): boolean {
  return context?.state === 'running';
}

function tone(frequency: number, start: number, duration: number, volume = 0.25) {
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;
  // Ataque rápido e queda suave, para soar como um sino e não como um bip.
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

/** "Ding-dong" de pedido novo. */
export function playNewOrder() {
  if (!soundEnabled()) return;
  const now = context!.currentTime;
  tone(1046.5, now, 0.6); // dó
  tone(784, now + 0.22, 0.8); // sol
}

/** Três toques curtos e mais agudos: pedido esperando há mais de 5 minutos. */
export function playAttention() {
  if (!soundEnabled()) return;
  const now = context!.currentTime;
  for (let i = 0; i < 3; i++) tone(1318.5, now + i * 0.18, 0.15, 0.3);
}
