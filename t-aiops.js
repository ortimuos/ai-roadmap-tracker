TRACKS.push({
 id:"aiops", old:"DevOps Engineer", name:"AI Ops Engineer", icon:"📡", color:"#0b7285", soft:"#d3f0f4", src:"Built from the page's one-line summary + standard practice",
 blurb:"Own OpenTelemetry agent tracing, CI/CD automated eval gates, model routing, semantic Redis caching and vLLM inference. You keep AI systems fast, cheap, observable, and safe to change.",
 stack:["Docker / K8s","OpenTelemetry","GitHub Actions","LiteLLM routing","Redis semantic cache","vLLM"],
 flagship:"Suggested: an LLM gateway that routes between a cheap and a strong model, caches semantically similar prompts, traces every call with cost and latency, falls back when a provider is down, and blocks deploys when evals regress.",
 interview:"Your LLM bill doubled overnight and p95 latency hit 12s. Walk me through how you'd debug it.",
 arch:[["App","calls gateway"],["Gateway","auth, budget, route"],["Cache","exact + semantic"],["Models","cheap / strong / self-hosted"],["Telemetry","traces, cost, p95"]],
 guide:{do:["Attach cost, tokens, model and latency to every trace span","Gate prompt/model changes behind evals, like code","Set per-user and per-feature budgets with alerts","Measure the cache's wrong-hit rate, not just its hit rate","Benchmark self-hosting against API costs before switching"],
        dont:["Ship prompt changes without running evals","Use one global API key for everything","Cache personalized answers across users","Track averages only (watch p95/p99)","Self-host just because it sounds impressive"]},
 phases:[
  {n:"Base infra",why:"You need reproducible deploys before anything else.",tasks:[["Containerize an LLM app"],["Deploy with health checks + autoscaling"],["Secrets via env/secret manager, never in images"],["Infra as code for one environment"]],out:"Reproducible deploy",res:["docker","k8s"]},
  {n:"Tracing & observability",why:"From the page: OpenTelemetry agent tracing.",tasks:[["OTel spans per LLM/tool call"],["Record tokens, cost, model and latency per span"],["Dashboard: p50/p95, error rate, cost/day"],["Alerts on cost spikes + latency"]],out:"Live dashboard + alerts",res:["otel","langfuse","grafana"]},
  {n:"Eval gates in CI/CD",why:"From the page: CI/CD automated eval gates.",tasks:[["Eval suite runs on every PR"],["Block merges below a threshold"],["Canary deploy for prompt/model changes"],["Automatic rollback on regression"]],out:"Gated pipeline",res:["gha","promptfoo"]},
  {n:"Model routing",why:"From the page: model routing.",tasks:[["Classify requests by difficulty"],["Easy requests go to a cheap model, hard ones to a strong model"],["Fallback provider on errors/timeouts"],["Compare cost & quality before/after"]],out:"Cost per request reduced, quality held",res:["litellm","anth","oai"]},
  {n:"Semantic caching",why:"From the page: semantic Redis caching.",tasks:[["Exact-match cache first"],["Embedding similarity cache in Redis"],["Tune the threshold; measure hit rate + wrong-hit rate"],["Scope cache keys per user where needed"]],out:"Cache report",res:["redis","sbert"]},
  {n:"Self-hosted inference",why:"From the page: vLLM inference.",tasks:[["Run an open model locally (Ollama)"],["Serve it with vLLM"],["Benchmark throughput vs batch size"],["Cost comparison vs API"]],out:"Benchmark write-up",res:["vllm","ollama","hf"]}
 ],
 weeks:[
  {t:"Containers",goal:"Phase 1",todos:["Dockerize an LLM app","docker compose with Postgres/Redis","Deploy once","Secrets cleanup"]},
  {t:"Tracing",goal:"Phase 2",todos:["OTel SDK in the app","Spans for LLM calls","Langfuse/Grafana dashboard","Cost per request"]},
  {t:"Alerts",goal:"Phase 2",todos:["p95 latency alert","Daily cost alert","Error-rate alert","Load test with 50 concurrent users"]},
  {t:"Eval gates",goal:"Phase 3",todos:["Eval suite in CI","Threshold gate","Canary deploy","Rollback test"]},
  {t:"Routing",goal:"Phase 4",todos:["LiteLLM gateway","Difficulty classifier","Fallback provider","Before/after cost report"]},
  {t:"Caching",goal:"Phase 5",todos:["Exact cache","Semantic cache","Threshold tuning","Wrong-hit audit"]},
  {t:"Self-hosting",goal:"Phase 6",todos:["Ollama locally","vLLM server","Throughput benchmark","Cost comparison"]},
  {t:"Tell the story",goal:"Portfolio",todos:["Architecture diagram","Dashboard screenshots","Case study with numbers","Interview practice"]}
 ],
 traps:[
  {tag:"NO TIMEOUT",title:"AI-generated LLM client",code:"const client = new LLMClient({ apiKey });\napp.post('/summarize', async (req, res) => {\n  res.json(await client.complete(req.body.text));\n});",q:"The provider gets slow. What happens to your service?",opts:["Requests pile up, connections and memory run out, and the whole service goes down","The client retries forever, which is fine","Nothing changes"],a:0,why:"Without timeouts and limits, one slow dependency takes down everything else.",fix:"await client.complete(text, {\n  signal: AbortSignal.timeout(10_000),\n  maxTokens: 800\n}).catch(() => fallback());\n// + concurrency limit + circuit breaker"},
  {tag:"CACHE LEAK",title:"AI-generated semantic cache",code:"const key = await embed(prompt);\nconst hit = await cache.nearest(key, 0.9);\nif (hit) return hit.answer;   // shared across all users",q:"User B asks 'what's my balance?'. What could they get?",opts:["A slower response","An error","User A's cached personal answer"],a:2,why:"Semantically similar does not mean the same user or the same data.",fix:"const hit = await cache.nearest(key, 0.95, {\n  namespace: isPersonal(prompt) ? user.id : 'public'\n});"},
  {tag:"UNGATED",title:"AI-generated deploy workflow",code:"on: push\njobs:\n  deploy:\n    steps:\n      - run: npm run build\n      - run: ./deploy.sh   # includes prompts/*.txt",q:"Someone edits a prompt file. What's missing?",opts:["A lint step for .txt files","Running the eval suite and blocking deploy if quality drops","Nothing, prompts aren't code"],a:1,why:"Prompts change behavior just like code does. Untested prompt edits are a common way AI products break.",fix:"      - run: npx promptfoo eval --output results.json\n      - run: node check-threshold.js results.json 0.9\n      - run: ./deploy.sh"}
 ],
 qa:[
  ["Your LLM bill doubled overnight and p95 hit 12s. How do you debug it?","Check traces by feature/user/model, look for retry storms, loops or longer prompts, cache hit-rate drops, provider latency; then add budgets and alerts."],
  ["How do you safely change a prompt in production?","Version it, run evals in CI, canary it to a small % of traffic, watch metrics, roll back automatically."],
  ["How does semantic caching work and what are its risks?","Embed the prompt and return the nearest past answer above a threshold. Risks: wrong hits and cross-user leaks. Measure the wrong-hit rate."],
  ["How would you decide between an API model and self-hosting?","Compare volume, latency needs, data privacy, GPU cost vs per-token price and ops burden, with a real benchmark."],
  ["What do you put in an LLM trace span?","Model, prompt version, tokens in/out, cost, latency, cache hit, user/feature id, error."],
  ["How do you handle a provider outage?","Timeouts, circuit breaker, fallback provider via the gateway, graceful degraded UI."]
 ],
 res:{"Containers & deploy":["docker","k8s","gha"],"Observability":["otel","langfuse","grafana"],"Evals in CI":["promptfoo","hamel"],"Routing & gateways":["litellm","anth","oai"],"Caching":["redis","upstash","sbert"],"Inference":["vllm","ollama","hf"]}
});
