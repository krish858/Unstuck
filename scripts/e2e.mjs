// End-to-end test of Unstuck against a real MongoDB + running Next.js server.
const BASE = process.env.BASE || "http://127.0.0.1:3100";
let pass = 0, fail = 0;
const failures = [];
function check(name, cond, extra) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else { fail++; failures.push(name); console.log("  FAIL " + name + (extra !== undefined ? "  -> " + JSON.stringify(extra).slice(0, 300) : "")); }
}
async function req(cookie, method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    redirect: "manual",
    headers: { ...(cookie ? { cookie } : {}), ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  const text = await res.text();
  try { json = JSON.parse(text); } catch { json = text.slice(0, 200); }
  return { status: res.status, json, headers: res.headers };
}
async function login(email, password = "demo1234") {
  const r = await req(null, "POST", "/api/auth/login", { email, password });
  const c = r.headers.get("set-cookie");
  return { status: r.status, cookie: c ? c.split(";")[0] : null };
}
const get = (c, p) => req(c, "GET", p);
const post = (c, p, b = {}) => req(c, "POST", p, b);

console.log("\n# Auth");
check("unauthenticated API -> 401", (await get(null, "/api/stats")).status === 401);
check("wrong password -> 401", (await login("aarav@demo.edu", "nope")).status === 401);
const aarav = (await login("aarav@demo.edu")).cookie;
const priya = (await login("priya@demo.edu")).cookie;
const rohan = (await login("rohan@demo.edu")).cookie;
const meera = (await login("meera@demo.edu")).cookie;
const fac = (await login("faculty@demo.edu")).cookie;
check("all demo accounts sign in", aarav && priya && rohan && meera && fac);
const me = await get(aarav, "/api/auth/me");
check("me returns profile without password hash", me.status === 200 && me.json.name === "Aarav Shah" && !("passwordHash" in me.json), me.json);
const reg = await post(null, "/api/auth/register", { name: "Test Student", email: `t${Date.now()}@demo.edu`, password: "password123" });
check("register new student -> 201", reg.status === 201 && reg.json.role === "student", reg);
check("register duplicate email -> 409", (await post(null, "/api/auth/register", { name: "X Y", email: "aarav@demo.edu", password: "password123" })).status === 409);
check("faculty register with wrong code -> 400", (await post(null, "/api/auth/register", { name: "Prof Z", email: `p${Date.now()}@demo.edu`, password: "password123", facultyCode: "bad" })).status === 400);
const facReg = await post(null, "/api/auth/register", { name: "Prof Z", email: `p${Date.now()}@demo.edu`, password: "password123", facultyCode: "FACULTY-2026" });
check("faculty register with right code -> faculty", facReg.status === 201 && facReg.json.role === "faculty", facReg);

console.log("\n# Module 1: doubt submission");
const courses = await get(aarav, "/api/courses");
check("5 courses seeded", courses.status === 200 && courses.json.length === 5, courses.json);
const sim = await get(aarav, "/api/doubts/similar?title=" + encodeURIComponent("tree height off by one base case") + "&course=CS201");
check("repeat detection finds the published tree-height doubt", sim.status === 200 && sim.json.some((s) => /tree height/i.test(s.title) && s.inKnowledgeBase), sim.json);
check("too-short doubt rejected -> 400", (await post(aarav, "/api/doubts", { title: "help", body: "x", course: "CS201", topic: "Trees" })).status === 400);
check("faculty cannot submit doubts -> 403", (await post(fac, "/api/doubts", { title: "How do heaps work exactly?", body: "Explain the heapify step please, I am confused.", course: "CS201", topic: "Heaps" })).status === 403);
check("unknown course -> 400", (await post(aarav, "/api/doubts", { title: "How do heaps work exactly?", body: "Explain the heapify step please, I am confused.", course: "ZZ999", topic: "Heaps" })).status === 400);
const created = await post(aarav, "/api/doubts", {
  title: "How does heapify build a max heap in linear time?",
  body: "I thought inserting n items costs n log n. Why is bottom-up heapify only O(n)?",
  course: "CS201",
  topic: "Heaps",
});
check("create doubt -> 201, status open", created.status === 201 && created.json.status === "open", created.json);
const D = created.json._id;
const mine = await get(aarav, "/api/doubts");
check("new doubt shows in My doubts", mine.json.some((d) => d._id === D));
check("status filter works", (await get(aarav, "/api/doubts?status=resolved")).json.every((d) => d.status === "resolved"));

console.log("\n# Module 2: peer helper service");
const feed = await get(priya, "/api/helper/feed");
const item = feed.json.items?.find((d) => d._id === D);
check("doubt reaches Priya's feed (CS201 helper) with match + reasons", feed.json.enabled && item && item.match > 0 && item.reasons.length > 0, feed.json);
check("feed excludes helper's own doubts", !feed.json.items.some((d) => d.author._id === me.json._id && false) && feed.json.items.every((d) => d.author.name !== "Priya Nair"));
const rfeed = await get(rohan, "/api/helper/feed");
check("doubt NOT in Rohan's feed (not a CS201 helper)", !rfeed.json.items.some((d) => d._id === D));
check("non-eligible helper cannot claim -> 403", (await post(rohan, `/api/doubts/${D}/claim`)).status === 403);
check("asker cannot claim own doubt -> 400", (await post(aarav, `/api/doubts/${D}/claim`)).status === 400);
const claim = await post(priya, `/api/doubts/${D}/claim`);
check("Priya claims -> status claimed", claim.status === 200 && claim.json.status === "claimed", claim.json);
const prof = await req(meera, "PATCH", "/api/helper/profile", { enabled: true, courses: ["CS201"] });
check("Meera turns on helping for CS201", prof.status === 200 && prof.json.helper.enabled, prof.json);
check("second helper blocked while claimed -> 409", (await post(meera, `/api/doubts/${D}/claim`)).status === 409);
check("second helper can't answer while claimed -> 409", (await post(meera, `/api/doubts/${D}/answers`, { body: "Bottom-up heapify does less work for the many nodes near the leaves." })).status === 409);
const rel = await req(priya, "DELETE", `/api/doubts/${D}/claim`);
check("Priya releases -> open again", rel.status === 200 && rel.json.status === "open", rel.json);
await post(priya, `/api/doubts/${D}/claim`);
check("too-short explanation -> 400", (await post(priya, `/api/doubts/${D}/answers`, { body: "it is O(n)" })).status === 400);
const ans = await post(priya, `/api/doubts/${D}/answers`, {
  body: "Most nodes are near the bottom. Half the nodes are leaves and need 0 swaps, a quarter need at most 1, and so on. Summing n/2^(h+1) * h over all heights gives O(n).",
});
check("Priya posts explanation -> pending review", ans.status === 201 && ans.json.moderation === "pending", ans.json);
const A1 = ans.json._id;
const ans2 = await post(meera, `/api/doubts/${D}/answers`, { body: "Because you only call siftDown on the internal nodes, and it is cheap there. Trust me it is O(1)." });
check("Meera posts a second explanation", ans2.status === 201, ans2.json);
const A2 = ans2.json._id;
let det = await get(aarav, `/api/doubts/${D}`);
check("doubt now 'answered' with 2 explanations", det.json.doubt.status === "answered" && det.json.answers.length === 2, det.json.doubt);
check("timeline records submitted/claimed/released/answered", ["submitted", "claimed", "released", "answered"].every((t) => det.json.doubt.timeline.some((e) => e.type === t)));
const v1 = await post(aarav, `/api/answers/${A1}/vote`);
check("vote helpful", v1.status === 200 && v1.json.voted === true, v1.json);
const v2 = await post(aarav, `/api/answers/${A1}/vote`);
check("vote toggles off", v2.json.voted === false, v2.json);
await post(aarav, `/api/answers/${A1}/vote`);
check("can't vote on own answer -> 400", (await post(priya, `/api/answers/${A1}/vote`)).status === 400);
check("only asker can accept -> 403", (await post(meera, `/api/doubts/${D}/accept`, { answerId: A1 })).status === 403);
const repBefore = (await get(priya, "/api/auth/me")).json.reputation;
const acc = await post(aarav, `/api/doubts/${D}/accept`, { answerId: A1 });
check("asker accepts -> resolved", acc.status === 200 && acc.json.status === "resolved", acc.json);
const repAfter = (await get(priya, "/api/auth/me")).json.reputation;
check("helper gets +15 reputation for accepted answer", repAfter - repBefore === 15, { repBefore, repAfter });

console.log("\n# Module 3: moderation & knowledge");
check("students can't open the moderation queue -> 403", (await get(aarav, "/api/moderation/queue")).status === 403);
let q = await get(fac, "/api/moderation/queue");
check("queue lists both new explanations", q.status === 200 && [A1, A2].every((id) => q.json.pendingAnswers.some((a) => a._id === id)), q.json.counts);
check("queue shows seeded report and repeat", q.json.counts.flagged >= 1 && q.json.counts.repeats >= 1, q.json.counts);
const e1 = await post(fac, `/api/moderation/answers/${A1}`, { action: "endorse", note: "Nice use of the sum." });
check("faculty endorses Priya's answer", e1.status === 200 && e1.json.moderation === "endorsed", e1.json);
check("endorsement adds +25 reputation", (await get(priya, "/api/auth/me")).json.reputation - repAfter === 25);
const r2 = await post(fac, `/api/moderation/answers/${A2}`, { action: "reject", note: "This isn't the reason." });
check("faculty crosses out Meera's answer", r2.status === 200 && r2.json.moderation === "rejected");
det = await get(aarav, `/api/doubts/${D}`);
check("rejected answer hidden from other students", det.json.answers.length === 1 && det.json.answers[0]._id === A1, det.json.answers.map((a) => a.moderation));
check("rejected answer still visible to its author", (await get(meera, `/api/doubts/${D}`)).json.answers.length === 2);
check("students can't moderate -> 403", (await post(priya, `/api/moderation/answers/${A2}`, { action: "approve" })).status === 403);
q = await get(fac, "/api/moderation/queue");
check("resolved doubt appears in 'ready for library'", q.json.publishable.some((d) => d._id === D));
const pub = await post(fac, `/api/moderation/doubts/${D}`, { action: "publish" });
check("publish to library", pub.status === 200 && pub.json.inKnowledgeBase === true, pub.json);
const kb = await get(meera, "/api/knowledge?q=heapify");
const kbItem = kb.json.find((k) => k._id === D);
check("library search finds it with the endorsed answer as best", kbItem && kbItem.best && kbItem.best.moderation === "endorsed", kb.json);
check("library course filter works", (await get(meera, "/api/knowledge?course=MA102")).json.every((k) => k.course === "MA102"));

// Repeat question → merge
const rep = await post(meera, "/api/doubts", {
  title: "Why does heapify build a max heap in linear time?",
  body: "Inserting n items is n log n, so why is building a heap with heapify O(n)?",
  course: "CS201",
  topic: "Heaps",
});
check("repeat question is posted", rep.status === 201, rep.json);
const R = rep.json._id;
check("repeat flagged with a high similarity score", rep.json.similar?.[0]?.score >= 0.45, rep.json.similar);
q = await get(fac, "/api/moderation/queue");
check("repeat appears in faculty 'asked before?' tab", q.json.repeats.some((d) => d._id === R));
const merge = await post(fac, `/api/moderation/doubts/${R}`, { action: "duplicate", originalId: D });
check("merge into original -> closed with duplicateOf", merge.status === 200 && merge.json.status === "closed" && String(merge.json.duplicateOf) === D, merge.json);
check("asker sees the link to the original", (await get(meera, `/api/doubts/${R}`)).json.doubt.duplicateOf?._id === D);
check("can't merge a doubt into itself -> 400", (await post(fac, `/api/moderation/doubts/${D}`, { action: "duplicate", originalId: D })).status === 400);

// Reports
const fl = await post(rohan, `/api/doubts/${D}/flag`, { reason: "testing reports" });
check("student reports a doubt", fl.status === 200);
q = await get(fac, "/api/moderation/queue");
check("report reaches faculty", q.json.flagged.some((d) => d._id === D));
await post(fac, `/api/moderation/doubts/${D}`, { action: "dismiss-flag" });
q = await get(fac, "/api/moderation/queue");
check("dismissed report leaves the queue", !q.json.flagged.some((d) => d._id === D));
const seededFlag = q.json.flagged[0];
if (seededFlag) {
  const cl = await post(fac, `/api/moderation/doubts/${seededFlag._id}`, { action: "close", note: "Graded work" });
  check("faculty closes the seeded reported doubt", cl.json.status === "closed", cl.json);
}

console.log("\n# Stats, pages & errors");
const sa = await get(aarav, "/api/stats");
check("student stats", sa.status === 200 && sa.json.role === "student" && sa.json.resolved >= 2, sa.json);
const sf = await get(fac, "/api/stats");
check("faculty stats", sf.status === 200 && sf.json.role === "faculty" && sf.json.published >= 2, sf.json);
check("bad id -> 404", (await get(aarav, "/api/doubts/not-an-id")).status === 404);
for (const p of ["/home", "/doubts", "/doubts/new", `/doubts/${D}`, "/help", "/knowledge"]) {
  check(`page ${p} renders for a student`, (await get(aarav, p)).status === 200);
}
check("page /moderation renders for faculty", (await get(fac, "/moderation")).status === 200);
const redir = await get(aarav, "/moderation");
check("student sent away from /moderation", redir.status === 307 && /\/home/.test(redir.headers.get("location") || ""));
const anon = await get(null, "/home");
check("signed-out user sent to /login", anon.status === 307 && /\/login/.test(anon.headers.get("location") || ""));
check("landing page renders", (await get(null, "/")).status === 200);
const lo = await post(aarav, "/api/auth/logout");
check("logout", lo.status === 200);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) console.log("Failed: " + failures.join(" | "));
process.exit(fail ? 1 : 0);
