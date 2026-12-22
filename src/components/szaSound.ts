let context: AudioContext | undefined;
let lastPlayed = -Infinity;

export function playChime() {
  if (!window.AudioContext || performance.now() - lastPlayed < 1800) return;
  try {
    context ??= new AudioContext();
    const audio = context;
    // A blocked hover must never play later, during an unrelated interaction.
    if (audio.state !== 'running') {
      if (!navigator.userActivation?.hasBeenActive) return;
      void audio
        .resume()
        .then(() => {
          if (audio.state === 'running') playChime();
        })
        .catch(() => {});
      return;
    }
    lastPlayed = performance.now();
    [659, 988].forEach((frequency, index) => {
      const start = audio.currentTime + index * 0.075;
      const note = audio.createOscillator();
      const gain = audio.createGain();
      note.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.035, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19);
      note.connect(gain).connect(audio.destination);
      note.start(start);
      note.stop(start + 0.2);
    });
  } catch {
    // Chat remains available when browser audio is disabled.
  }
}
