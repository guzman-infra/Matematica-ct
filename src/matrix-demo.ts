type Matrix<T> = T[][];

const createMatrix = <T>(rows: number, cols: number, fill: T): Matrix<T> => {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => fill));
};

const cloneMatrix = (matrix: number[][]): number[][] => matrix.map((row) => [...row]);

const randomBit = (): '0' | '1' => (Math.random() > 0.5 ? '1' : '0');

const setHeroCellBit = (cell: HTMLDivElement) => {
  const bit = randomBit();
  cell.dataset.bit = bit;
  cell.textContent = bit;
};

const startHeroGridAnimation = (grid: HTMLDivElement) => {
  if (grid.dataset.animated === 'true') return;

  const cells = Array.from(grid.querySelectorAll<HTMLDivElement>('.matrix-grid__cell'));
  if (cells.length === 0) return;

  cells.forEach((cell) => setHeroCellBit(cell));

  let cursor = 0;
  window.setInterval(() => {
    const cell = cells[cursor];
    if (!cell) return;

    setHeroCellBit(cell);
    cell.classList.add('flash');
    window.setTimeout(() => {
      cell.classList.remove('flash');
    }, 220);

    cursor = (cursor + 1) % cells.length;
  }, 140);

  grid.dataset.animated = 'true';
};

const multiplyNumericMatrices = (a: number[][], b: number[][]): number[][] => {
  const rows = a.length;
  const cols = b[0]?.length ?? 0;
  const shared = b.length;
  const result = createMatrix<number>(rows, cols, 0);

  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      let sum = 0;
      for (let k = 0; k < shared; k += 1) {
        sum += a[i][k] * b[k][j];
      }
      result[i][j] = sum;
    }
  }

  return result;
};

const matrixPower = (matrix: number[][], exponent: number): number[][] => {
  if (exponent <= 1) {
    return cloneMatrix(matrix);
  }

  let result = cloneMatrix(matrix);
  for (let power = 1; power < exponent; power += 1) {
    result = multiplyNumericMatrices(result, matrix);
  }

  return result;
};

const buildPathsSummary = (matrix: number[][], nodes: string[], power: number): string => {
  const highlights = matrix.flatMap((row, rowIndex) =>
    row
      .map((value, colIndex) => ({
        from: nodes[rowIndex],
        to: nodes[colIndex],
        value,
        isDiagonal: rowIndex === colIndex,
      }))
      .filter(({ value, isDiagonal }) => !isDiagonal && value > 0),
  );

  if (highlights.length === 0) {
    return `Para k = ${power}, no existen caminos que conecten nodos distintos.`;
  }

  highlights.sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return a.from.localeCompare(b.from) || a.to.localeCompare(b.to);
  });

  const preview = highlights.slice(0, 4).map(({ from, to, value }) => `${from} → ${to} (${value})`);
  const extraCount = highlights.length - preview.length;
  const summary = `Caminos detectados con k = ${power}: ${preview.join(' • ')}`;

  if (extraCount > 0) {
    return `${summary} • +${extraCount} rutas adicionales.`;
  }

  return `${summary}.`;
};

const populateHeroGrid = () => {
  const grid = document.querySelector<HTMLDivElement>('.matrix-grid');
  if (!grid) return;

  const totalCells = 36;
  for (let i = 0; i < totalCells; i += 1) {
    const cell = document.createElement('div');
    cell.className = 'matrix-grid__cell';
    cell.style.animationDelay = `${(i % 6) * 0.25}s`;
    const bit = randomBit();
    cell.dataset.bit = bit;
    cell.textContent = bit;
    grid.appendChild(cell);
  }

  startHeroGridAnimation(grid);
};

