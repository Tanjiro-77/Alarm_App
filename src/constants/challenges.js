export const CHALLENGE_TYPES = [
  {
    id: 'none',
    name: 'None',
    description: 'Standard slide to dismiss',
    icon: 'remove-circle-outline',
    color: '#64748B',
  },
  {
    id: 'math',
    name: 'Math Problems',
    description: 'Solve arithmetic to prove you\'re awake',
    icon: 'calculator-outline',
    color: '#3B82F6',
    difficulty: ['Easy', 'Medium', 'Hard'],
    defaultDifficulty: 'Medium',
  },
  {
    id: 'memory',
    name: 'Memory Sequence',
    description: 'Repeat a growing pattern of colors',
    icon: 'grid-outline',
    color: '#8B5CF6',
    difficulty: ['Easy', 'Medium', 'Hard'],
    defaultDifficulty: 'Medium',
  },
  {
    id: 'shake',
    name: 'Shake Phone',
    description: 'Vigorously shake to wake up',
    icon: 'sparkles-outline',
    color: '#F59E0B',
    difficulty: ['Light', 'Medium', 'Intense'],
    defaultDifficulty: 'Medium',
  },
  {
    id: 'qr_code',
    name: 'Scan QR Code',
    description: 'Scan a printed QR code (place in bathroom/kitchen)',
    icon: 'qr-code-outline',
    color: '#10B981',
    difficulty: null,
    defaultDifficulty: null,
  },
  {
    id: 'nfc',
    name: 'Tap NFC Tag',
    description: 'Tap an NFC tag (place on coffee maker/bathroom mirror)',
    icon: 'radio-outline',
    color: '#06B6D4',
    difficulty: null,
    defaultDifficulty: null,
  },
  {
    id: 'barcode',
    name: 'Scan Barcode',
    description: 'Scan a product barcode (toothpaste, shampoo, etc.)',
    icon: 'barcode-outline',
    color: '#EC4899',
    difficulty: null,
    defaultDifficulty: null,
  },
  {
    id: 'typing',
    name: 'Typing Affirmation',
    description: 'Type a morning phrase accurately to wake your brain',
    icon: 'keypad-outline',
    color: '#F43F5E',
    difficulty: ['Easy', 'Medium', 'Hard'],
    defaultDifficulty: 'Medium',
  },
  {
    id: 'steps',
    name: 'Walk Steps',
    description: 'Get out of bed and walk to dismiss your alarm',
    icon: 'walk-outline',
    color: '#14B8A6',
    difficulty: ['Easy', 'Medium', 'Hard'],
    defaultDifficulty: 'Medium',
  },
  {
    id: 'photo',
    name: 'Photo Spot',
    description: 'Take a photo of your sink, desk, or window to prove you are up',
    icon: 'camera-outline',
    color: '#0EA5E9',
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

export const STEPS_DIFFICULTY = {
  Easy: { steps: 15 },
  Medium: { steps: 30 },
  Hard: { steps: 50 },
};

export const MEMORY_COLORS = [
  { id: 0, color: '#EF4444', name: 'Red' },
  { id: 1, color: '#3B82F6', name: 'Blue' },
  { id: 2, color: '#10B981', name: 'Green' },
  { id: 3, color: '#F59E0B', name: 'Yellow' },
  { id: 4, color: '#8B5CF6', name: 'Purple' },
  { id: 5, color: '#EC4899', name: 'Pink' },
  { id: 6, color: '#06B6D4', name: 'Cyan' },
  { id: 7, color: '#FB923C', name: 'Orange' },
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

export const TYPING_PROMPTS = {
  Easy: [
    'rise and shine today',
    'i am awake and ready',
    'fresh start new energy',
    'good morning world',
  ],
  Medium: [
    'Discipline today creates freedom tomorrow.',
    'One focused morning beats ten rushed ones.',
    'Small consistent steps build extraordinary days.',
    'Show up early and lead your day with calm.',
  ],
  Hard: [
    'The secret of getting ahead is getting started before everyone else wakes up.',
    'Great mornings are designed with intention, clarity, and relentless consistency.',
    'Every sunrise is a fresh contract with your future self to do what matters most.',
  ],
};

export function generateTypingPrompt(difficulty = 'Medium', exclude = null) {
  const pool = TYPING_PROMPTS[difficulty] || TYPING_PROMPTS.Medium;
  const candidates = exclude && pool.length > 1 ? pool.filter((p) => p !== exclude) : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function getShakeConfig(difficulty = 'Medium') {
  return SHAKE_DIFFICULTY[difficulty] || SHAKE_DIFFICULTY.Medium;
}

export function getStepsConfig(difficulty = 'Medium') {
  return STEPS_DIFFICULTY[difficulty] || STEPS_DIFFICULTY.Medium;
}