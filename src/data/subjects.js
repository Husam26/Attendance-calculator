// Subject schedule definitions
// Days: 0=Sunday, 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday, 6=Saturday

export const SUBJECTS = [
  {
    id: 'medicine',
    name: 'Medicine',
    shortName: 'MED',
    color: '#0ea5e9',
    bgColor: 'rgba(14,165,233,0.1)',
    days: [1, 2, 3, 5], // Mon, Tue, Wed, Fri
    icon: '🩺',
  },
  {
    id: 'surgery',
    name: 'Surgery',
    shortName: 'SUR',
    color: '#a855f7',
    bgColor: 'rgba(168,85,247,0.1)',
    days: [1, 2, 3, 6], // Mon, Tue, Wed, Sat
    icon: '🔬',
  },
  {
    id: 'obgyn',
    name: 'OBGYN',
    shortName: 'OBG',
    color: '#ec4899',
    bgColor: 'rgba(236,72,153,0.1)',
    days: [1, 2, 3, 5], // Mon, Tue, Wed, Fri
    icon: '👶',
  },
  {
    id: 'pediatrics',
    name: 'Pediatrics',
    shortName: 'PED',
    color: '#f59e0b',
    bgColor: 'rgba(245,158,11,0.1)',
    days: [4, 6], // Thu, Sat
    icon: '🏥',
  },
];

export const THRESHOLD = 70; // attendance warning threshold