const initGameBoardDemo = () => {
  const boardEl = document.querySelector<HTMLDivElement>('#game-board');
  const stateReadout = document.querySelector<HTMLElement>('#game-board-state');
  const patternButtons = document.querySelectorAll<HTMLButtonElement>('[data-pattern]');

  if (!boardEl || !stateReadout) return;

  const size = 8;
  const boardState = createMatrix<boolean>(size, size, false);

  const renderStateReadout = () => {
    const matrixString = boardState.map((row) => row.map((cell) => (cell ? 1 : 0))).map((row) => `[${row.join(', ')}]`).join('\n');
    stateReadout.textContent = matrixString;
  };

  const renderBoard = () => {
    boardEl.innerHTML = '';
    boardState.forEach((row, rowIndex) => {
      row.forEach((isActive, colIndex) => {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.row = rowIndex.toString();
        cell.dataset.col = colIndex.toString();
        cell.dataset.active = String(isActive);
        cell.textContent = isActive ? '1' : '0';
        const label = `Fila ${rowIndex + 1}, columna ${colIndex + 1}: ${isActive ? 'activa' : 'libre'}`;
        cell.setAttribute('aria-label', label);
        cell.title = label;
        boardEl.appendChild(cell);
      });
    });
    renderStateReadout();
  };

  const clearBoard = () => {
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        boardState[row][col] = false;
      }
    }
  };

  const applyPattern = (pattern: string) => {
    clearBoard();
    const centers = [Math.floor(size / 2) - 1, Math.floor(size / 2)];

    switch (pattern) {
      case 'cruz':
        centers.forEach((center) => {
          for (let i = 0; i < size; i += 1) {
            boardState[center][i] = true;
            boardState[i][center] = true;
          }
        });
        break;
      case 'diagonal':
        for (let i = 0; i < size; i += 1) {
          boardState[i][i] = true;
          boardState[i][size - 1 - i] = true;
        }
        break;
      default:
        break;
    }

    renderBoard();
  };

  patternButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const pattern = button.dataset.pattern ?? 'limpiar';
      applyPattern(pattern);
    });
  });

  boardEl.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (!target.classList.contains('cell')) return;

    const row = Number.parseInt(target.dataset.row ?? '', 10);
    const col = Number.parseInt(target.dataset.col ?? '', 10);
    if (Number.isNaN(row) || Number.isNaN(col)) return;

    boardState[row][col] = !boardState[row][col];
    renderBoard();
  });

  renderBoard();
};

const computeFibonacciSequence = (length: number): number[] => {
  const values: number[] = [];
  for (let i = 0; i < length; i += 1) {
    if (i === 0) {
      values.push(0);
    } else if (i === 1) {
      values.push(1);
    } else {
      values.push(values[i - 1] + values[i - 2]);
    }
  }
  return values;
};

const initDynamicProgrammingDemo = () => {
  const dpContainer = document.querySelector<HTMLDivElement>('#dp-table');
  const sizeSlider = document.querySelector<HTMLInputElement>('#dp-size');
  const sizeValue = document.querySelector<HTMLSpanElement>('#dp-size-value');
  const generateButton = document.querySelector<HTMLButtonElement>('#dp-generate');

  if (!dpContainer || !sizeSlider || !sizeValue || !generateButton) return;

  const renderDpTable = (size: number) => {
    const sequence = computeFibonacciSequence(size);
    dpContainer.innerHTML = '';
    sequence.forEach((value, index) => {
      const cell = document.createElement('div');
      cell.className = 'dp-cell';
      cell.textContent = value.toString();
      const isBase = index <= 1;
      cell.dataset.source = isBase ? 'Base' : `F(${index - 1}) + F(${index - 2})`;
      cell.dataset.kind = isBase ? 'base' : 'recurrence';
      dpContainer.appendChild(cell);
    });
  };

  sizeSlider.addEventListener('input', () => {
    sizeValue.textContent = sizeSlider.value;
    const size = Number.parseInt(sizeSlider.value, 10);
    renderDpTable(size);
  });

  generateButton.addEventListener('click', () => {
    const size = Number.parseInt(sizeSlider.value, 10);
    renderDpTable(size);
  });

  renderDpTable(Number.parseInt(sizeSlider.value, 10));
};

interface GraphDefinition {
  nodes: string[];
  matrix: number[][];
}

interface GraphEdge {
  from: number;
  to: number;
  label: string;
}

