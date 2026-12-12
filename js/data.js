// Datos narrativos, escuelas, señales, objetos y bestiario
// THE WITCHER: LEGACY OF THE SCHOOLS

const SCHOOLS = {
  lobo: {
    id: 'lobo',
    name: 'Escuela del Lobo',
    short: 'Lobo',
    fortress: 'Kaer Morhen',
    armorColor: '#4e555d',
    accentColor: '#c9a659',
    passive: 'Equilibrio del Lobo: +15% daño con espadas y regeneración constante de energía.',
    lore: 'Forjados en Kaer Morhen, los Lobos combinan esgrima precisa con uso táctico de Señales. Su fortaleza cae en el olvido, pero su disciplina persiste.',
    intro: 'Llevas el medallón del Lobo en tiempos en que Kaer Morhen apenas conserva sus muros. En Valdombra buscas respuestas sobre desapariciones cercanas.',
    stats: { fuerza: 7, agilidad: 7, resistencia: 6, inteligencia: 6, concentracion: 6, alquimia: 6 }
  },
  gato: {
    id: 'gato',
    name: 'Escuela del Gato',
    short: 'Gato',
    fortress: 'Caravana Errante',
    armorColor: '#2d3a3a',
    accentColor: '#7eb5a6',
    passive: 'Reflejos Felinos: Mayor velocidad al moverse y golpes críticos más frecuentes.',
    lore: 'Ágiles, desconfiados y letales. Rechazados incluso por otros brujos, sobreviven aceptando los contratos más sucios del Continente.',
    intro: 'Sin hogar fijo desde que la caravana se dispersó, aceptaste el contrato de Valdombra por oro... hasta notar rastros antinaturales en el bosque.',
    stats: { fuerza: 6, agilidad: 9, resistencia: 5, inteligencia: 6, concentracion: 7, alquimia: 5 }
  },
  oso: {
    id: 'oso',
    name: 'Escuela del Oso',
    short: 'Oso',
    fortress: 'Haern Caduch',
    armorColor: '#4f4034',
    accentColor: '#b58453',
    passive: 'Piel de Hierro: +30 PV máximos y menor daño recibido en combate cercano.',
    lore: 'Solitarios de las montañas de Amell. Prefieren armaduras pesadas y golpes demoledores antes que la acrobacia.',
    intro: 'Bajaste de los pasos nevados buscando provisiones. La guardia de Valdombra teme adentrarse en los pantanos al sur de la aldea.',
    stats: { fuerza: 9, agilidad: 4, resistencia: 9, inteligencia: 5, concentracion: 6, alquimia: 5 }
  },
  grifo: {
    id: 'grifo',
    name: 'Escuela del Grifo',
    short: 'Grifo',
    fortress: 'Kaer Seren',
    armorColor: '#364d3e',
    accentColor: '#e0c068',
    passive: 'Maestría Arcana: Señales un 25% más potentes y menor coste de energía.',
    lore: 'Eruditos y caballerescos. Estudian la magia de las Señales tanto como el acero, preservando antiguos tratados brujos.',
    intro: 'Las lecturas de Kaer Seren advertían sobre grietas residuales de la Conjunción. Valdombra presenta exactamente esa firma energética.',
    stats: { fuerza: 5, agilidad: 6, resistencia: 6, inteligencia: 9, concentracion: 8, alquimia: 6 }
  },
  vibora: {
    id: 'vibora',
    name: 'Escuela de la Víbora',
    short: 'Víbora',
    fortress: 'Gorthur Gvaed',
    armorColor: '#2d3c2b',
    accentColor: '#88b354',
    passive: 'Colmillo Letal: Ataques rápidos con probabilidad de envenenar a los enemigos.',
    lore: 'Especialistas en monstruos de la Cacería y venenos. Su fortaleza en Nilfgaard fue destruida, pero sus sobrevivientes operan en las sombras.',
    intro: 'Pocos confían en el medallón de la Víbora. Aun así, nadie más en Valdombra sabe distinguir un cadáver común de una mutación forzada.',
    stats: { fuerza: 6, agilidad: 8, resistencia: 5, inteligencia: 7, concentracion: 6, alquimia: 8 }
  },
  manticora: {
    id: 'manticora',
    name: 'Escuela de la Mantícora',
    short: 'Mantícora',
    fortress: 'Tierras de Zerrikania',
    armorColor: '#5c3c2c',
    accentColor: '#d97a41',
    passive: 'Tolerancia Alquímica: +30 de resistencia a toxicidad y pociones más duraderas.',
    lore: 'Maestros de la alquimia extrema procedentes del lejano este. Convierten venenos letales en ventajas tácticas.',
    intro: 'Llegaste a estas tierras fronterizas siguiendo rumores de experimentos prohibidos con sangre de mutantes. Tu camino cruza Valdombra.',
    stats: { fuerza: 6, agilidad: 6, resistencia: 7, inteligencia: 7, concentracion: 5, alquimia: 9 }
  }
};

const SIGNS = [
  { id: 'aard', name: 'AARD', rune: 'ᚦ', cost: 22, color: '#8ac6f2', desc: 'Onda telequinética que empuja y aturde enemigos.' },
  { id: 'igni', name: 'IGNI', rune: 'ᛇ', cost: 28, color: '#ff8c3a', desc: 'Estallido ígneo frontal que quema monstruos y necrófagos.' },
  { id: 'yrden', name: 'YRDEN', rune: 'ᛉ', cost: 26, color: '#b47cff', desc: 'Trampa mágica en el suelo que ralentiza y daña.' },
  { id: 'quen', name: 'QUEN', rune: 'ᛟ', cost: 30, color: '#ffd966', desc: 'Escudo protector que absorbe el próximo impacto.' },
  { id: 'axii', name: 'AXII', rune: 'ᛃ', cost: 24, color: '#6fe39c', desc: 'Aturde la mente de una criatura durante unos segundos.' }
];

const BESTIARY_DATA = {
  necrofago: {
    name: 'Necrófago (Ghoul)',
    category: 'Necrófago',
    weakness: 'Espada de Plata · Igni · Aceite contra necrófagos',
    desc: 'Carroñeros atraídos por el olor de la muerte reciente. En Valdombra parecen alterados por una energía antinatural.'
  },
  ahogado: {
    name: 'Ahogado (Drowner)',
    category: 'Necrófago acuático',
    weakness: 'Espada de Plata · Igni · Yrden',
    desc: 'Depredadores veloces que acechan pantanos y orillas fangosas. Atacan en emboscada cuando alguien se acerca al agua.'
  }
};

const ITEMS_CATALOG = {
  golondrina: {
    id: 'golondrina',
    name: 'Poción Golondrina',
    type: 'Poción',
    desc: 'Restaura 45 PV. Añade +22 de toxicidad.',
    heal: 45,
    tox: 22
  },
  aceite_necrofagos: {
    id: 'aceite_necrofagos',
    name: 'Aceite contra Necrófagos',
    type: 'Aceite',
    desc: 'Aumenta +35% el daño contra necrófagos y ahogados durante 40s.',
    buffDuration: 40
  },
  hierba_valdombra: {
    id: 'hierba_valdombra',
    name: 'Celidonia Salvaje',
    type: 'Ingrediente',
    desc: 'Hierba común usada para destilar Golondrina (2 hierbas = 1 poción).'
  }
};
