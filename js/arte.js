// Tern.net: arte vetorial do jogo, gerada como texto SVG (usada no mapa, nos retratos e no ícone).
// Direção de arte do GDD: minimalismo geométrico, facetas planas, paleta oceano / céu / sol / recife / espuma.
// As asas batem com SMIL (animateTransform); app.js pausa tudo quando a pessoa desliga o movimento.

const C = {
  oceano: '#234C66', oceano2: '#1B3D53', oceano3: '#132C3D', ceu: '#679CC4', ceuEsc: '#2F5E80',
  sol: '#E5BB57', solEsc: '#C9962F', recife: '#6CA8A7', recifeEsc: '#2D6766', espuma: '#F2F4EF', coral: '#D9694F', branco: '#FFFFFF',
};

const poli = (pts, fill, extra = '') => `<polygon points="${pts}" fill="${fill}"${extra}/>`;

// Uma asa desenhada com o ombro em (0,0), aberta para cima. "tons" muda a luz da asa de trás.
function asa(tons, bater) {
  const [t1, t2, t3, t4, t5, borda] = tons;
  const anim = bater
    ? `<animateTransform attributeName="transform" type="scale" values="1 1;1 -0.62;1 1" keyTimes="0;0.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" dur="${bater}s" repeatCount="indefinite"/>`
    : '';
  return `<g>${anim}
    ${poli('0,0 15,-35 -6,-31 -15,-5', t1)}
    ${poli('15,-35 -27,-49 -6,-31', t2)}
    ${poli('15,-35 -56,-57 -27,-49', t3)}
    ${poli('-6,-31 -27,-49 -23,-29', t4)}
    ${poli('-6,-31 -23,-29 -15,-5', t5)}
    <polyline points="15,-35 -50,-55.2" fill="none" stroke="${borda}" stroke-width="1.6" stroke-linecap="round"/>
  </g>`;
}

// A andorinha-do-mar em voo, virada para a direita, centrada em (0,0), cerca de 200 de envergadura de bico a cauda.
export function tern({ bater = 0 } = {}) {
  const frente = [C.branco, '#EEF2F0', '#D3DDE4', '#DCE5EA', '#E7EDF0', '#8EA3B2'];
  const tras = ['#C9D5DD', '#BAC8D2', '#A9B9C5', '#B3C2CD', '#C1CED7', '#8EA3B2'];
  return `<g class="tern-arte">
    <g transform="translate(18 -7) scale(1)">${asa(tras, bater)}</g>
    <g transform="translate(4 0) scale(.8 1.1)">
    ${poli('-38,-3 -98,-21 -62,-1', '#E4EAEE')}
    ${poli('-38,3 -94,19 -62,1', '#D3DDE3')}
    ${poli('-38,-3 -62,-1 -62,1 -38,3', C.branco)}
    ${poli('-40,0 10,-8 50,-7 60,2 10,4', C.branco)}
    ${poli('-40,0 10,4 60,2 48,10 8,12', '#E7EDF0')}
    ${poli('-40,0 8,12 -20,8', '#CCD7DE')}
    ${poli('50,-8 58,-14 70,-14 78,-6 76,4 62,8 50,4', C.branco)}
    ${poli('50,4 62,8 76,4 66,2', '#E3E9ED')}
    ${poli('49,-6 57,-14 70,-15 79,-6 72,-2 58,-3 49,-1', C.oceano3)}
    <circle cx="71" cy="-8" r="1.5" fill="${C.espuma}"/>
    ${poli('77,-6 110,0 78,-1', C.sol)}
    ${poli('78,-1 110,0 76,3', C.solEsc)}
    </g>
    <g transform="translate(6 -5) scale(1.22)">${asa(frente, bater)}</g>
  </g>`;
}

// Retratos dos personagens (viewBox 0 0 160 160), recortados num hexágono.
const HEX = '80,6 144,43 144,117 80,154 16,117 16,43';

