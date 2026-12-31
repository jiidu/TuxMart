// The painted walls of the departments. Every painter works in metres from the top left corner of a
// picture that repeats along the wall, so nothing may cross its left or right edge.
export const MURAL = { width: 10, height: 5.2 };

const { width: WIDTH, height: HEIGHT } = MURAL;

function area(pen, color, x, y, width, height) {
  pen.fillStyle = color;
  pen.fillRect(x, y, width, height);
}

function sky(pen, ...colors) {
  const gradient = pen.createLinearGradient(0, 0, 0, HEIGHT);
  colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
  area(pen, gradient, 0, 0, WIDTH, HEIGHT);
}

function oval(pen, color, x, y, radiusX, radiusY = radiusX, turn = 0) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.ellipse(x, y, radiusX, radiusY, turn, 0, Math.PI * 2);
  pen.fill();
}

function shape(pen, color, ...points) {
  pen.fillStyle = color;
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.fill();
}

function line(pen, color, width, ...points) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.stroke();
}

/** Rolling ground that meets itself where the picture repeats. */
function hills(pen, color, top, swell, waves = 1) {
  const steps = 60;
  const ridge = Array.from({ length: steps + 1 }, (_, index) => {
    const share = index / steps;
    return [share * WIDTH, top + Math.sin(share * Math.PI * 2 * waves) * swell];
  });
  shape(pen, color, [0, HEIGHT], ...ridge, [WIDTH, HEIGHT]);
}

/** The same spots every time, spread without a visible pattern. */
function scatter(count, draw) {
  for (let index = 0; index < count; index += 1) {
    const across = (index * 0.618) % 1;
    const down = (index * 0.755) % 1;
    draw(0.3 + across * (WIDTH - 0.6), down, index);
  }
}

function jungle(pen) {
  sky(pen, '#bfe58a', '#5fae4e', '#1f6b3a');
  hills(pen, '#3d9150', 2.6, 0.3, 2);
  for (const [x, width] of [
    [1.2, 0.5],
    [4.6, 0.36],
    [8.3, 0.6],
  ]) {
    area(pen, '#6b4a2b', x, 0, width, HEIGHT);
    area(pen, '#8a6238', x, 0, width * 0.35, HEIGHT);
    for (const turn of [-1, -0.4, 0.4, 1]) {
      oval(
        pen,
        '#2f8a3f',
        x + width / 2 + turn * 0.7,
        0.35 + Math.abs(turn) * 0.3,
        0.75,
        0.2,
        turn,
      );
    }
  }
  for (const [x, length] of [
    [2.6, 2.2],
    [3.3, 1.5],
    [6.4, 2.5],
    [7.2, 1.7],
  ]) {
    line(pen, '#2c7a35', 0.06, [x, 0], [x + 0.15, length / 2], [x, length]);
    for (let y = 0.3; y < length; y += 0.35) oval(pen, '#4fb04a', x + 0.14, y, 0.15, 0.07, 0.5);
  }
  drawParrot(pen, 5.6, 1.7, '#e8392f');
  drawParrot(pen, 2.2, 2.7, '#2f7fd6');
  scatter(26, (x, down, index) => {
    const color = ['#1d5c30', '#2f8a3f', '#174a28', '#46a04a'][index % 4];
    oval(pen, color, x, 4 + down * 1.1, 0.3, 0.85, ((index % 5) - 2) * 0.35);
  });
  scatter(7, (x, down) => oval(pen, '#ff6fa3', x, 4 + down * 0.7, 0.13));
}

function drawParrot(pen, x, y, color) {
  shape(pen, '#ffd23a', [x - 0.12, y + 0.3], [x + 0.12, y + 0.3], [x + 0.05, y + 1.1]);
  oval(pen, color, x, y, 0.24, 0.45);
  oval(pen, '#2fae5a', x + 0.14, y + 0.12, 0.13, 0.34, -0.2);
  oval(pen, color, x - 0.04, y - 0.45, 0.2);
  oval(pen, '#ffffff', x - 0.1, y - 0.48, 0.07);
  oval(pen, '#111111', x - 0.11, y - 0.48, 0.03);
  shape(pen, '#f2b01e', [x - 0.2, y - 0.55], [x - 0.42, y - 0.36], [x - 0.18, y - 0.34]);
}

