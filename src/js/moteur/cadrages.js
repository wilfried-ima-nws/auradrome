/** Points de vue par produit : [position, cible] */
const VIEWS = {
  headphone: {
    global: [
      [2.7, 1.3, 7.8],
      [0, 0.42, 0],
    ],
    portrait: [
      [1.5, 0.6, 5.2],
      [0, 0.35, 0],
    ],
    profile: [
      [-6, 0.5, 1],
      [0, 0.4, 0],
    ],
    engrave: [
      [-5, 0.2, 1.7],
      [-1.2, -0.12, 0],
    ],
    worn: {
      global: [
        [2.6, 0.5, 8.6],
        [0, 0.16, 0],
      ],
      portrait: [
        [2.2, 0.35, 6.8],
        [0, 0.3, 0.1],
      ],
      profile: [
        [-6, 0.35, 1.6],
        [0, 0.2, 0],
      ],
    },
  },
  speaker: {
    global: [
      [2, 1.3, 7.2],
      [0, -0.05, 0],
    ],
    portrait: [
      [0.9, 0.7, 4.8],
      [0, -0.05, 0],
    ],
    profile: [
      [-5.6, 0.8, 2],
      [0, -0.05, 0],
    ],
    engrave: [
      [0.4, -0.3, 3.6],
      [0, -0.85, 0.5],
    ],
    worn: {
      global: [
        [1.2, 0.9, 8.2],
        [0, 0.1, 0],
      ],
      portrait: [
        [0.8, 0.4, 5.4],
        [0, -0.1, 0],
      ],
      profile: [
        [-4.6, 0.8, 5.6],
        [0, 0, 0],
      ],
    },
  },
  watch: {
    global: [
      [1.9, 0.9, 5.6],
      [0, -0.05, -0.5],
    ],
    portrait: [
      [0.7, 0.5, 3.9],
      [0, 0.08, -0.1],
    ],
    profile: [
      [4.6, 0.6, 2.4],
      [0, -0.05, -0.4],
    ],
    engrave: [
      [-3, 0.35, 1.5],
      [-0.6, 0.1, 0],
    ],
    worn: {
      global: [
        [0.9, 1.1, 7.2],
        [0, 0.05, -0.4],
      ],
      portrait: [
        [0.7, 0.6, 4.3],
        [0, 0.08, -0.1],
      ],
      profile: [
        [4, 1.2, 4.2],
        [0.2, 0, -0.4],
      ],
    },
  },
  vision: {
    global: [
      [2.2, 1.2, 5.9],
      [0, 0.1, -0.1],
    ],
    portrait: [
      [0.6, 0.4, 3.9],
      [0, 0.12, 0],
    ],
    profile: [
      [-4.6, 0.6, 1.4],
      [0, 0.1, -0.2],
    ],
    engrave: [
      [3, 0.5, 0.8],
      [0.95, 0.32, 0.05],
    ],
    worn: {
      global: [
        [2.2, 0.4, 7.9],
        [0, 0.02, -0.4],
      ],
      portrait: [
        [1.1, 0.2, 4.4],
        [0, 0.1, -0.1],
      ],
      profile: [
        [-5.2, 0.3, 1.9],
        [0, 0.05, -0.4],
      ],
    },
  },
};
const EXPL = { v: 0 };
function viewOf(id, name, worn, aspect) {
  const [p, t] = (worn && VIEWS[id].worn[name]) || VIEWS[id][name] || VIEWS[id].global,
    T = V(...t),
    D = V(...p).sub(T);
  if (id !== 'watch' && EXPL.v) D.multiplyScalar(1.3);
  // Zone étroite : on recule, sauf en portrait porté où les bords du buste apparaîtraient
  const ideal = worn && (id === 'headphone' || id === 'vision') ? 0.85 : 1.15;
  if (aspect < ideal) D.multiplyScalar(clamp(ideal / aspect, 1, 1.75));
  return { pos: T.clone().add(D), target: T };
}