export function retratoTern() {
  return `<defs><clipPath id="corte-tern"><polygon points="${HEX}"/></clipPath>
    <linearGradient id="ceu-tern" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B6E91"/><stop offset="1" stop-color="${C.oceano}"/></linearGradient></defs>
  <g clip-path="url(#corte-tern)">
    <rect width="160" height="160" fill="url(#ceu-tern)"/>
    <circle cx="118" cy="44" r="16" fill="${C.sol}" opacity=".9"/>
    ${poli('0,122 40,114 80,122 120,112 160,120 160,160 0,160', C.oceano2)}
    ${poli('0,136 50,128 100,138 160,128 160,160 0,160', C.oceano3)}
    <path d="M10 128 l12 -4 l12 4 M96 134 l12 -4 l12 4" stroke="${C.ceu}" stroke-width="2" fill="none" opacity=".7"/>
    <g transform="translate(74 84) rotate(-8) scale(.68)">${tern({ bater: 1.1 })}</g>
  </g>
  <polygon points="${HEX}" fill="none" stroke="${C.espuma}" stroke-opacity=".25" stroke-width="2"/>`;
}

// Beacon, o cartógrafo: papagaio-do-mar (Fratercula arctica), com o bico aceso como um farol e a rosa dos ventos no peito.
export function retratoBeacon() {
  return `<defs><clipPath id="corte-beacon"><polygon points="${HEX}"/></clipPath></defs>
  <g clip-path="url(#corte-beacon)">
    <rect width="160" height="160" fill="#7FB0CF"/>
    <g fill="none" stroke="${C.espuma}" stroke-opacity=".4" stroke-width="1.2"><path d="M0 34H160M0 70H160M0 106H160M36 0V160M72 0V160M108 0V160M144 0V160"/></g>
    <path d="M10 118L46 96L76 112" fill="none" stroke="${C.oceano}" stroke-width="2.4" stroke-dasharray="2 7" stroke-linecap="round"/>
    ${poli('18,160 24,118 44,92 70,86 96,96 108,122 110,160', C.oceano3)}
    ${poli('62,160 66,116 84,98 98,100 108,122 110,160', C.branco)}
    ${poli('62,160 66,116 84,98 82,160', '#D9E3E8')}
    ${poli('24,118 44,92 58,104 50,160 18,160', '#1F4358')}
    ${poli('40,96 38,62 50,38 74,28 94,34 102,48 98,96 70,104', C.oceano3)}
    ${poli('58,62 70,46 90,44 102,56 100,80 84,92 64,86', C.branco)}
    ${poli('58,62 64,86 84,92 78,70', '#D3DDE4')}
    ${poli('94,46 116,46 134,62 126,70 100,72', C.coral)}
    ${poli('100,72 126,70 134,62 126,82 110,90 98,84', '#B8503A')}
    ${poli('94,46 104,45.600 107,71.600 98,84 95,70', '#5E7E93')}
    ${poli('104,45.600 109,45.800 111,71.300 107,71.600', C.sol)}
    ${poli('107,71.600 111,71.300 109,89 104,87', C.solEsc)}
    <path d="M120 49L123 70L118 86" fill="none" stroke="#8E3B2B" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M100 72L126 70" stroke="#7E3426" stroke-width="1.800"/>
    ${poli('92,73 98,70 101,78 95,81', C.sol)}
    ${poli('72,62 80,52 89,61 81,66', C.oceano3)}
    <path d="M71 63L60 74" stroke="${C.oceano3}" stroke-width="2.400" stroke-linecap="round"/>
    <circle cx="80.500" cy="59.500" r="4.400" fill="${C.coral}"/><circle cx="80.500" cy="59.500" r="2.700" fill="${C.oceano3}"/><circle cx="81.500" cy="58.500" r="1" fill="#fff"/>
    <g transform="translate(88 132)"><circle r="13" fill="${C.oceano}" stroke="${C.sol}" stroke-width="2.4"/>${poli('0,-10 3,0 0,10 -3,0', C.espuma)}${poli('0,-10 3,0 -3,0', C.coral)}</g>
    <path d="M70 100L82 121M104 104L95 121" stroke="${C.sol}" stroke-width="2"/>
  </g>
  <polygon points="${HEX}" fill="none" stroke="${C.espuma}" stroke-opacity=".25" stroke-width="2"/>`;
}