function space(pen) {
  sky(pen, '#0b0f33', '#241a5c', '#3d2378');
  for (const [x, y, color] of [
    [2.5, 3.4, '#ff5fb030'],
    [3.4, 3, '#7a5cff38'],
    [7.4, 1.4, '#2fd0e030'],
  ]) {
    oval(pen, color, x, y, 1.9, 0.9, -0.3);
  }
  scatter(120, (x, down, index) =>
    oval(
      pen,
      index % 7 === 0 ? '#ffe9a0' : '#ffffff',
      x,
      down * HEIGHT,
      0.015 + (index % 4) * 0.01,
    ),
  );
  oval(pen, '#e8a24a', 2.3, 1.7, 0.85);
  area(pen, '#c97f34', 1.5, 1.6, 1.6, 0.16);
  pen.strokeStyle = '#ffe2a8';
  pen.lineWidth = 0.13;
  pen.beginPath();
  pen.ellipse(2.3, 1.7, 1.5, 0.36, -0.25, 0, Math.PI * 2);
  pen.stroke();
  oval(pen, '#3f9be0', 8.4, 3.5, 0.75);
  oval(pen, '#59c46a', 8.2, 3.3, 0.35, 0.22, 0.5);
  oval(pen, '#59c46a', 8.7, 3.8, 0.25, 0.16);
  oval(pen, '#d9d9e6', 5, 0.9, 0.35);
  oval(pen, '#b4b4c8', 4.9, 0.85, 0.09);
  // A rocket on its way up, and a visitor passing by.
  shape(pen, '#ffb02e', [5.45, 3.7], [5.95, 3.7], [5.7, 4.6]);
  shape(pen, '#e8392f', [5.2, 3.8], [5.45, 2.9], [5.95, 2.9], [6.2, 3.8]);
  oval(pen, '#f4f4fa', 5.7, 2.9, 0.33, 0.95);
  oval(pen, '#3f9be0', 5.7, 2.6, 0.15);
  oval(pen, '#8ff0c0', 7.2, 1, 0.3);
  oval(pen, '#a9adc4', 7.2, 1.15, 0.8, 0.2);
}

function paris(pen) {
  sky(pen, '#7fa6dc', '#f7c3c9', '#ffe2b8');
  oval(pen, '#fff3d0', 8.2, 1.2, 0.45);
  for (const [x, y] of [
    [1.6, 0.9],
    [6.4, 0.7],
  ]) {
    oval(pen, '#ffffffb0', x, y, 0.8, 0.18);
    oval(pen, '#ffffffb0', x + 0.3, y - 0.14, 0.4, 0.2);
  }
  drawEiffelTower(pen, 4.2);
  // Rows of houses with zinc roofs, shutters and awnings.
  const houses = [
    [0, 1.9, '#f3e3c6', '#d23b3b'],
    [1.9, 1.5, '#ead2b2', '#2f6fb0'],
    [5.2, 1.6, '#f6e8d2', '#2f8a5a'],
    [6.8, 1.5, '#e8cfae', '#d23b3b'],
    [8.3, 1.7, '#f3e3c6', '#2f6fb0'],
  ];
  houses.forEach(([x, width, wall, awning], index) => {
    const top = 2.5 + (index % 2) * 0.25;
    shape(
      pen,
      '#6f7d92',
      [x, top],
      [x + 0.2, top - 0.5],
      [x + width - 0.2, top - 0.5],
      [x + width, top],
    );
    area(pen, wall, x, top, width, HEIGHT - top);
    for (let row = 0; row < 2; row += 1) {
      for (let window = 0; window < 3; window += 1) {
        const left = x + (width * (window + 0.5)) / 3 - 0.12;
        area(pen, '#8fa9c4', left - 0.08, top + 0.2 + row * 0.7, 0.4, 0.45);
        area(pen, '#ffe9a8', left, top + 0.2 + row * 0.7, 0.24, 0.45);
      }
    }
    area(pen, '#5a4636', x + 0.15, 4.3, width - 0.3, HEIGHT - 4.3);
    area(pen, '#ffe6a6', x + 0.25, 4.4, width - 0.5, 0.45);
    const stripes = 8;
    for (let stripe = 0; stripe < stripes; stripe += 1) {
      const step = (width - 0.1) / stripes;
      area(pen, stripe % 2 ? '#ffffff' : awning, x + 0.05 + stripe * step, 4, step, 0.32);
    }
  });
}

