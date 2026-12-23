export const CHALLENGE_TYPES = [
  {
    id: 'none',
    name: 'None',
    description: 'Standard slide to dismiss',
    icon: 'remove-circle-outline',
    color: '#7B8494',
  },
  {
    id: 'math',
    name: 'Math Problems',
    description: 'Solve arithmetic to prove you\'re awake',
    icon: 'calculator-outline',
    color: '#7F9EC2',
    difficulty: ['Easy', 'Medium', 'Hard'],
    defaultDifficulty: 'Medium',
  },
  {
    id: 'memory',
    name: 'Memory Sequence',
    description: 'Repeat a growing pattern of colors',
    icon: 'grid-outline',
    color: '#A594C4',
    difficulty: ['Easy', 'Medium', 'Hard'],
    defaultDifficulty: 'Medium',
  },
  {
    id: 'shake',
    name: 'Shake Phone',
    description: 'Vigorously shake to wake up',
    icon: 'sparkles-outline',
    color: '#CEA77A',
    difficulty: ['Light', 'Medium', 'Intense'],
    defaultDifficulty: 'Medium',
  },
  {
    id: 'qr_code',
    name: 'Scan QR Code',
    description: 'Scan a printed QR code (place in bathroom/kitchen)',
    icon: 'qr-code-outline',
    color: '#7DAE94',
    difficulty: null,
    defaultDifficulty: null,
  },
  {
    id: 'nfc',
    name: 'Tap NFC Tag',
    description: 'Tap an NFC tag (place on coffee maker/bathroom mirror)',
    icon: 'radio-outline',
    color: '#7EAAB2',
    difficulty: null,
    defaultDifficulty: null,
  },
  {
    id: 'barcode',
    name: 'Scan Barcode',
    description: 'Scan a product barcode (toothpaste, shampoo, etc.)',
    icon: 'barcode-outline',
    color: '#C293A3',
    difficulty: null,
    defaultDifficulty: null,
  },
];

export const MATH_DIFFICULTY = {
  Easy: { min: 1, max: 10, operators: ['+', '-'], count: 3 },
  Medium: { min: 1, max: 50, operators: ['+', '-', '*'], count: 5 },
  Hard: { min: 1, max: 100, operators: ['+', '-', '*', '/'], count: 7 },
};

export const MEMORY_DIFFICULTY = {
  Easy: { sequenceLength: 4, colors: 4, displayTime: 1000 },
  Medium: { sequenceLength: 6, colors: 5, displayTime: 800 },
  Hard: { sequenceLength: 8, colors: 6, displayTime: 600 },
};

export const SHAKE_DIFFICULTY = {
  Light: { threshold: 15, duration: 3000 },
  Medium: { threshold: 25, duration: 5000 },
  Intense: { threshold: 35, duration: 8000 },
};

export const MEMORY_COLORS = [
  { id: 0, color: '#C97C7C', name: 'Clay' },
  { id: 1, color: '#7F9EC2', name: 'Mist' },
  { id: 2, color: '#7EB092', name: 'Sage' },
  { id: 3, color: '#CEA978', name: 'Sand' },
  { id: 4, color: '#A594C4', name: 'Iris' },
  { id: 5, color: '#C293A3', name: 'Rose' },
  { id: 6, color: '#7EAAB2', name: 'Teal' },
  { id: 7, color: '#C89572', name: 'Peach' },
];

export function getChallengeType(challengeId) {
  return CHALLENGE_TYPES.find((c) => c.id === challengeId) || CHALLENGE_TYPES[0];
}

export function generateMathProblem(difficulty = 'Medium', countOverride) {
  const config = MATH_DIFFICULTY[difficulty] || MATH_DIFFICULTY.Medium;
  const { min, max, operators } = config;
  const count = countOverride ?? config.count;
  
  const problems = [];
  for (let i = 0; i < count; i++) {
    const a = Math.floor(Math.random() * (max - min + 1)) + min;
    const b = Math.floor(Math.random() * (max - min + 1)) + min;
    const op = operators[Math.floor(Math.random() * operators.length)];
    
    let answer;
    let question;
    
    switch (op) {
      case '+':
        answer = a + b;
        question = `${a} + ${b}`;
        break;
      case '-':
        // Ensure positive result for easier mental math
        answer = Math.max(a, b) - Math.min(a, b);
        question = `${Math.max(a, b)} - ${Math.min(a, b)}`;
        break;
      case '*':
        answer = a * b;
        question = `${a} × ${b}`;
        break;
      case '/':
        // Ensure clean division
        const divisor = Math.floor(Math.random() * 10) + 1;
        const dividend = divisor * (Math.floor(Math.random() * 10) + 1);
        answer = dividend / divisor;
        question = `${dividend} ÷ ${divisor}`;
        break;
      default:
        answer = a + b;
        question = `${a} + ${b}`;
    }
    
    problems.push({ question, answer: String(answer), id: `math_${i}_${Date.now()}` });
  }
  
  return problems;
}

export function generateMemorySequence(difficulty = 'Medium') {
  const config = MEMORY_DIFFICULTY[difficulty] || MEMORY_DIFFICULTY.Medium;
  const { sequenceLength, colors } = config;
  
  const availableColors = MEMORY_COLORS.slice(0, colors);
  const sequence = [];
  
  for (let i = 0; i < sequenceLength; i++) {
    const colorIndex = Math.floor(Math.random() * availableColors.length);
    sequence.push(availableColors[colorIndex].id);
  }
  
  return { sequence, config };
}

export function getShakeConfig(difficulty = 'Medium') {
  return SHAKE_DIFFICULTY[difficulty] || SHAKE_DIFFICULTY.Medium;
}