// Gale, operadora de enlaces: fragata (Fregata magnificens), a ave que plana nos ventos fortes. A fêmea tem o peito branco.
export function retratoGale() {
  const vento = (y, atraso, cor) => `<path d="M-40 ${y}h60l10 -7h34l10 7h60l10 -7h34l10 7h60" fill="none" stroke="${cor}" stroke-width="2.6" stroke-linejoin="round" opacity=".6">
      <animateTransform attributeName="transform" type="translate" values="0 0;-114 0" dur="${atraso}s" repeatCount="indefinite"/></path>`;
  return `<defs><clipPath id="corte-gale"><polygon points="${HEX}"/></clipPath></defs>
  <g clip-path="url(#corte-gale)">
    <rect width="160" height="160" fill="#E8C87A"/>
    <circle cx="52" cy="46" r="20" fill="#F7E6B4"/>
    ${vento(40, 6, C.branco)}${vento(66, 9, C.branco)}
    ${poli('0,130 26,121 54,130 82,121 110,130 138,121 160,130 160,160 0,160', C.recifeEsc)}
    ${poli('10,160 14,128 6,96 30,112 52,98 80,100 98,120 100,160', '#1B2B38')}
    ${poli('6,96 30,112 40,160 10,160 14,128', '#2B4456')}
    ${poli('60,160 62,122 76,102 94,112 100,134 100,160', C.branco)}
    ${poli('60,160 62,122 76,102 78,160', '#D3DDE4')}
    ${poli('48,108 50,70 60,46 78,38 94,46 98,60 92,80 90,112 70,118', '#1B2B38')}
    ${poli('48,108 50,70 60,46 66,72 62,112', '#2B4456')}
    ${poli('92,52 114,56 128,57 136,62 137,72 132,81 129,71 116,68 95,67', '#8FA9B8')}
    ${poli('95,67 116,68 129,71 127,75 114,75 94,74', '#5E7E93')}
    <path d="M97 60L118 62" stroke="#33505F" stroke-width="1.600" stroke-linecap="round"/>
    <circle cx="82" cy="57" r="6.200" fill="#7FB6D6"/><circle cx="82" cy="57" r="3.600" fill="#0D1820"/><circle cx="83.400" cy="55.600" r="1.200" fill="#fff"/>
    <path d="M54 44Q74 20 96 42" fill="none" stroke="${C.oceano}" stroke-width="4" stroke-linecap="round"/>
    ${poli('54,50 66,46 72,58 68,70 56,70 50,60', C.oceano)}
    ${poli('57,54 65,51 68,59 65,66 58,66 54,60', C.sol)}
    <path d="M60 70Q68 86 90 80" fill="none" stroke="${C.oceano}" stroke-width="2.600" stroke-linecap="round"/><circle cx="91" cy="80" r="3" fill="${C.sol}"/>
  </g>
  <polygon points="${HEX}" fill="none" stroke="${C.espuma}" stroke-opacity=".25" stroke-width="2"/>`;
}

// Ícone do jogo (viewBox 0 0 100 100).
export function icone() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><title>Tern.net</title>
<polygon points="50,2 92,26 92,74 50,98 8,74 8,26" fill="${C.oceano}"/>
<polygon points="50,12 83,31 83,69 50,88 17,69 17,31" fill="none" stroke="${C.recife}" stroke-width="1.6" stroke-dasharray="3 4"/>
<g transform="translate(50 60) rotate(-10) scale(.44)">${tern().replace(/\s+/g, ' ')}</g>
<rect x="66.5" y="70.5" width="7" height="7" fill="${C.sol}" transform="rotate(45 70 74)"/>
</svg>
`;
}