function drawEiffelTower(pen, x) {
  const iron = '#6b5a55';
  const foot = 4.9;
  for (const side of [-1, 1]) {
    pen.strokeStyle = iron;
    pen.lineWidth = 0.17;
    pen.beginPath();
    pen.moveTo(x + side * 0.85, foot);
    pen.quadraticCurveTo(x + side * 0.22, 3, x + side * 0.04, 0.5);
    pen.stroke();
  }
  for (let y = 1.2; y < 4; y += 0.3) {
    const half = 0.06 + ((y - 0.8) / 3.4) ** 2 * 0.45;
    line(pen, iron, 0.05, [x - half, y], [x + half, y + 0.3]);
    line(pen, iron, 0.05, [x + half, y], [x - half, y + 0.3]);
  }
  area(pen, iron, x - 0.62, 3.85, 1.24, 0.14);
  area(pen, iron, x - 0.36, 2.7, 0.72, 0.12);
  area(pen, iron, x - 0.02, 0.2, 0.04, 0.5);
}

function garden(pen) {
  sky(pen, '#8fd3f5', '#d8f3e6');
  oval(pen, '#fff0a0', 1.3, 1, 0.5);
  hills(pen, '#9ad07a', 2.8, 0.35);
  hills(pen, '#74bb5c', 3.4, 0.2, 2);
  for (let x = 0.1; x < WIDTH; x += 0.5) {
    shape(pen, '#ffffff', [x, 3.5], [x + 0.15, 3.3], [x + 0.3, 3.5], [x + 0.3, 4.7], [x, 4.7]);
  }
  area(pen, '#ffffff', 0, 3.75, WIDTH, 0.13);
  area(pen, '#ffffff', 0, 4.3, WIDTH, 0.13);
  const petals = ['#ff5f8f', '#ffc22e', '#9a6bff', '#ff7a3c', '#ffffff'];
  scatter(13, (x, down, index) => {
    const y = 2.5 + down * 1.4;
    line(pen, '#3f8f3a', 0.07, [x, y], [x, HEIGHT]);
    oval(pen, '#4fa348', x + 0.15, y + 0.9, 0.2, 0.08, -0.5);
    for (let petal = 0; petal < 6; petal += 1) {
      const angle = (petal / 6) * Math.PI * 2;
      const [dx, dy] = [Math.cos(angle) * 0.17, Math.sin(angle) * 0.17];
      oval(pen, petals[index % petals.length], x + dx, y + dy, 0.13);
    }
    oval(pen, '#7a4a1e', x, y, 0.11);
  });
  for (const [x, y, color] of [
    [3.6, 1.4, '#ff8a3c'],
    [6.8, 1, '#5a7bf0'],
    [8.8, 1.9, '#ff5f8f'],
  ]) {
    for (const side of [-1, 1]) oval(pen, color, x + side * 0.15, y, 0.16, 0.22, side * 0.5);
    area(pen, '#33261c', x - 0.02, y - 0.17, 0.04, 0.36);
  }
}

function ocean(pen) {
  sky(pen, '#7fe6e6', '#2bb3c4', '#127a9c');
  for (const x of [1, 4, 7.4]) {
    shape(pen, '#ffffff22', [x, 0], [x + 0.8, 0], [x + 1.6, HEIGHT], [x - 0.2, HEIGHT]);
  }
  hills(pen, '#f2dca0', 4.5, 0.15, 2);
  for (const [x, color] of [
    [0.9, '#ff6f7d'],
    [3.7, '#b07bf0'],
    [6.3, '#ff9b4a'],
    [9, '#ff6f7d'],
  ]) {
    for (const lean of [-0.5, -0.15, 0.2, 0.5]) {
      line(pen, color, 0.16, [x, 4.8], [x + lean * 0.5, 4], [x + lean, 3.4 + Math.abs(lean)]);
    }
  }
  for (const x of [2.2, 5.2, 7.8]) {
    line(pen, '#2f9a5a', 0.14, [x, 4.8], [x + 0.2, 4], [x - 0.1, 3.2], [x + 0.15, 2.3]);
  }
  const colors = ['#ffb02e', '#ff5f5f', '#ffe45a', '#f7f7ff'];
  scatter(9, (x, down, index) => {
    const y = 0.8 + down * 2.4;
    const color = colors[index % colors.length];
    oval(pen, color, x, y, 0.32, 0.19);
    shape(pen, color, [x + 0.25, y], [x + 0.5, y - 0.18], [x + 0.5, y + 0.18]);
    oval(pen, '#111111', x - 0.17, y - 0.04, 0.035);
  });
  scatter(24, (x, down) => {
    pen.strokeStyle = '#ffffffb0';
    pen.lineWidth = 0.025;
    pen.beginPath();
    pen.arc(x, down * 4, 0.05 + down * 0.09, 0, Math.PI * 2);
    pen.stroke();
  });
}

