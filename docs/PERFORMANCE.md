# Graph Performance

## Benchmark setup

Measured on 2026-10-31 with Vitest 2.1.9 on Node.js 20.20.2, Windows 11 Enterprise, Intel Core Ultra 5 235U, and 32 GB RAM.

The fixture contains 2,000 jobs arranged as 100 layers of 20 jobs, with one dependency per job after the first layer (1,980 edges). The graph builder benchmark measures `buildGraph` on pre-generated jobs. The render benchmark includes Dagre layout, React Flow mounting in jsdom, node-count verification, and cleanup.

Run with:

```powershell
npm exec vitest -- bench --run src/perf/graph.bench.ts
```

## Results

| Operation | Measured result |
| --- | ---: |
| Build 2,000-node DAG | 0.624 ms mean; 1,601.82 operations/second; 801 samples; +/- 2.09% relative margin |
| Dagre layout and React Flow render of 2,000 nodes | 4,957.97 ms; one measured render |

The render case is deliberately limited to one measured iteration because a full 2,000-node React Flow mount is expensive and adaptive repeated sampling produced no samples. Treat the single render time as an approximate observation, not a statistically stable benchmark. Browser performance will differ from jsdom.

## Limitation observed

A pathological 2,000-job linear chain caused Dagre to overflow the JavaScript call stack. The measured workload is layered to model parallel CI workflows and avoid measuring only recursion depth. Deep-chain workflows remain a layout risk and should be tested separately if they are expected in production.
