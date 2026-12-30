TRACKS.push({
 id:"applied", old:"Data Scientist", name:"Applied AI Engineer", icon:"🔎", color:"#2b8a3e", soft:"#dcf2e0", src:"Built from the page's one-line summary + standard practice",
 blurb:"Leave Jupyter .fit() notebooks. Ship Hybrid RAG (BM25 + vector) with rerankers, error-analysis evals and async FastAPI services. Your data-science instincts for measurement are the edge here.",
 stack:["Python / FastAPI","pgvector","BM25 / full-text","Cross-encoder rerankers","Ragas","Error analysis"],
 flagship:"Suggested: a hybrid-RAG Q&A service over your university's syllabus, notices and placement docs, with cited answers, a reranker, refusal when the docs don't contain the answer, and a retrieval benchmark (recall@k) you improved over time.",
 interview:"Your RAG answers are wrong 20% of the time. How do you find out whether retrieval or generation is the problem?",
 arch:[["Docs","PDF/HTML"],["Ingest","parse, chunk, metadata"],["Hybrid search","BM25 + vector → RRF"],["Reranker","cross-encoder top-k"],["LLM","cited answer or refuse"]],
 guide:{do:["Measure retrieval (recall@k) separately from answer quality","Read 50 failures by hand before changing anything","Store source, date and owner metadata with every chunk","Make answers cite chunks, and refuse when nothing relevant is found","Ship as an async API with tests, not a notebook"],
        dont:["Tune chunk size by gut feel","Use vector search alone for codes, names and IDs (BM25 handles those)","Judge quality from 3 demo questions","Re-embed everything on every run","Report only an average score with no error categories"]},
 phases:[
  {n:"From notebook to service",why:"From the page: leave Jupyter, ship async FastAPI services.",tasks:[["Wrap a model call in an async FastAPI endpoint"],["Pydantic request/response models"],["pytest tests + a Dockerfile"],["Timeouts on every external call"]],out:"Deployed API",res:["fastapi","pyd","pytest","docker"]},
  {n:"Ingestion pipeline",why:"Bad chunks lead to bad answers, however good the model is.",tasks:[["Parse PDFs/HTML"],["Choose and compare 2 chunking strategies"],["Store chunks with metadata"],["Re-runnable ingestion with no duplicates (content hash)"]],out:"Clean chunk store",res:["unstr","pg","pgv"]},
  {n:"Hybrid retrieval + reranking",why:"From the page: Hybrid RAG (BM25 + vector) + rerankers.",tasks:[["Postgres full-text / BM25 search"],["pgvector similarity search"],["Fuse with reciprocal rank fusion"],["Cross-encoder reranker on the top 20"],["Benchmark recall@5 for each variant"]],out:"Retrieval benchmark table",res:["pgv","sbert","pg","hf"]},
  {n:"Grounded generation",why:"Answers must be traceable to their sources.",tasks:[["Cite chunk IDs in every answer"],["Refuse when the context lacks the answer"],["Structured JSON output"]],out:"Cited, refusable answers",res:["anth","oai","pyd"]},
  {n:"Error-analysis evals",why:"From the page: error-analysis evals.",tasks:[["40 Q/A pairs from real users"],["Retrieval recall@k vs answer faithfulness"],["Read 50 failures; categorize them"],["Fix the biggest category; re-measure"]],out:"Error analysis doc + score history",res:["ragas","hamel","eugene"]},
  {n:"Production",why:"An eval score only matters if the service is live.",tasks:[["Async concurrency + rate limits"],["Embedding cache"],["Monitor latency + quality drift"],["Feedback button that feeds the eval set"]],out:"Live service + metrics",res:["otel","redis","langfuse"]}
 ],
 weeks:[
  {t:"Service basics",goal:"Phase 1",todos:["FastAPI hello-LLM endpoint","Pydantic models","pytest","Docker + deploy"]},
  {t:"Ingestion",goal:"Phase 2",todos:["Collect 50+ real docs","Parse + chunk","Metadata","Dedup by hash"]},
  {t:"Vector baseline",goal:"Phase 3",todos:["Embeddings in pgvector","Build a 40-question test set","Measure recall@5","Write down the baseline"]},
  {t:"Hybrid + rerank",goal:"Phase 3",todos:["Full-text search","RRF fusion","Cross-encoder reranker","Compare recall@5"]},
  {t:"Generation",goal:"Phase 4",todos:["Cited answers","Refusal behavior","JSON output","Faithfulness check"]},
  {t:"Error analysis",goal:"Phase 5",todos:["Read 50 failures","Categorize","Fix the top category","Re-measure"]},
  {t:"Production",goal:"Phase 6",todos:["Rate limits + timeouts","Embedding cache","Monitoring","Feedback button"]},
  {t:"Tell the story",goal:"Portfolio",todos:["Benchmark chart in README","Error analysis write-up","Case study","Interview practice"]}
 ],
 traps:[
  {tag:"NO RETRIEVAL EVAL",title:"AI-generated evaluation",code:"score = mean(llm_judge(q, answer(q)) for q in questions)\nprint('Accuracy:', score)  # 0.71",q:"Why is this not enough to improve the system?",opts:["One blended score can't tell you if retrieval or generation failed","The mean should be a median","LLM judges are always right"],a:0,why:"You need to measure each stage (retrieval recall, then faithfulness) to know what to fix.",fix:"recall5 = mean(gold_id in top5(retrieve(q)) for q, gold_id in gold)\nfaith   = mean(is_supported(ans, ctx) for ...)\n# + read failures and categorize them"},
  {tag:"TENANT FILTER",title:"AI-generated vector search",code:"SELECT id, content FROM chunks\nORDER BY embedding <-> $1\nLIMIT 5;",q:"Docs from many departments/users share this table. What's wrong?",opts:["LIMIT 5 is too small","No ownership/access filter, so private docs leak into anyone's answer","<-> is the wrong operator"],a:1,why:"Retrieval is a data access path too, so it needs the same authorization as any other query.",fix:"SELECT id, content FROM chunks\nWHERE org_id = $2 AND visibility_ok($3, acl)\nORDER BY embedding <-> $1\nLIMIT 5;"},
  {tag:"BLOCKING",title:"AI-generated FastAPI endpoint",code:"@app.post('/ask')\nasync def ask(q: Query):\n    docs = requests.get(SEARCH_URL, params={'q': q.text}).json()\n    return llm_sync(q.text, docs)",q:"Under 50 concurrent users, what happens?",opts:["FastAPI parallelizes it automatically","Pydantic slows it down","Sync calls block the event loop, so every request waits in line"],a:2,why:"requests and sync SDK calls inside async def freeze the whole server.",fix:"async with httpx.AsyncClient(timeout=10) as c:\n    docs = (await c.get(SEARCH_URL, params={'q': q.text})).json()\nreturn await llm_async(q.text, docs)"}
 ],
 qa:[
  ["Answers are wrong 20% of the time. Is it retrieval or generation?","Check whether the gold chunk is in the top-k (recall@k). If yes, it's a generation/faithfulness problem; if no, fix chunking, hybrid search or reranking."],
  ["Why hybrid search instead of vector only?","BM25 nails exact terms (codes, names, IDs); vectors catch paraphrases. Fusion + a reranker gets the best of both."],
  ["What does a reranker do?","A cross-encoder scores (query, chunk) pairs jointly. It's slower but more accurate, so you run it on the top 20–50 candidates."],
  ["How do you choose chunk size?","Experimentally: compare recall@k for 2–3 strategies on your test set, and respect document structure."],
  ["How do you handle questions the docs can't answer?","Relevance threshold + instructions to refuse + refusal cases in the eval set."],
  ["How is this different from your notebook work?","An async service, tests, timeouts, monitoring, a feedback loop, and real users instead of a static dataset."]
 ],
 res:{"Python services":["fastapi","pyd","pytest","docker"],"Ingestion":["unstr","pg"],"Retrieval":["pgv","sbert","hf"],"Generation":["anth","oai"],"Evals & analysis":["ragas","hamel","eugene"],"Production":["otel","redis","langfuse"]}
});
