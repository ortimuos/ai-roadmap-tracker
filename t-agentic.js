TRACKS.push({
 id:"agentic", old:"App Developer", name:"Agentic Workflow Architect", icon:"🕸️", color:"#7048e8", soft:"#ebe4ff", src:"Built from the page's one-line summary + standard practice",
 blurb:"Move past CRUD screens. Build directed LangGraph/MCP state machines with idempotent tool retries and Human-in-the-Loop gates. You design how an AI system moves through steps safely, not just a single prompt.",
 stack:["LangGraph","MCP servers","Tool calling","Idempotency keys","Checkpoints","Human-in-the-loop"],
 flagship:"Suggested: a placement application agent (find role → tailor resume → draft email → human approves → send) with persistent checkpoints, idempotent tools, step/token budgets and an approval UI.",
 interview:"Your agent's tool call times out halfway through sending an email. How do you avoid sending it twice?",
 arch:[["Trigger","user request"],["Graph","nodes + edges + budget"],["MCP tools","schemas, scoped perms"],["Approval gate","human-in-the-loop"],["Checkpoint store","resume after crash"]],
 guide:{do:["Draw the graph on paper before coding","Give every side-effecting tool an idempotency key","Cap steps, tokens and wall-clock time","Checkpoint state after every node","Log every tool call with inputs/outputs for replay"],
        dont:["Use an agent where a fixed workflow works","Let the model loop until it 'feels done'","Retry non-idempotent actions blindly","Give tools broader permissions than the task needs","Skip human approval for irreversible actions"]},
 phases:[
  {n:"Agent fundamentals without a framework",why:"Frameworks hide the loop. Build it yourself once so you understand it.",tasks:[["Learn tool calling with one provider SDK"],["Hand-roll a while-loop agent with 1 tool"],["Add a max-steps limit + logging"],["Write when an agent is overkill vs. a workflow"]],out:"Hand-rolled agent loop",res:["anth","oai"]},
  {n:"Design the graph",why:"From the page: directed state machines.",tasks:[["Draw nodes, edges and stop conditions"],["Implement in LangGraph"],["Add persistent checkpoints"],["Add step, token and time budgets"]],out:"Graph diagram + implementation",res:["lg","xstate"]},
  {n:"Tools via MCP",why:"From the page: MCP. It's the standard way to expose tools to models.",tasks:[["Build one MCP server with 2–3 tools"],["Validate tool inputs with schemas"],["Separate read and write tools; scope permissions"]],out:"Working MCP server",res:["mcp","zod","pyd"]},
  {n:"Reliability: idempotent retries",why:"From the page: idempotent tool retries.",tasks:[["Idempotency key on every side-effecting tool"],["Retry with backoff only for safe operations"],["Kill the process mid-run, then resume from the checkpoint"],["Dead-letter queue for failed runs"]],out:"Crash/retry tests pass",res:["ddia","temporal","lg"]},
  {n:"Human-in-the-loop gates",why:"From the page: HITL gates before irreversible actions.",tasks:[["Interrupt the graph before send/pay/delete"],["Simple approval UI (approve / edit / reject)"],["Audit log of every decision"]],out:"Approval flow demo",res:["lg"]},
  {n:"Evaluate trajectories",why:"Judge the whole path an agent took, not just its final answer.",tasks:[["25 task scenarios with expected outcomes"],["Score success, steps taken and cost"],["Trace every run end to end"],["Fix the most common failure path"]],out:"Trajectory eval report",res:["langfuse","promptfoo","hamel"]}
 ],
 weeks:[
  {t:"Raw agent loop",goal:"Phase 1",todos:["Tool calling tutorial","1-tool agent from scratch","Step limit + logs","Agent vs workflow note"]},
  {t:"Graph design",goal:"Phase 2",todos:["Pick a flagship workflow","Draw the graph","LangGraph skeleton","Checkpointing on"]},
  {t:"MCP tools",goal:"Phase 3",todos:["MCP server: search tool","MCP server: draft tool","Input schemas","Read/write separation"]},
  {t:"Reliability",goal:"Phase 4",todos:["Idempotency keys","Backoff retries","Crash + resume test","Budgets enforced"]},
  {t:"Human gates",goal:"Phase 5",todos:["Interrupt before send","Approval UI","Edit-then-approve path","Decision log"]},
  {t:"Evals",goal:"Phase 6",todos:["25 scenarios","Trajectory scoring","Tracing","Fix the top failure"]},
  {t:"Ship",goal:"Real users",todos:["Deploy","5–10 real users","Monitor cost/run","Collect feedback"]},
  {t:"Tell the story",goal:"Portfolio",todos:["Graph diagram in README","Failure-recovery demo video","Case study","Interview practice"]}
 ],
 traps:[
  {tag:"DOUBLE SEND",title:"AI-generated retry wrapper",code:"async function sendWithRetry(email) {\n  for (let i = 0; i < 3; i++) {\n    try { return await smtp.send(email); }\n    catch { await sleep(1000); }\n  }\n}",q:"The SMTP call times out after the server already sent it. What happens?",opts:["The email is sent up to 3 times","Nothing, since timeouts mean it failed","SMTP deduplicates automatically"],a:0,why:"A timeout doesn't mean the send failed. Retrying a non-idempotent action duplicates it.",fix:"const key = hash(runId, step, email.to);\nif (await sent.has(key)) return;\nawait smtp.send({ ...email, headers: { 'Idempotency-Key': key } });\nawait sent.add(key);"},
  {tag:"RUNAWAY",title:"AI-generated agent loop",code:"while (true) {\n  const step = await llm.next(state);\n  if (step.done) break;\n  state = await runTool(step);\n}",q:"What's the risk?",opts:["while(true) is a syntax error","Infinite loop that burns tokens and money if the model never says done","Tools run too fast"],a:1,why:"Models get stuck repeating actions. Without budgets there's no upper bound on cost.",fix:"for (let i = 0; i < MAX_STEPS; i++) {\n  if (tokens > MAX_TOKENS || Date.now() > deadline) return escalate();\n  ...\n}"},
  {tag:"EXCESS AGENCY",title:"AI-generated tool list",code:"tools: [readFile, writeFile, runShell, sendEmail, deleteRecord]\n// task: 'summarize today's support tickets'",q:"What principle is violated?",opts:["Too few tools","Tools should be alphabetical","Least privilege: a summarize task gets shell, write and delete powers"],a:2,why:"If the agent can be tricked, every extra tool is extra damage it can do.",fix:"tools: [listTickets({ since: today }), readTicket]\n// write/delete tools only in flows with approval gates"}
 ],
 qa:[
  ["How do you avoid sending an email twice when a tool call times out?","Idempotency keys + a dedupe store, checkpoint after the side effect, retry only idempotent operations."],
  ["When should you NOT use an agent?","When the steps are known and fixed. A deterministic workflow is cheaper, faster and easier to test."],
  ["How do you stop runaway agent loops?","Max steps, token and time budgets, loop detection, and escalation to a human."],
  ["What is MCP and why use it?","An open protocol for exposing tools/resources to models. Tools are reusable across clients, with schemas and scoped permissions."],
  ["Where do you put human approval?","Before any irreversible or external action (send, pay, delete, publish), with an edit-before-approve option."],
  ["How do you evaluate an agent?","Trajectory evals: task success, number of steps, cost, wrong-tool rate, all traced and replayable."]
 ],
 res:{"Agent basics":["anth","oai"],"Graphs & state":["lg","xstate","temporal"],"Tools":["mcp","zod","pyd"],"Reliability":["ddia"],"Safety":["llmtop","promptfoo"],"Tracing & evals":["langfuse","hamel","eugene"]}
});
