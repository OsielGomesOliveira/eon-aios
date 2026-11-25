// Som de 8 bits: bipes curtos de onda quadrada. Vem desligado; liga em Ajustes › Nesta máquina.
const SONS_DO_EON = {
  conclusao:[[659, .06], [880, .09]],
  diaLimpo:[[523, .08], [659, .08], [784, .08], [1047, .18]],
  captura:[[988, .05], [1319, .05]]
};
let audioDoEon = null;

function tocarSom(nome) {
  if (!preferenciaLocal('som')) return;
  try {
    audioDoEon ??= new AudioContext();
    if (audioDoEon.state === 'suspended') audioDoEon.resume();
    let inicio = audioDoEon.currentTime + .01;
    for (const [frequencia, duracao] of SONS_DO_EON[nome]) {
      const onda = audioDoEon.createOscillator(), volume = audioDoEon.createGain();
      onda.type = 'square';
      onda.frequency.value = frequencia;
      volume.gain.setValueAtTime(.0001, inicio);
      volume.gain.exponentialRampToValueAtTime(.045, inicio + .006);
      volume.gain.setValueAtTime(.045, inicio + duracao - .02);
      volume.gain.exponentialRampToValueAtTime(.0001, inicio + duracao);
      onda.connect(volume).connect(audioDoEon.destination);
      onda.start(inicio);
      onda.stop(inicio + duracao + .01);
      inicio += duracao;
    }
  } catch {}
}

document.addEventListener('eon:conclusao', evento => tocarSom(evento.detail?.diaLimpo ? 'diaLimpo' : 'conclusao'));
document.addEventListener('eon:captura', () => tocarSom('captura'));
document.addEventListener('eon:preferencia-local', evento => {
  if (evento.detail.id === 'som' && evento.detail.ligado) tocarSom('captura');
});