function harbour(pen) {
  sky(pen, '#8ec5ea', '#e6f3f5');
  hills(pen, '#6f9d78', 2.6, 0.2);
  area(pen, '#2f7fa8', 0, 2.8, WIDTH, HEIGHT - 2.8);
  scatter(40, (x, down) => area(pen, '#ffffff50', x - 0.2, 2.95 + down * 1.4, 0.4, 0.035));
  // A lighthouse on its rock.
  oval(pen, '#6d6f78', 2, 3.1, 0.95, 0.4);
  shape(pen, '#ffffff', [1.6, 3], [1.75, 1], [2.25, 1], [2.4, 3]);
  shape(pen, '#d8342c', [1.64, 2.5], [1.68, 2], [2.32, 2], [2.36, 2.5]);
  shape(pen, '#d8342c', [1.71, 1.55], [1.75, 1.05], [2.25, 1.05], [2.29, 1.55]);
  area(pen, '#ffe88a', 1.8, 0.7, 0.4, 0.3);
  shape(pen, '#d8342c', [1.7, 0.7], [2, 0.4], [2.3, 0.7]);
  for (const [x, hull] of [
    [5, '#d8342c'],
    [8, '#2b5a8a'],
  ]) {
    line(pen, '#6a4a30', 0.06, [x, 1.4], [x, 3.4]);
    shape(pen, '#fff8e6', [x + 0.08, 1.5], [x + 0.95, 3.1], [x + 0.08, 3.1]);
    shape(pen, '#ffe0a0', [x - 0.08, 1.8], [x - 0.65, 3.1], [x - 0.08, 3.1]);
    shape(pen, hull, [x - 0.95, 3.25], [x + 1.1, 3.25], [x + 0.75, 3.75], [x - 0.65, 3.75]);
  }
  for (const [x, y] of [
    [3.5, 0.9],
    [6.4, 0.6],
    [9.1, 1.1],
  ]) {
    line(pen, '#ffffff', 0.07, [x - 0.3, y - 0.12], [x, y + 0.05], [x + 0.3, y - 0.12]);
  }
  for (let x = 0; x < WIDTH; x += 0.5) area(pen, '#a87b4f', x, 4.4, 0.46, HEIGHT - 4.4);
  area(pen, '#8a6240', 0, 4.35, WIDTH, 0.12);
}

