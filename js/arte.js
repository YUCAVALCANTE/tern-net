// Tern.net: arte vetorial do jogo, gerada como texto SVG (usada no mapa, nos retratos e no ícone).
// Direção de arte do GDD: minimalismo geométrico, facetas planas, paleta oceano / céu / sol / recife / espuma.
// As asas batem com SMIL (animateTransform); app.js pausa tudo quando a pessoa desliga o movimento.

const C = {
  oceano: '#234C66', oceano2: '#1B3D53', oceano3: '#132C3D', ceu: '#679CC4', ceuEsc: '#2F5E80',
  sol: '#E5BB57', solEsc: '#C9962F', recife: '#6CA8A7', recifeEsc: '#2D6766', espuma: '#F2F4EF', branco: '#FFFFFF',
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

export function retratoBeacon() {
  return `<defs><clipPath id="corte-beacon"><polygon points="${HEX}"/></clipPath></defs>
  <g clip-path="url(#corte-beacon)">
    <rect width="160" height="160" fill="${C.ceuEsc}"/>
    <g stroke="${C.ceu}" stroke-opacity=".35" stroke-width="1">
      <path d="M0 40 H160 M0 70 H160 M0 100 H160 M0 130 H160 M40 0 V160 M80 0 V160 M120 0 V160"/>
    </g>
    <g transform="translate(80 46)">
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-28;28;-28" dur="5s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/>
        ${poli('0,0 90,-22 90,22', C.sol, ' opacity=".28"')}
        ${poli('0,0 -90,-22 -90,22', C.sol, ' opacity=".16"')}
      </g>
    </g>
    ${poli('0,140 30,126 60,132 100,124 130,130 160,122 160,160 0,160', C.oceano3)}
    ${poli('56,134 66,124 94,124 104,134', '#4A6E86')}
    ${poli('66,124 70,62 90,62 94,124', C.branco)}
    ${poli('80,62 90,62 94,124 80,124', '#DCE5EA')}
    ${poli('68,98 92,98 93,110 67,110', '#C7493A')}
    ${poli('80,98 92,98 93,110 80,110', '#A63B2F')}
    ${poli('69,76 91,76 91.6,86 68.4,86', '#C7493A')}
    ${poli('80,76 91,76 91.6,86 80,86', '#A63B2F')}
    ${poli('64,62 96,62 96,58 64,58', C.oceano3)}
    ${poli('70,58 90,58 90,44 70,44', C.sol)}
    <rect x="73" y="47" width="14" height="8" fill="#FFF3CF"><animate attributeName="opacity" values="1;.55;1" dur="2.5s" repeatCount="indefinite"/></rect>
    ${poli('68,44 80,34 92,44', C.oceano3)}
    <circle cx="80" cy="33" r="2.2" fill="${C.sol}"/>
    <g transform="translate(122 112)">
      <circle r="13" fill="${C.oceano3}" stroke="${C.espuma}" stroke-opacity=".5"/>
      ${poli('0,-10 3,0 0,10 -3,0', C.espuma)}
      ${poli('0,-10 3,0 -3,0', C.sol)}
    </g>
  </g>
  <polygon points="${HEX}" fill="none" stroke="${C.espuma}" stroke-opacity=".25" stroke-width="2"/>`;
}

export function retratoGale() {
  const onda = (y, atraso, cor) => `<path d="M-30 ${y} q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="${cor}" stroke-width="3" stroke-linecap="round" opacity=".55">
      <animateTransform attributeName="transform" type="translate" values="0 0;-40 0" dur="${atraso}s" repeatCount="indefinite"/></path>`;
  return `<defs><clipPath id="corte-gale"><polygon points="${HEX}"/></clipPath></defs>
  <g clip-path="url(#corte-gale)">
    <rect width="160" height="160" fill="${C.recifeEsc}"/>
    ${onda(34, 2.2, C.recife)}${onda(52, 3.1, '#9FD6CF')}
    ${poli('0,132 50,124 110,130 160,122 160,160 0,160', C.oceano3)}
    <g fill="none" stroke="${C.sol}" stroke-width="3" stroke-linecap="round">
      <path d="M96 52 a22 22 0 0 1 0 30"><animate attributeName="opacity" values="0;1;0" dur="1.8s" begin="0s" repeatCount="indefinite"/></path>
      <path d="M104 44 a34 34 0 0 1 0 46"><animate attributeName="opacity" values="0;1;0" dur="1.8s" begin=".3s" repeatCount="indefinite"/></path>
      <path d="M64 52 a22 22 0 0 0 0 30"><animate attributeName="opacity" values="0;1;0" dur="1.8s" begin="0s" repeatCount="indefinite"/></path>
      <path d="M56 44 a34 34 0 0 0 0 46"><animate attributeName="opacity" values="0;1;0" dur="1.8s" begin=".3s" repeatCount="indefinite"/></path>
    </g>
    <g stroke="${C.espuma}" stroke-width="2.4" stroke-linejoin="round" fill="none">
      <path d="M80 60 L62 128 M80 60 L98 128 M71 94 H89 M66 112 H94 M71 94 L94 112 M89 94 L66 112 M75 78 H85 M75 78 L89 94 M85 78 L71 94"/>
    </g>
    ${poli('58,128 102,128 106,134 54,134', '#4A6E86')}
    <circle cx="80" cy="60" r="6" fill="${C.sol}"/>
    <circle cx="80" cy="60" r="6" fill="none" stroke="${C.sol}" stroke-width="2"><animate attributeName="r" values="6;16" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="1.8s" repeatCount="indefinite"/></circle>
    <g transform="translate(116 108)">
      ${poli('0,-12 12,0 0,12 -12,0', C.sol)}
      <path d="M0 -5 V2 M0 5.5 V6" stroke="${C.oceano3}" stroke-width="2.6" stroke-linecap="round"/>
    </g>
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