const initGraphDemo = () => {
  const controlsContainer = document.querySelector<HTMLDivElement>('#graph-controls');
  const matrixBody = document.querySelector<HTMLTableSectionElement>('#graph-matrix');
  const canvas = document.querySelector<HTMLDivElement>('#graph-canvas');
  const pathLengthSlider = document.querySelector<HTMLInputElement>('#path-length');
  const pathLengthValue = document.querySelector<HTMLSpanElement>('#path-length-value');
  const powerBody = document.querySelector<HTMLTableSectionElement>('#graph-power-body');
  const powerSummary = document.querySelector<HTMLParagraphElement>('#graph-power-summary');

  if (!controlsContainer || !matrixBody || !canvas || !pathLengthSlider || !pathLengthValue || !powerBody || !powerSummary) {
    return;
  }

  const graph: GraphDefinition = {
    nodes: ['Ciudad 1', 'Ciudad 2', 'Ciudad 3', 'Ciudad 4'],
    matrix: [
      [0, 1, 0, 0],
      [1, 0, 3, 2],
      [0, 3, 0, 4],
      [0, 2, 4, 0],
    ],
  };

  const edges: GraphEdge[] = [
    { from: 0, to: 1, label: 'Ciudad 1 ⇄ Ciudad 2' },
    { from: 1, to: 2, label: 'Ciudad 2 ⇄ Ciudad 3' },
    { from: 1, to: 3, label: 'Ciudad 2 ⇄ Ciudad 4' },
    { from: 2, to: 3, label: 'Ciudad 3 ⇄ Ciudad 4' },
  ];

  let currentPathLength = Number.parseInt(pathLengthSlider.value, 10);
  pathLengthValue.textContent = pathLengthSlider.value;

  const ensureSymmetry = () => {
    graph.matrix.forEach((row, rowIndex) => {
      row.forEach((value, colIndex) => {
        if (rowIndex !== colIndex) {
          graph.matrix[colIndex][rowIndex] = value;
        }
      });
    });
  };

  const buildAdjacencyMatrix = (): number[][] => {
    ensureSymmetry();
    return graph.matrix.map((row, rowIndex) =>
      row.map((value, colIndex) => {
        if (rowIndex === colIndex) return 0;
        return value > 0 ? 1 : 0;
      }),
    );
  };

  const renderMatrixTable = () => {
    matrixBody.innerHTML = '';
    ensureSymmetry();

    graph.matrix.forEach((row, rowIndex) => {
      const tr = document.createElement('tr');
      row.forEach((value, colIndex) => {
        const cell = document.createElement('td');
        if (rowIndex === colIndex) {
          cell.textContent = '0';
          cell.className = 'matrix-cell matrix-cell--diag';
        } else if (value === 0) {
          cell.textContent = '∞';
          cell.className = 'matrix-cell matrix-cell--inf';
        } else {
          cell.textContent = value.toString();
        }
        tr.appendChild(cell);
      });
      matrixBody.appendChild(tr);
    });
  };

  const renderGraphVisualization = () => {
    canvas.innerHTML = '';
    ensureSymmetry();
    const svgNamespace = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNamespace, 'svg');
    svg.setAttribute('viewBox', '0 0 320 240');

    const radius = 80;
    const centerX = 160;
    const centerY = 120;
    const maxWeight = graph.matrix.reduce((max, row) => Math.max(max, ...row), 0) || 1;

    const positions = graph.nodes.map((_, index) => {
      const angle = (index / graph.nodes.length) * Math.PI * 2 - Math.PI / 2;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      return { x, y };
    });

    edges.forEach((edge) => {
      const weight = graph.matrix[edge.from][edge.to];
      if (weight <= 0) return;

      const start = positions[edge.from];
      const end = positions[edge.to];
      const intensity = Math.min(weight / maxWeight, 1);

      const line = document.createElementNS(svgNamespace, 'line');
      line.setAttribute('x1', start.x.toString());
      line.setAttribute('y1', start.y.toString());
      line.setAttribute('x2', end.x.toString());
      line.setAttribute('y2', end.y.toString());
      line.setAttribute('stroke', '#38bdf8');
      line.setAttribute('stroke-width', (1.5 + intensity * 4).toString());
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('opacity', (0.35 + intensity * 0.55).toString());
      svg.appendChild(line);

      const label = document.createElementNS(svgNamespace, 'text');
      label.setAttribute('x', ((start.x + end.x) / 2).toString());
      label.setAttribute('y', ((start.y + end.y) / 2).toString());
      label.setAttribute('fill', '#f8fafc');
      label.setAttribute('font-size', '12');
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('dy', '-4');
      label.textContent = weight.toString();
      svg.appendChild(label);
    });

    positions.forEach((position, index) => {
      const nodeGroup = document.createElementNS(svgNamespace, 'g');

      const circle = document.createElementNS(svgNamespace, 'circle');
      circle.setAttribute('cx', position.x.toString());
      circle.setAttribute('cy', position.y.toString());
      circle.setAttribute('r', '20');
      circle.setAttribute('fill', '#1e293b');
      circle.setAttribute('stroke', '#f59e0b');
      circle.setAttribute('stroke-width', '2');
      circle.setAttribute('filter', 'drop-shadow(0 4px 12px rgba(17, 24, 39, 0.6))');

      const text = document.createElementNS(svgNamespace, 'text');
      text.setAttribute('x', position.x.toString());
      text.setAttribute('y', position.y.toString());
      text.setAttribute('fill', '#f8fafc');
      text.setAttribute('font-size', '12');
      text.setAttribute('font-weight', '600');
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dy', '4');
      text.textContent = graph.nodes[index];

      nodeGroup.appendChild(circle);
      nodeGroup.appendChild(text);
      svg.appendChild(nodeGroup);
    });

    canvas.appendChild(svg);
  };

  const renderGraphPower = (k: number) => {
    if (k <= 0) return;
    const adjacency = buildAdjacencyMatrix();
    const powerMatrix = matrixPower(adjacency, k);

    powerBody.innerHTML = '';
    powerMatrix.forEach((row, rowIndex) => {
      const tr = document.createElement('tr');
      row.forEach((value, colIndex) => {
        const cell = document.createElement('td');
        cell.textContent = value.toString();
        if (rowIndex === colIndex) {
          cell.className = 'matrix-cell matrix-cell--diag';
        } else if (value === 0) {
          cell.className = 'matrix-cell matrix-cell--inf';
        } else {
          cell.className = 'matrix-cell';
        }
        tr.appendChild(cell);
      });
      powerBody.appendChild(tr);
    });

    powerSummary.textContent = buildPathsSummary(powerMatrix, graph.nodes, k);
  };

  const createEdgeControl = (edge: GraphEdge) => {
    const wrapper = document.createElement('label');
    wrapper.className = 'graph-control';

    const title = document.createElement('span');
    title.textContent = edge.label;

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '9';
    slider.value = graph.matrix[edge.from][edge.to].toString();
    slider.step = '1';
    slider.setAttribute('aria-label', edge.label);

    const valueBadge = document.createElement('strong');
    valueBadge.textContent = slider.value;

    slider.addEventListener('input', () => {
      const weight = Number.parseInt(slider.value, 10);
      graph.matrix[edge.from][edge.to] = weight;
      valueBadge.textContent = slider.value;
      renderMatrixTable();
      renderGraphVisualization();
      renderGraphPower(currentPathLength);
    });

    wrapper.appendChild(title);
    wrapper.appendChild(slider);
    wrapper.appendChild(valueBadge);

    return wrapper;
  };

  edges.forEach((edge) => {
    const control = createEdgeControl(edge);
    controlsContainer.appendChild(control);
  });

  pathLengthSlider.addEventListener('input', () => {
    currentPathLength = Number.parseInt(pathLengthSlider.value, 10);
    pathLengthValue.textContent = pathLengthSlider.value;
    renderGraphPower(currentPathLength);
  });

  renderMatrixTable();
  renderGraphVisualization();
  renderGraphPower(currentPathLength);
};

const init = () => {
  populateHeroGrid();
  initGameBoardDemo();
  initDynamicProgrammingDemo();
  initGraphDemo();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

