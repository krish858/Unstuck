// The default course catalogue. Used by the seed script, and created automatically
// on a fresh database so a new deployment works before anyone runs the seed.
export const DEFAULT_COURSES = [
  { code: "CS201", name: "Data Structures", topics: ["Arrays", "Linked Lists", "Trees", "Graphs", "Hashing", "Recursion", "Heaps"] },
  { code: "CS301", name: "Database Systems", topics: ["Normalization", "SQL Joins", "Transactions", "Indexing", "ER Modelling"] },
  { code: "MA102", name: "Calculus II", topics: ["Integration by Parts", "Series", "Partial Fractions", "Improper Integrals"] },
  { code: "PH101", name: "Physics I", topics: ["Kinematics", "Rotational Motion", "Work & Energy", "Oscillations"] },
  { code: "EC201", name: "Signals & Systems", topics: ["Fourier Series", "Laplace Transform", "Convolution", "Sampling"] },
];
