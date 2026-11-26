/* Demo data: run with `npm run seed` (or the `seed` docker compose service). Resets the database. */
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User } from "../src/models/User";
import { Course } from "../src/models/Course";
import { Doubt } from "../src/models/Doubt";
import { Answer } from "../src/models/Answer";

// Pick up MONGODB_URI from .env.local / .env, like Next.js does (Node 20.12+).
for (const f of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(f);
  } catch {
    /* file not present */
  }
}

const URI = process.env.MONGODB_URI || "mongodb://localhost:27017/stuck_at_q3";
const hoursAgo = (h: number) => new Date(Date.now() - h * 36e5);

async function main() {
  await mongoose.connect(URI);
  await Promise.all([User.deleteMany({}), Course.deleteMany({}), Doubt.deleteMany({}), Answer.deleteMany({})]);
  await Doubt.syncIndexes();

  await Course.insertMany([
    { code: "CS201", name: "Data Structures", topics: ["Arrays", "Linked Lists", "Trees", "Graphs", "Hashing", "Recursion", "Heaps"] },
    { code: "CS301", name: "Database Systems", topics: ["Normalization", "SQL Joins", "Transactions", "Indexing", "ER Modelling"] },
    { code: "MA102", name: "Calculus II", topics: ["Integration by Parts", "Series", "Partial Fractions", "Improper Integrals"] },
    { code: "PH101", name: "Physics I", topics: ["Kinematics", "Rotational Motion", "Work & Energy", "Oscillations"] },
    { code: "EC201", name: "Signals & Systems", topics: ["Fourier Series", "Laplace Transform", "Convolution", "Sampling"] },
  ]);

  const hash = await bcrypt.hash("demo1234", 10);
  const [faculty, aarav, priya, rohan, meera] = await User.insertMany([
    { name: "Dr. Kavita Rao", email: "faculty@demo.edu", passwordHash: hash, role: "faculty" },
    { name: "Aarav Shah", email: "aarav@demo.edu", passwordHash: hash, role: "student" },
    {
      name: "Priya Nair",
      email: "priya@demo.edu",
      passwordHash: hash,
      role: "student",
      helper: { enabled: true, courses: ["CS201", "CS301"], bio: "3rd year CSE · loves trees & SQL" },
      reputation: 140,
      stats: { asked: 1, answered: 9, accepted: 5, endorsed: 2 },
    },
    {
      name: "Rohan Verma",
      email: "rohan@demo.edu",
      passwordHash: hash,
      role: "student",
      helper: { enabled: true, courses: ["MA102", "PH101", "EC201"], bio: "Maths TA hopeful" },
      reputation: 85,
      stats: { asked: 2, answered: 6, accepted: 3, endorsed: 1 },
    },
    { name: "Meera Iyer", email: "meera@demo.edu", passwordHash: hash, role: "student" },
  ]);

  const mk = (d: Record<string, unknown>) => Doubt.create(d);

  // 1. Resolved + published (knowledge base)
  const d1 = await mk({
    title: "Why does my recursive tree height function return one less than expected?",
    body: "For a tree with only a root, my `height()` returns 0 but the assignment says 1. Is my base case wrong?\n\n```c\nint height(Node* n){\n  if(!n) return -1;\n  return 1 + max(height(n->l), height(n->r));\n}\n```",
    course: "CS201",
    topic: "Trees",
    author: meera._id,
    status: "resolved",
    answerCount: 1,
    inKnowledgeBase: true,
    publishedAt: hoursAgo(20),
    resolvedAt: hoursAgo(22),
    createdAt: hoursAgo(30),
    timeline: [
      { type: "submitted", by: meera._id, at: hoursAgo(30) },
      { type: "claimed", by: priya._id, at: hoursAgo(29.5) },
      { type: "answered", by: priya._id, at: hoursAgo(29) },
      { type: "accepted", by: meera._id, at: hoursAgo(22) },
      { type: "published", by: faculty._id, at: hoursAgo(20) },
    ],
  });
  const a1 = await Answer.create({
    doubt: d1._id,
    author: priya._id,
    body:
      "Your code is correct — it just uses the **edge-count** convention. There are two common definitions:\n\n| Convention | Empty tree | Single node |\n|---|---|---|\n| Edges | -1 | 0 |\n| Nodes | 0 | 1 |\n\nYour assignment counts **nodes**, so change the base case to `return 0;`. Everything else stays the same.",
    accepted: true,
    moderation: "endorsed",
    moderatedBy: faculty._id,
    votes: [aarav._id, rohan._id],
    createdAt: hoursAgo(29),
  });
  d1.acceptedAnswer = a1._id;
  await d1.save();

  // 2. Resolved, not yet published (shows in "Ready to publish")
  const d2 = await mk({
    title: "Difference between 2NF and 3NF with a simple example?",
    body: "I keep mixing up partial dependency and transitive dependency. Can someone show one table and normalise it step by step?",
    course: "CS301",
    topic: "Normalization",
    author: aarav._id,
    status: "resolved",
    answerCount: 1,
    resolvedAt: hoursAgo(5),
    createdAt: hoursAgo(9),
    timeline: [
      { type: "submitted", by: aarav._id, at: hoursAgo(9) },
      { type: "answered", by: priya._id, at: hoursAgo(8) },
      { type: "accepted", by: aarav._id, at: hoursAgo(5) },
    ],
  });
  const a2 = await Answer.create({
    doubt: d2._id,
    author: priya._id,
    body:
      "Take `Enrolment(student_id, course_id, student_name, course_name, dept, dept_head)`.\n\n- **2NF** removes *partial* dependencies: `student_name` depends only on `student_id` (part of the key). Split it out.\n- **3NF** removes *transitive* dependencies: `dept → dept_head`, so `dept_head` depends on the key only *through* `dept`. Split `Dept(dept, dept_head)`.\n\nRule of thumb: 2NF = whole key, 3NF = nothing but the key.",
    accepted: true,
    moderation: "approved",
    moderatedBy: faculty._id,
    votes: [meera._id],
    createdAt: hoursAgo(8),
  });
  d2.acceptedAnswer = a2._id;
  await d2.save();

  // 3. Answered, pending moderation, awaiting acceptance (Aarav's view)
  const d3 = await mk({
    title: "How do I choose u and dv in integration by parts?",
    body: "Stuck at question three of the tutorial: ∫ x·eˣ dx. I tried u = eˣ and it got worse. Is there a rule?",
    course: "MA102",
    topic: "Integration by Parts",
    author: aarav._id,
    status: "answered",
    answerCount: 1,
    createdAt: hoursAgo(3),
    timeline: [
      { type: "submitted", by: aarav._id, at: hoursAgo(3) },
      { type: "claimed", by: rohan._id, at: hoursAgo(2.6) },
      { type: "answered", by: rohan._id, at: hoursAgo(2.3) },
    ],
  });
  await Answer.create({
    doubt: d3._id,
    author: rohan._id,
    body:
      "Use **LIATE** to pick `u` — whichever comes first: Log, Inverse trig, Algebraic, Trig, Exponential.\n\nHere `x` is algebraic and `eˣ` is exponential, so `u = x`, `dv = eˣ dx`:\n\n∫ x·eˣ dx = x·eˣ − ∫ eˣ dx = **eˣ(x − 1) + C**\n\nPicking `u = eˣ` makes the remaining integral have x²/2 — that's why it got worse.",
    moderation: "pending",
    createdAt: hoursAgo(2.3),
  });

  // 4. Open — late night, unanswered (shows in Rohan's helper feed)
  await mk({
    title: "Why is angular momentum conserved when the skater pulls arms in?",
    body: "If she pulls her arms in she does work, so energy changes — why doesn't angular momentum change too? Doesn't she apply a force?",
    course: "PH101",
    topic: "Rotational Motion",
    author: aarav._id,
    status: "open",
    createdAt: hoursAgo(1.2),
    timeline: [{ type: "submitted", by: aarav._id, at: hoursAgo(1.2) }],
  });

  // 5. Open — CS201 (shows in Priya's feed)
  await mk({
    title: "BFS vs DFS — when should I use which for shortest path?",
    body: "The lab says use BFS for shortest path on unweighted graphs. Why doesn't DFS work if it also visits every node?",
    course: "CS201",
    topic: "Graphs",
    author: meera._id,
    status: "open",
    createdAt: hoursAgo(4),
    timeline: [{ type: "submitted", by: meera._id, at: hoursAgo(4) }],
  });

  // 6. Likely repeat of d1 (shows in moderation "Repeats")
  await mk({
    title: "Tree height recursive function off by one — base case?",
    body: "My height function returns 0 for a single node tree. Expected answer is 1. Which base case is right?",
    course: "CS201",
    topic: "Trees",
    author: aarav._id,
    status: "open",
    createdAt: hoursAgo(0.5),
    similar: [{ doubt: d1._id, score: 0.71 }],
    timeline: [{ type: "submitted", by: aarav._id, at: hoursAgo(0.5) }],
  });

  // 7. Flagged
  await mk({
    title: "Can someone just send me the full answers for assignment 4?",
    body: "Deadline is tomorrow, please share all solutions.",
    course: "EC201",
    topic: "Convolution",
    author: meera._id,
    status: "open",
    flagged: true,
    flagReason: "Asking for graded assignment solutions",
    createdAt: hoursAgo(6),
    timeline: [
      { type: "submitted", by: meera._id, at: hoursAgo(6) },
      { type: "flagged", by: rohan._id, at: hoursAgo(5), note: "Asking for graded assignment solutions" },
    ],
  });

  console.log("Seeded ✓  — password for every account: demo1234");
  console.table([
    { role: "faculty", email: "faculty@demo.edu" },
    { role: "student (asker)", email: "aarav@demo.edu" },
    { role: "student helper · CS201, CS301", email: "priya@demo.edu" },
    { role: "student helper · MA102, PH101, EC201", email: "rohan@demo.edu" },
    { role: "student", email: "meera@demo.edu" },
  ]);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
