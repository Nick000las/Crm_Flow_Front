/**
 * @file Som curto de aviso gerado com Web Audio (sem arquivo). Pode falhar em silêncio: o
 * navegador só libera áudio depois de uma ação do usuário na página.
 */
let contexto = null;

/** @returns {AudioContext | null} */
function contextoDeAudio() {
  const Construtor = globalThis.AudioContext ?? globalThis.webkitAudioContext;

  if (!Construtor) {
    return null;
  }

  contexto ??= new Construtor();

  return contexto;
}

/** Dois toques breves e baixos (cerca de 0,3 s). */
export function tocarSomDeAviso() {
  try {
    const audio = contextoDeAudio();

    if (!audio) {
      return;
    }

    void audio.resume?.();

    const inicio = audio.currentTime;

    [880, 1175].forEach((frequencia, i) => {
      const oscilador = audio.createOscillator();
      const ganho = audio.createGain();
      const comeco = inicio + i * 0.15;

      oscilador.type = 'sine';
      oscilador.frequency.value = frequencia;
      ganho.gain.setValueAtTime(0.0001, comeco);
      ganho.gain.exponentialRampToValueAtTime(0.12, comeco + 0.02);
      ganho.gain.exponentialRampToValueAtTime(0.0001, comeco + 0.14);
      oscilador.connect(ganho).connect(audio.destination);
      oscilador.start(comeco);
      oscilador.stop(comeco + 0.15);
    });
  } catch {
    // Sem áudio liberado: o aviso visual basta.
  }
}
