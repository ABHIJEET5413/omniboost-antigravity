# Mermaid Syntax Safety & C4 Visual Architecture Reference

## 1. Diagram Type Selection Table
| Question Answered | Mermaid Type | Ideal Node/Actor Cap | Mandatory Detail |
| --- | --- | --- | --- |
| Who interacts with our system? | `flowchart LR` (C4 Context) | 4–8 nodes | External personas, third-party SaaS, trust boundary |
| How are services & DBs deployed? | `flowchart TB` (C4 Container) | 8–16 nodes | Subgraphs by VPC/trust zone, protocols, datastores |
| What happens during request X? | `sequenceDiagram` | 4–7 participants | Auth check, latency-critical hops, `alt` error paths |
| What lifecycle states exist? | `stateDiagram-v2` | 5–10 states | Initial `[*]`, terminal states, guarded transitions |
| How do tables relate? | `erDiagram` | 5–12 entities | Crow's-foot cardinality (`\|\|--o{`), PK/FK/UK tags |

## 2. Mermaid Parser Landmines & Safe Patterns
| Broken Syntax | Why It Fails | Safe Replacement |
| --- | --- | --- |
| `node[API (v2)]` | Unquoted `()` parsed as stadium shape | `node["API (v2)"]` |
| `subgraph Public Edge` | Spaces without ID break edge targeting | `subgraph TB_EDGE["Public Edge"]` |
| `A --> B: JSON` | Sequence colon syntax invalid in flowchart | `A -->|"JSON / HTTPS"| B` |
| `USER \|\|--< ORDER` | Invalid ERD arrow token | `USER \|\|--o{ ORDER : places` |
| Node ID `end` | Reserved Mermaid block-closing keyword | Use `doneNode["End"]` or `finishState` |
| Unescaped quotes inside `""` | Prematurely closes label string | Use single quotes inside double quotes |

## 3. Edge Styling Semantics
Use consistent line styles so readers distinguish execution models at a glance:
- **Solid arrow (`-->`)**: Synchronous request/response path (caller blocks waiting for result).
- **Dotted arrow (`-.->`)**: Asynchronous event, webhook callback, background job, or fallback/DLQ path.
- **Thick arrow (`==>`)**: High-throughput primary data stream or write-critical hot path.

## 4. Visual Readability Audit Checklist
- [ ] Flow direction is consistent (`TB` for layered stacks, `LR` for pipelines) with minimal backward crossing arrows.
- [ ] Every external network boundary (Internet -> Edge -> Internal VPC -> Third-Party) is wrapped in a named `subgraph`.
- [ ] Every node label is `<= 4` words per line (use `<br/>` for secondary tech tag like `"Worker Pool<br/>(Go / SQS)"`).
- [ ] Sequence diagrams use `autonumber` when steps exceed 6 so prose can cite `Step 4` directly.
- [ ] All blocks (`subgraph`, `alt`, `loop`, `opt`, `par`) have exact matching `end` keywords.
- [ ] Verified with `node cli/verify.mjs` returning exit code `0`.