function wildWest(pen) {
  sky(pen, '#f08a3c', '#ffc46a', '#ffe3a6');
  oval(pen, '#fff0b8', 5.2, 2.3, 0.8);
  for (const [x, width, top] of [
    [0.3, 2, 1.7],
    [3, 1, 2.2],
    [7.2, 2.3, 1.4],
  ]) {
    const foot = [x + width + 0.3, 3.6];
    shape(pen, '#c4552f', [x - 0.3, 3.6], [x, top], [x + width, top], foot);
    area(pen, '#a8431f', x - 0.05, top + 0.5, width + 0.1, 0.16);
    area(pen, '#dc7a48', x, top, width, 0.14);
  }
  hills(pen, '#e0a458', 3.4, 0.12);
  hills(pen, '#cf8a42', 4.2, 0.12, 2);
  for (const [x, y, size] of [
    [2.6, 4.6, 1],
    [6.3, 4.4, 0.8],
    [9.2, 4.8, 1.1],
  ]) {
    pen.lineCap = 'round';
    line(pen, '#3f7a45', 0.3 * size, [x, y], [x, y - 1.7 * size]);
    line(
      pen,
      '#3f7a45',
      0.2 * size,
      [x, y - 0.6 * size],
      [x + 0.45 * size, y - 0.6 * size],
      [x + 0.45 * size, y - 1.2 * size],
    );
    line(
      pen,
      '#3f7a45',
      0.2 * size,
      [x, y - 0.8 * size],
      [x - 0.4 * size, y - 0.8 * size],
      [x - 0.4 * size, y - 1.3 * size],
    );
    pen.lineCap = 'butt';
  }
  // The general store.
  area(pen, '#8a5a34', 3.7, 2.7, 1.9, 1.9);
  area(pen, '#a06c40', 3.6, 2.3, 2.1, 0.7);
  pen.fillStyle = '#ffe9b8';
  pen.font = '900 0.42px Georgia, serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText('SALOON', 4.65, 2.67, 1.8);
  area(pen, '#4a2e1a', 4.3, 3.5, 0.7, 1.1);
  area(pen, '#c98a50', 4.32, 3.75, 0.32, 0.5);
  area(pen, '#c98a50', 4.66, 3.75, 0.32, 0.5);
}

function arctic(pen) {
  sky(pen, '#16305e', '#3f7fb5', '#bfe6f5');
  for (const [y, color] of [
    [0.7, '#5fffc040'],
    [1.1, '#7affe038'],
    [1.5, '#b78bff38'],
  ]) {
    const ribbon = Array.from({ length: 41 }, (_, index) => {
      const share = index / 40;
      return [share * WIDTH, y + Math.sin(share * Math.PI * 4) * 0.3];
    });
    line(pen, color, 0.55, ...ribbon);
  }
  scatter(40, (x, down) => oval(pen, '#ffffff', x, down * 2, 0.02));
  for (const [x, width, top] of [
    [0.4, 2.4, 2],
    [3.4, 1.8, 2.7],
    [6.6, 2.9, 1.7],
  ]) {
    const middle = x + width * 0.4;
    shape(pen, '#e9f8ff', [x, 4], [middle, top], [x + width, 4]);
    shape(pen, '#a5d4ec', [middle, top], [x + width, 4], [x + width * 0.55, 4]);
  }
  area(pen, '#2f76a8', 0, 3.8, WIDTH, 0.5);
  hills(pen, '#f6fcff', 4.2, 0.1, 2);
  // An igloo, and penguins waiting for the bus.
  oval(pen, '#dcf0fa', 2.2, 4.6, 0.95, 0.85);
  line(pen, '#a9cfe2', 0.04, [1.35, 4.25], [3.05, 4.25]);
  area(pen, '#f6fcff', 1.1, 4.7, 2.3, 0.5);
  oval(pen, '#27506e', 2.2, 4.65, 0.3, 0.36);
  for (const [x, size] of [
    [4.8, 1],
    [5.5, 0.8],
    [6.1, 1.1],
    [8.6, 0.9],
  ]) {
    oval(pen, '#1c2230', x, 4.35, 0.23 * size, 0.42 * size);
    oval(pen, '#ffffff', x, 4.42, 0.15 * size, 0.31 * size);
    oval(pen, '#1c2230', x, 4.35 - 0.4 * size, 0.18 * size);
    shape(
      pen,
      '#f9a11b',
      [x - 0.07, 4.33 - 0.38 * size],
      [x + 0.07, 4.33 - 0.38 * size],
      [x, 4.45 - 0.38 * size],
    );
  }
}

/** `above` is the colour of the wall higher up, where the picture ends. */
export const MURALS = {
  fruit: { paint: jungle, above: 0xbfe58a },
  electronics: { paint: space, above: 0x0b0f33 },
  bakery: { paint: paris, above: 0x7fa6dc },
  home: { paint: garden, above: 0x8fd3f5 },
  bathroom: { paint: ocean, above: 0x7fe6e6 },
  fish: { paint: harbour, above: 0x8ec5ea },
  pantry: { paint: wildWest, above: 0xf08a3c },
  dairy: { paint: arctic, above: 0x16305e },
};
