/** Produits, prix, repères et parcours */
const CATALOG = {
  headphone: {
    name: 'AURA X-1',
    kind: 'Casque',
    category: 'Casque studio sans fil',
    subtitle: 'Réduction de bruit adaptative, arceau titane et transducteurs en béryllium de 45 mm.',
    price: 349,
    addon: { name: 'Station de charge magnétique', desc: 'Socle aluminium et câble tressé', price: 49 },
    specs: [
      ['Autonomie', '60 h'],
      ['Audio', '24 bits'],
      ['Poids', '245 g'],
    ],
    hotspots: [
      [
        'Transducteurs béryllium 45 mm',
        'Membrane ultra-rigide, réponse étendue de 4 Hz à 48 kHz.',
        [1.42, -0.18, 0.1],
        [1, 0, 0.3],
      ],
      [
        'Arceau titane et mousse mémoire',
        'La pression se répartit sur toute la largeur du coussin en cuir perforé.',
        [0, 1.72, 0.1],
        [0, 1, 0.5],
      ],
      ['Plaque de gravure laser', 'Disque métallique usiné qui reçoit votre texte.', [-1.42, -0.18, 0.1], [-1, 0, 0.3]],
    ],
  },
  speaker: {
    name: 'AURA ORB',
    kind: 'Enceinte',
    category: 'Enceinte à diffusion 360°',
    subtitle: 'Sphère en lévitation magnétique, 84 ailettes usinées et noyau lumineux.',
    price: 499,
    addon: { name: 'Module Multi-Room Link', desc: 'Synchronisation stéréo sans latence', price: 69 },
    specs: [
      ['Puissance', '120 W'],
      ['Diffusion', '360°'],
      ['Poids', '1,4 kg'],
    ],
    hotspots: [
      [
        'Noyau acoustique',
        'La sustentation magnétique isole la sphère des vibrations du support.',
        [0, 0.25, 0.74],
        [0, 0, 1],
      ],
      ['Anneau orbital', 'Guide d’onde inclinable qui réagit aux basses fréquences.', [1.1, 0.46, 0], [1, 0.2, 0.4]],
      [
        'Socle à induction gravé',
        'Base haute densité avec plaque frontale personnalisable.',
        [0, -0.96, 0.92],
        [0, 0, 1],
      ],
    ],
  },
  watch: {
    name: 'AURA CHRONO',
    kind: 'Montre',
    category: 'Horlogerie connectée',
    subtitle: 'Boîtier octogonal en titane grade 5, cadran guilloché, verre saphir et couronne haptique.',
    price: 599,
    addon: { name: 'Bracelet maillons titane', desc: 'Remplace le caoutchouc, fermoir magnétique', price: 89 },
    specs: [
      ['Autonomie', '14 jours'],
      ['Étanchéité', '10 ATM'],
      ['Poids', '52 g'],
    ],
    hotspots: [
      [
        'Aiguilles à l’heure réelle',
        'Mouvement hybride synchronisé à la seconde sous verre saphir.',
        [0, 0.35, 0.15],
        [0, 0, 1],
      ],
      ['Couronne haptique', 'Moletage usiné, retour tactile et capteur ECG.', [1.02, 0.1, -0.02], [1, 0, 0.2]],
      [
        'Lunette octogonale brossée',
        'Huit vis fonctionnelles et biseau poli à la main.',
        [-0.6, 0.65, 0.1],
        [-0.3, 0.3, 1],
      ],
    ],
  },
  vision: {
    name: 'AURA VISION',
    kind: 'Lunettes',
    category: 'Réalité augmentée',
    subtitle: 'Lunettes ultralégères à guides d’ondes, monture galbée et audio directionnel.',
    price: 799,
    addon: { name: 'Étui chargeur nomade', desc: 'Batterie intégrée et nettoyage UV', price: 99 },
    specs: [
      ['Autonomie', '8 h'],
      ['Audio', 'Open-ear'],
      ['Poids', '68 g'],
    ],
    hotspots: [
      [
        'Guides d’ondes',
        'Les verres teintés affichent une interface lumineuse dans le champ de vision.',
        [0.48, 0.13, 0.62],
        [0.1, 0, 1],
      ],
      ['Caméras spatiales', 'Suivi des mains et cartographie de la pièce.', [0, 0.42, 0.7], [0, 0.1, 1]],
      ['Branches tactiles', 'Haut-parleurs directionnels et zone de gravure latérale.', [0.98, 0.33, 0.1], [1, 0, 0.1]],
    ],
  },
};
const JOURNEYS = [
  ['showroom', 'Showroom'],
  ['atelier', 'Atelier'],
  ['compare', 'Comparateur'],
  ['audiolab', 'Banc audio'],
  ['lookbook', 'Lookbook'],
  ['story', 'Expérience'],
  ['checkout', 'Commande'],
];
const LEDS = [
  ['breathe', 'Respiration'],
  ['pulse', 'Impulsion'],
  ['static', 'Continu'],
  ['off', 'Éteint'],
];
