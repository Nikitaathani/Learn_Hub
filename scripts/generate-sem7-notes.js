const { generateSemesterPdfs } = require('./pdf-note-builder');

const UNITS = [
  // ================= BDA =================
  {
    subjectCode: 'BDA',
    subjectName: 'Big Data Analytics',
    filename: '01-hadoop-hdfs-and-big-data-foundations.pdf',
    unit: 'Unit 1: Big Data 5Vs, Commodity Clusters, HDFS Architecture, and Fault Tolerance',
    title: 'Big Data Foundations and HDFS',
    syllabusNote: 'Covers 5Vs, HDFS NameNode/DataNode blocks, replication placement, and rack awareness. Check against your syllabus.',
    concepts: [
      {
        heading: '1. The 5Vs of Big Data and Scale-Out Design',
        body: 'Big data systems handle Volume (TB to PB), Velocity (real-time streams), Variety (structured tables, JSON, logs, images), Veracity (noise/duplicates), and Value. Rather than buying an expensive single supercomputer (scale-up), distributed frameworks distribute storage and compute over commodity servers (scale-out) moving computation cleanly TO where data resides.'
      },
      {
        heading: '2. HDFS Architecture: NameNode vs DataNodes',
        body: 'HDFS follows write-once, read-many semantics optimized for huge sequential streaming scans. A central NameNode manages namespace directories and file-to-block mappings in RAM (backed by FsImage + EditLog), while DataNodes store raw 128 MB fixed chunks on local disks and report periodic block heartbeats.'
      },
      {
        heading: '3. Block Replication and Rack Awareness',
        body: 'By default HDFS replicates every 128 MB block 3 times across DataNodes: Replica 1 sits locally (or on a random rack), Replica 2 sits on a DIFFERENT rack (surviving top-of-rack switch outages), and Replica 3 sits on another node inside that second rack (avoiding excessive cross-core bandwidth).'
      },
      {
        heading: '4. High Availability and Small Files Problem',
        body: 'NameNode keeps metadata per file and block (~150 bytes each) in memory. Storing millions of tiny 1 KB files exhausts NameNode RAM while wasting cluster throughput; combine small records into SequenceFiles, Avro, or columnar Parquet/ORC files.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Calculate blocks and total raw storage consumed for a 600 MB dataset under 128 MB blocks and replication = 3.',
        steps: [
          'Step 1: Divide 600 MB into 128 MB blocks: 4 full blocks (512 MB) + 1 partial trailing block (88 MB) = 5 logical blocks.',
          'Step 2: Multiply by replication factor 3 -> 15 physical blocks taking 600 * 3 = 1800 MB total raw disk (note partial last block only allocates actual 88 MB, not full 128 MB).'
        ]
      },
      {
        problem: 'Example 2: Trace HDFS file read flow so NameNode never becomes a data transfer bottleneck.',
        steps: [
          'Step 1: Client asks NameNode ONLY for block locations (ordered closest rack-first).',
          'Step 2: Client opens direct TCP streams to the closest DataNodes in parallel, keeping bulk GB payloads completely off the NameNode!'
        ]
      }
    ],
    summary: [
      'Large 128 MB HDFS blocks amortize disk seek latency over long sequential transfers.',
      'Rack awareness balances fault tolerance against cross-rack network bottlenecks.',
      'HA clusters pair Active + Standby NameNodes sharing an EditLog Quorum Journal.',
      'Columnar Parquet/ORC storage skips irrelevant columns and compresses repeated values sharply.',
      'HDFS is poorly suited for random low-latency byte overwrites or thousands of sub-millisecond reads.'
    ],
    questions: [
      '1. Why does HDFS prefer 128 MB blocks instead of standard 4 KB OS filesystem blocks?',
      '2. Explain the Small Files Problem and two practical formats that mitigate it.',
      '3. Trace HDFS write pipelining across three DataNodes when writing block B1.',
      '4. What role does ZooKeeper play during automatic NameNode failover?',
      '5. Why does columnar Parquet speed up SELECT SUM(score) FROM grades by 10x over row-oriented CSV?'
    ]
  },
  {
    subjectCode: 'BDA',
    subjectName: 'Big Data Analytics',
    filename: '02-mapreduce-and-yarn-execution.pdf',
    unit: 'Unit 2: MapReduce Programming Model, Shuffle/Sort, Combiners, and YARN',
    title: 'MapReduce and YARN Resource Management',
    syllabusNote: 'Covers Map/Reduce key-value flow, Partitioner/Combiner, YARN ResourceManager/NodeManager, and skew. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Map, Shuffle-and-Sort, and Reduce Phases',
        body: 'MapReduce processes massive datasets as <key, value> transformations: map(k1, v1) emits intermediate pairs; the framework partitions by key hash, sorts locally, transfers across network to Reducers (Shuffle); and reduce(k2, list<v2>) aggregates per distinct key.'
      },
      {
        heading: '2. Combiners and Custom Partitioners',
        body: 'A Combiner acts as a local mini-reducer inside each Mapper node before network shuffle (valid ONLY for associative, commutative reductions like SUM or COUNT, NEVER average directly!). Custom Partitioners group keys across Reduce tasks evenly to avoid hot stragglers.'
      },
      {
        heading: '3. YARN Resource Architecture',
        body: 'YARN decouples resource scheduling cleanly from processing engines: cluster-wide ResourceManager grants NodeManager memory/vCore Containers, while a per-job ApplicationMaster coordinates task retries and speculative execution across allocated containers.'
      },
      {
        heading: '4. Limitations of Disk-Heavy MapReduce',
        body: 'Every iterative MapReduce job flushes intermediate results out to replicated HDFS disk between stages, making multi-pass ML optimization and interactive SQL far slower than in-memory DAG engines.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Why does applying a Combiner directly to MEAN(values) produce the wrong final average?',
        steps: [
          'Step 1: Mapper 1 averages [10, 20] -> 15; Mapper 2 averages [30] -> 30.',
          'Step 2: Reducer averages (15 + 30)/2 = 22.5, whereas true average is (10+20+30)/3 = 20!',
          'Step 3: Fix by emitting (sum, count) pairs in Combiner and dividing sum / totalCount ONLY in final Reducer.'
        ],
        code: '// Safe combiner pattern for Average\nmap(row) -> emit(key, (val, 1))\ncombine/reduce(key, pairs) -> emit(key, (sum(s), sum(c)))'
      },
      {
        problem: 'Example 2: Explain speculative execution when one NodeManager runs slowly due to failing disk.',
        steps: [
          'Step 1: ApplicationMaster sees Task #47 lagging far behind peers at 98% job completion.',
          'Step 2: It launches a duplicate backup Task #47 on another free node and accepts whichever completes first.'
        ]
      }
    ],
    summary: [
      'Move compute to data by scheduling Map containers directly onto hosts holding HDFS splits.',
      'Shuffle phase sorting guarantees each Reducer sees keys grouped in sorted ascending order.',
      'Hot keys (data skew) force one Reducer to stall; salt skewed keys across sub-buckets first.',
      'YARN allows MapReduce, Spark, and Flink workloads to share one physical cluster safely.',
      'Combine associative + commutative partial sums locally to slash network shuffle traffic.'
    ],
    questions: [
      '1. Trace WordCount Map -> Combiner -> Partitioner -> Sort -> Reduce on two short lines of text.',
      '2. Design a MapReduce join (Reduce-side join vs Map-side broadcast join) for Users and Clicks.',
      '3. Differentiate YARN ResourceManager, NodeManager, Container, and ApplicationMaster.',
      '4. Why must reducers wait for ALL mappers to finish before completing reduce() calls?',
      '5. How does key salting eliminate single-reducer memory bottlenecks on skewed datasets?'
    ]
  },
  {
    subjectCode: 'BDA',
    subjectName: 'Big Data Analytics',
    filename: '03-apache-spark-and-dataframes.pdf',
    unit: 'Unit 3: Resilient Distributed Datasets (RDDs), DAGs, Lazy Evaluation, and Spark SQL',
    title: 'Apache Spark and In-Memory Analytics',
    syllabusNote: 'Covers RDD transformations vs actions, narrow vs wide dependencies, Catalyst optimizer, and partitioning. Check against your syllabus.',
    concepts: [
      {
        heading: '1. RDDs, Lineage, and Lazy Evaluation',
        body: 'Spark models immutable partitioned collections called RDDs. Transformations (map, filter, flatMap) execute LAZILY, building a logical Directed Acyclic Graph (DAG) of lineage instead of running immediately; execution triggers ONLY when an Action (count, collect, write) requests final output.'
      },
      {
        heading: '2. Narrow vs Wide Dependencies (Stage Boundaries)',
        body: 'Narrow dependencies (map, filter) compute each child partition purely from one parent partition inside memory pipelines with zero network copy. Wide dependencies (groupByKey, join, repartition) shuffle records across partitions over the network, splitting the DAG into sequential Stages.'
      },
      {
        heading: '3. Spark DataFrames and Catalyst Optimizer',
        body: 'Structured DataFrames expose typed schema columns so Catalyst performs automatic query optimization: predicate pushdown (filtering Parquet chunks on disk!), projection pruning, and join reordering, running much faster than untyped Python/JVM RDD lambdas.'
      },
      {
        heading: '4. Caching, Broadcast Joins, and Performance',
        body: 'Calling .cache() / .persist() keeps heavily reused training datasets pinned across executor RAM. Small lookup tables fit cleanly via broadcast joins, replicating the small table to every executor instead of shuffling billions of fact rows!',
        code: '// Prefer reduceByKey over groupByKey to push partial aggregation pre-shuffle\ncounts = words.map(w => (w, 1)).reduceByKey((a, b) => a + b)'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Why does reduceByKey beat groupByKey().mapValues(sum) dramatically at scale?',
        steps: [
          'Step 1: groupByKey ships EVERY raw value over the network, frequently throwing OutOfMemory errors on skewed keys.',
          'Step 2: reduceByKey combines values locally per partition first, shipping at most one partial count per key per partition!'
        ]
      },
      {
        problem: 'Example 2: How does Spark recover a lost executor partition without writing intermediate checkpoints to HDFS?',
        steps: [
          'Step 1: Every RDD records its deterministic Lineage DAG back to reliable HDFS input splits.',
          'Step 2: Spark replays ONLY the failed partition lineage branch on a healthy worker cleanly.'
        ]
      }
    ],
    summary: [
      'Lazy evaluation lets Spark fuse consecutive filter+map calls into a single pass without storing temporary arrays.',
      'Avoid calling .collect() on huge datasets because pulling gigabytes to one Driver crashes its heap.',
      'Prefer DataFrames/Spark SQL over raw RDDs to exploit Catalyst optimization and Tungsten off-heap memory.',
      'Shuffle boundaries define DAG Stages; wide transformations are primary performance bottlenecks.',
      'Use coalesce(k) to shrink partitions without a full network shuffle.'
    ],
    questions: [
      '1. Contrast Transformations (narrow vs wide) against Actions in Apache Spark.',
      '2. Trace how Catalyst predicate pushdown skips Parquet row groups during filtered reads.',
      '3. Explain when Spark Broadcast Hash Join prevents massive network shuffles.',
      '4. Differentiate repartition() vs coalesce() when writing final compacted output files.',
      '5. Why does iterative Logistic Regression run ~10-50x faster in Spark than classic Hadoop MapReduce?'
    ]
  },
  {
    subjectCode: 'BDA',
    subjectName: 'Big Data Analytics',
    filename: '04-nosql-streaming-and-cap-theorem.pdf',
    unit: 'Unit 4: NoSQL Families, CAP/PACELC Theorems, Event Time, and Streaming Pipelines',
    title: 'NoSQL Systems and Stream Processing',
    syllabusNote: 'Covers Key-Value/Document/Column/Graph stores, CAP/PACELC, LSM-trees, and Spark/Flink streaming windows. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Four NoSQL Data Models',
        body: 'Key-Value (Redis/DynamoDB: O(1) session/cache lookups), Document (MongoDB: flexible nested JSON entities), Wide-Column (Cassandra/HBase: time-series & write-heavy sparse tables backed by append-only LSM-trees), and Graph (Neo4j: multi-hop friend/fraud traversals).'
      },
      {
        heading: '2. CAP Theorem and PACELC Extension',
        body: 'During a network Partition (P), distributed stores must trade Consistency (every read sees latest write) against Availability (every non-failing node answers). PACELC adds: Else (when network is healthy), systems still trade Latency vs Consistency.'
      },
      {
        heading: '3. Event-Driven Streaming: Processing Time vs Event Time',
        body: 'Distributed message logs (Apache Kafka) buffer durable partitioned event streams decoupled from downstream consumers. Mobile sensors arrive late out of order; robust pipelines window metrics by EVENT TIME using Watermarks to balance late corrections against bounded state.'
      },
      {
        heading: '4. Windowing Strategies',
        body: 'Tumbling windows partition time into non-overlapping fixed slices (every 5m); Sliding windows overlap smoothly (every 1m across last 5m); Session windows close after inactivity gaps.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Why does Cassandra achieve blistering write throughput using LSM-Trees instead of B+ Trees?',
        steps: [
          'Step 1: B+ Tree writes seek randomly across disk leaf pages.',
          'Step 2: LSM-Trees append writes sequentially to a Commit Log + in-memory Memtable, flushing sorted immutable SSTables sequentially and compacting asynchronously!'
        ]
      },
      {
        problem: 'Example 2: Map Kafka topic partitions to consumer group parallelism.',
        steps: [
          'Step 1: Within one Consumer Group, EACH partition is assigned to AT MOST ONE consumer instance (preserving key order per partition).',
          'Step 2: Adding more consumers past partition count P leaves extra consumers idle until partition count grows.'
        ]
      }
    ],
    summary: [
      'NoSQL trades strict cross-table joins and multi-node ACID for horizontal write/scale partitioning.',
      'CP systems refuse writes during partitions to keep state linearizable; AP systems allow divergent reads/writes and merge later.',
      'Bloom filters inside LSM-Tree SSTables skip disk reads fast on nonexistent keys.',
      'Always partition Kafka topics on an entity key (userId/sensorId) when strict ordering per entity matters.',
      'Exactly-once stream semantics require idempotent sinks or two-phase transactional offsets.'
    ],
    questions: [
      '1. Pick SQL vs Document vs Wide-Column vs Graph for (a) Banking ledger, (b) Telemetry logs, (c) Citation graph.',
      '2. Explain Brewer CAP theorem cleanly avoiding the common misconception "pick any 2 out of 3 even without partitions".',
      '3. Trace Tumbling vs Sliding vs Session windows on timestamped click events.',
      '4. How do Watermarks handle delayed mobile telemetry in Event-Time aggregations?',
      '5. Why do Read-heavy workloads pay slightly more read amplification in LSM-Tree databases unless compaction/caching runs?'
    ]
  },

  // ================= DS =================
  {
    subjectCode: 'DS',
    subjectName: 'Distributed Systems',
    filename: '01-clocks-time-and-global-snapshots.pdf',
    unit: 'Unit 1: Network Models, Physical vs Logical Clocks (Lamport/Vector), and Snapshots',
    title: 'Time, Logical Clocks, and Global State',
    syllabusNote: 'Covers clock drift/NTP, happens-before relation, Lamport timestamps, Vector Clocks, and Chandy-Lamport snapshots. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Asynchronous Systems and Clock Skew Limits',
        body: 'No shared global physical clock exists across servers: quartz oscillators drift slightly and NTP suffers unbounded network RTT uncertainty. Relying purely on wall-clock timestamps to order concurrent database writes causes silent lost updates!'
      },
      {
        heading: '2. Lamport Happens-Before (->) and Scalar Clocks',
        body: 'Event a -> b if same-process order, send -> receive across a message, or transitivity. Each node keeps counter L_i: increment on local event, attach to outgoing message, and upon receipt update L_j = max(L_j, t_msg) + 1. Crucially: a -> b implies L(a) < L(b), BUT L(a) < L(b) does NOT prove causality!'
      },
      {
        heading: '3. Vector Clocks (Exact Causality)',
        body: 'An N-node system tracks vector V_i[1..N]: increment V_i[i] locally and take element-wise max on receive. Then V(a) < V(b) IF AND ONLY IF a causally precedes b; incomparable vectors detect true concurrency cleanly!'
      },
      {
        heading: '4. Chandy-Lamport Distributed Snapshots',
        body: 'Captures consistent global cuts (never recording a message receipt without its corresponding send!) across FIFO channels using special MARKER control messages without halting distributed execution.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace Vector Clocks across P1, P2, P3: P1 local event -> sends m1 to P2 -> P3 does local event.',
        steps: [
          'Step 1: P1 local: [1,0,0]; P1 sends m1: [2,0,0].',
          'Step 2: P2 receives m1: element-wise max([0,0,0], [2,0,0]) + P2 bump = [2,1,0].',
          'Step 3: Meanwhile P3 independent event reads [0,0,1]. Compare [2,1,0] vs [0,0,1]: neither <= the other -> Concurrent!'
        ]
      },
      {
        problem: 'Example 2: Why is recording receive(m) without send(m) an inconsistent global cut?',
        steps: [
          'Step 1: An orphan message appears in the destination state with zero sender origin.',
          'Step 2: Chandy-Lamport flushes FIFO channels ahead of MARKER messages so channel queues record strictly in-flight messages.'
        ]
      }
    ],
    summary: [
      'Wall-clock timestamps can only compare events coarsely unless tight atomic/GPS bounds like Spanner TrueTime exist.',
      'Lamport clocks yield total tie-broken event ordering via (L_i, node_id), though unable to tell concurrency apart.',
      'Vector clocks capture exact causal partial order at the cost of O(N) metadata per message.',
      'Consistent snapshots never violate causal happens-before boundaries.',
      'Causal delivery buffers out-of-order broadcasts cleanly until missing causal predecessors arrive.'
    ],
    questions: [
      '1. Prove why Lamport clock satisfies a -> b => L(a) < L(b) and show a concrete concurrent counterexample.',
      '2. Trace Chandy-Lamport MARKER propagation across a 3-node bidirectional ring.',
      '3. How does Dynamo/Riak use Dotted Version Vectors to detect conflicting concurrent cart edits?',
      '4. Contrast Synchronous vs Partially Synchronous vs Asynchronous network timing assumptions.',
      '5. Why can NTP NOT synchronize servers perfectly down to nanoseconds over wide-area Internet hops?'
    ]
  },
  {
    subjectCode: 'DS',
    subjectName: 'Distributed Systems',
    filename: '02-consensus-raft-and-commit-protocols.pdf',
    unit: 'Unit 2: FLP Impossibility, Paxos/Raft Consensus, and Two-Phase Commit (2PC)',
    title: 'Distributed Consensus, Raft, and Atomic Commit',
    syllabusNote: 'Covers FLP impossibility, Raft leader election & log replication, and 2PC blocking limitations. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Consensus Problem and FLP Impossibility',
        body: 'Consensus forces non-faulty nodes to decide ONE identical proposed value (Agreement, Validity, Termination). Fischer-Lynch-Paterson (FLP) proved NO deterministic protocol guarantees liveness against even ONE unannounced crash in a purely asynchronous network; practical protocols guarantee SAFETY always and LIVENESS using randomized timeouts once networks stabilize.'
      },
      {
        heading: '2. Raft Consensus: Leader Election and Terms',
        body: 'Raft divides logical time into monotonically rising Terms. Each server sits in Follower, Candidate, or Leader state. Randomized election timeouts prevent split votes; winning a strict majority quorum (N/2 + 1) elects one unique Leader per term.'
      },
      {
        heading: '3. Raft Log Replication and Safety',
        body: 'Clients send writes to the Leader, who appends to its local log and replicates via AppendEntries RPCs. Once a strict majority acknowledges an entry from the current term, it becomes COMMITTED and applies safely to replicated state machines; stale leaders with shorter logs CANNOT win elections!'
      },
      {
        heading: '4. Two-Phase Commit (2PC) vs Consensus',
        body: '2PC executes atomic cross-shard transactions (Phase 1 Prepare vote -> Phase 2 Commit/Abort). Critically, 2PC is NOT fault-tolerant against coordinator crashes right after participants vote YES; participants block holding locks until the coordinator recovers (unlike majority Raft/Paxos).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Quorum sizes for 3-node vs 5-node Raft cluster under node crashes.',
        steps: [
          'Step 1: 3-node cluster needs majority 2 -> tolerates f = 1 crash (since 3 >= 2f + 1).',
          'Step 2: 5-node cluster needs majority 3 -> tolerates f = 2 crashes (allows taking 1 node down for maintenance while STILL surviving 1 surprise failure!).'
        ]
      },
      {
        problem: 'Example 2: Trace split-brain safety if an old partitioned Leader still tries serving writes.',
        steps: [
          'Step 1: Partitioned minority (1 or 2 out of 5) cannot collect 3 AppendEntries ACKs, so client writes NEVER commit there.',
          'Step 2: For Linearizable reads, leader either checks heartbeat quorum (ReadIndex) or holds valid majority leases.'
        ]
      }
    ],
    summary: [
      'Tolerating f crash failures requires at least 2f + 1 nodes; tolerating f Byzantine failures requires 3f + 1 nodes.',
      'Majority intersections guarantee any new election quorum shares at least one up-to-date voter.',
      'Randomized election timers quickly break candidate ties cleanly in Raft.',
      '2PC provides all-or-nothing atomicity across disjoint shards, whereas Raft replicates identical state logs.',
      'Saga patterns replace blocking multi-service 2PC over microservices using compensating transactions.'
    ],
    questions: [
      '1. Why does 4-node Raft only tolerate 1 crash failure, the same as 3-node Raft?',
      '2. Trace Raft PrevLogIndex and PrevLogTerm consistency checks repairing an out-of-sync follower log.',
      '3. Show the exact crash window in Two-Phase Commit where cohorts stall indefinitely waiting.',
      '4. Contrast Crash-Stop / Crash-Recovery fault models against Byzantine arbitrary faults.',
      '5. Why does a stale Raft leader reading its own state risk returning stale reads without ReadIndex/leases?'
    ]
  },
  {
    subjectCode: 'DS',
    subjectName: 'Distributed Systems',
    filename: '03-replication-quorums-and-sharding.pdf',
    unit: 'Unit 3: Consistency Models, Dynamo Quorums, Partitioning, and Consistent Hashing',
    title: 'Replication, Consistency Models, and Sharding',
    syllabusNote: 'Covers Linearizability vs Eventual Consistency, R + W > N quorums, and Consistent Hashing. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Strong vs Sequential vs Eventual Consistency',
        body: 'Linearizability (external consistency) guarantees every read returns the latest real-time write across clients as if one single copy existed. Sequential consistency preserves global program order without real-time wall constraints. Causal consistency orders dependent reads/writes. Eventual consistency merely promises replicas converge when writes cease.'
      },
      {
        heading: '2. Leaderless Quorums (R + W > N)',
        body: 'Leaderless stores (Dynamo/Cassandra) replicate to N nodes. Sending writes to W nodes and reading from R nodes ensures read/write overlap WHENEVER W + R > N, allowing clients to inspect version numbers and pick the latest value (plus read repair).'
      },
      {
        heading: '3. Data Sharding (Partitioning) Strategies',
        body: 'Range partitioning stores contiguous sorted keys together (fast range scans, risks time-series write hotspots). Hash partitioning hashes keys uniformly across buckets, eliminating sequential write hotspots at the cost of scatter-gather range queries.'
      },
      {
        heading: '4. Consistent Hashing and Virtual Nodes',
        body: 'Naive hash(key) % N reshuffles almost EVERY key when server count N changes! Consistent hashing maps both nodes and keys onto a [0..2^32-1] ring; adding/removing one node moves ONLY ~1/N keys cleanly. Assigning multiple virtual nodes (vnodes) per physical host keeps key distribution balanced.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Choose R and W for N = 5 tuned for fast low-latency reads while ensuring quorum overlap.',
        steps: [
          'Step 1: Rule requires R + W > 5 (so R + W >= 6).',
          'Step 2: Pick R = 2 (fast reads waiting on only 2 closest replicas!) and W = 4 (stronger write fanout), giving 2 + 4 = 6 > 5.'
        ]
      },
      {
        problem: 'Example 2: Calculate key migration percentage when adding a 5th node to a 4-node hash ring vs modulo hashing.',
        steps: [
          'Step 1: Naive hash(k) % 4 -> % 5 reassigns roughly 80% of all keys (massive cache stampede!).',
          'Step 2: Consistent hashing steals only ~1/5 = 20% of keys from clockwise neighbors.'
        ]
      }
    ],
    summary: [
      'Read-your-own-writes session guarantees let a user immediately see edits they just submitted even with async replicas.',
      'Sloppy quorums (hinted handoff) favor availability during outages though strict R+W>N overlap temporarily weakens.',
      'Last-Write-Wins (LWW) drops concurrent edits silently unless conflicts merge via CRDTs or Vector Clocks.',
      'Virtual nodes balance uneven hash ring gaps across heterogeneous server capacities.',
      'Avoid modulo key % N partitioning in stateful caches and distributed object stores.'
    ],
    questions: [
      '1. Give an example execution that is Sequentially Consistent yet violates Linearizability.',
      '2. Explain Anti-Entropy Merkle Tree sync between two out-of-date Dynamo replicas.',
      '3. Design a monotonic-counter or Grow-Only Set CRDT proving commutativity and idempotency.',
      '4. How do you mitigate hot celebrity partitions under hash sharding?',
      '5. Why does W + R > N alone NOT eliminate stale edge cases during concurrent overlapping writes?'
    ]
  },
  {
    subjectCode: 'DS',
    subjectName: 'Distributed Systems',
    filename: '04-coordination-gossip-and-fault-tolerance.pdf',
    unit: 'Unit 4: Gossip Membership, Coordinator Election, Distributed Locks, and Tail Latency',
    title: 'Coordination, Gossip, and Fault Tolerance',
    syllabusNote: 'Covers RPC semantics, failure detectors, Bully/Ring elections, fencing tokens, and hedged requests. Check against your syllabus.',
    concepts: [
      {
        heading: '1. RPC Failure Semantics (At-Most-Once, At-Least-Once)',
        body: 'Networks drop replies indistinguishably from dead servers. Retrying non-idempotent RPCs without tracking causes duplicate debits (At-Least-Once). Attaching client request UUIDs + deduplication caches lets servers enforce safe Exactly-Once / At-Most-Once side effects.'
      },
      {
        heading: '2. Gossip Membership and Failure Detection',
        body: 'In huge 1000-node clusters, all-to-all heartbeats choke O(N^2) traffic. Gossip (SWIM) periodically pings random peers, spreading membership updates exponentially fast in O(log N) rounds while verifying suspected dead hosts via indirect probes.'
      },
      {
        heading: '3. Distributed Mutual Exclusion and Fencing Tokens',
        body: 'Lease-based distributed locks (ZooKeeper/etcd) time out automatically if a lock holder crashes. Crucially, a paused JVM client waking from long Garbage Collection might STILL think its expired lease is valid! Issuing a strictly increasing Fencing Token number with every lock grant lets storage reject stale writes.'
      },
      {
        heading: '4. Tail Latency Amplification and Fault Isolation',
        body: 'When a single page fans out across 20 backend RPCs where each has 1% chance of slow 500ms tail latency, probability that at least ONE hop hits the tail rises to 1 - 0.99^20 ~ 18%! Hedged requests, load shedding, and bulkhead pools tame fan-out tail spikes.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace why Fencing Tokens stop paused-GC lock corruption.',
        steps: [
          'Step 1: Client 1 acquires Lease Token = 33, then freezes in 30-second GC pause; lease expires cleanly.',
          'Step 2: Client 2 acquires Lease Token = 34 and writes storage safely.',
          'Step 3: Client 1 wakes up and tries writing with stale Token = 33 -> Storage sees 33 < highest seen 34 and REJECTS it cleanly!'
        ]
      },
      {
        problem: 'Example 2: Calculate fan-out probability of hitting a 1-in-100 slow shard when querying 100 partitions in parallel.',
        steps: [
          'Step 1: Probability ALL 100 finish fast = (0.99)^100 ~ 0.366.',
          'Step 2: Probability user waits for at least 1 slow shard = 1 - 0.366 = 63.4%!'
        ]
      }
    ],
    summary: [
      'Prefer idempotent operations + deduplication keys whenever networks force RPC retries.',
      'Distributed locks require fencing tokens checked at the storage resource to guarantee true safety.',
      'Bully and Chang-Roberts Ring elect highest-ID coordinator cleanly among synchronous peers.',
      'ZooKeeper ephemeral sequential znodes eliminate polling storms (herd effect) during lock handoff.',
      'Bounded backoff + jitter prevents synchronized reconnect floods after regional blips.'
    ],
    questions: [
      '1. Trace Chang-Roberts Ring election across nodes [5, 12, 3, 19, 8] when node 5 notices failure.',
      '2. Why are ZooKeeper ephemeral sequential nodes immune to the Thundering Herd problem?',
      '3. Contrast Checkpoint-Restart vs Message Logging recovery in distributed clusters.',
      '4. Explain how Hedged Requests slash p99 tail latency with only small (~5%) extra server load.',
      '5. Why does "Exactly-Once Delivery" over raw asynchronous packets remain impossible without application state?'
    ]
  },

  // ================= DL =================
  {
    subjectCode: 'DL',
    subjectName: 'Deep Learning',
    filename: '01-mlps-backpropagation-and-optimizers.pdf',
    unit: 'Unit 1: Perceptrons, Activation Functions, Backpropagation Chain Rule, and Optimizers',
    title: 'Neural Networks, Backpropagation, and Optimizers',
    syllabusNote: 'Covers ReLU/GELU/Sigmoid, vanishing gradients, backprop Jacobian flow, and Adam/SGD+Momentum. Check against your syllabus.',
    concepts: [
      {
        heading: '1. From Perceptron to Multi-Layer Perceptrons (MLPs)',
        body: 'Single linear perceptrons cannot solve non-linearly separable tasks like XOR. Stacking hidden affine transforms (W*x + b) separated by non-linear Activation Functions builds universal function approximators.'
      },
      {
        heading: '2. Activation Functions and Vanishing Gradients',
        body: 'Sigmoid outputs saturate near 0 and 1 (max derivative 0.25!), shrinking gradients exponentially back through deep layers (Vanishing Gradients). ReLU max(0, x) keeps slope 1 for positive signals (clean sparse gradients), while LeakyReLU/GELU mitigate dead-ReLU neurons.'
      },
      {
        heading: '3. Backpropagation via Reverse-Mode Autodiff',
        body: 'Forward pass computes activations and caches local intermediates; Backward pass propagates loss sensitivity dL/dy backwards through chain-rule local gradients: dL/dW = (dL/dz) * x^T in one O(params) sweep.',
        code: '// 2-layer MLP forward & gradient flow idea\n// z1 = W1*x + b1; a1 = relu(z1); logits = W2*a1 + b2\n// Backprop multiplies upstream grad cleanly by relu\'(z1)'
      },
      {
        heading: '4. Weight Initialization and Adaptive Optimizers (Momentum, Adam)',
        body: 'Initializing all weights to 0 traps every hidden unit identically (symmetry bug!). Use He initialization for ReLU layers and Xavier/Glorot for tanh/sigmoid. Momentum smooths noisy gradient oscillations; Adam/AdamW combines Momentum (1st moment) with RMSProp adaptive per-parameter step scaling (2nd moment).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace backpropagation through scalar gate z = x * w + b, L = (z - y)^2 for x=2, w=3, b=1, target y=10.',
        steps: [
          'Step 1 (Forward): z = 2*3 + 1 = 7; L = (7 - 10)^2 = 9.',
          'Step 2 (Backward): dL/dz = 2*(7 - 10) = -6.',
          'Step 3: dL/dw = (dL/dz) * x = -6 * 2 = -12; dL/db = -6; dL/dx = -6 * 3 = -18.'
        ]
      },
      {
        problem: 'Example 2: Calculate trainable parameters in Dense(128 -> 64) followed by Dense(64 -> 10) with biases.',
        steps: [
          'Step 1: Layer 1: (128 * 64) + 64 = 8192 + 64 = 8256.',
          'Step 2: Layer 2: (64 * 10) + 10 = 640 + 10 = 650. Total = 8906 parameters.'
        ]
      }
    ],
    summary: [
      'Never stack pure linear layers without non-linear activations; stacked matrices collapse to one linear transform!',
      'Zero-initialize biases safely, but ALWAYS break weight symmetry with random scaled weights.',
      'Gradient clipping caps exploding gradient norms cleanly in deep sequential nets.',
      'AdamW decouples weight decay from adaptive gradient normalization, outperforming naive L2 in Adam.',
      'Use Softmax + CrossEntropy numerically stabilized with log-sum-exp subtraction.'
    ],
    questions: [
      '1. Why did XOR defeat single-layer Rosenblatt Perceptrons, and how does one 2-unit ReLU hidden layer solve it?',
      '2. Derive gradient of Softmax + Cross-Entropy showing dL/dz_i simplifies cleanly to (p_i - y_i).',
      '3. Explain "Dying ReLU" and how initialization/learning-rate or LeakyReLU/GELU prevent it.',
      '4. Contrast SGD+Momentum vs AdamW convergence behavior on generalization.',
      '5. Why does Xavier initialization variance scale as 1 / n_in whereas He uses 2 / n_in?'
    ]
  },
  {
    subjectCode: 'DL',
    subjectName: 'Deep Learning',
    filename: '02-convolutional-neural-networks-and-resnets.pdf',
    unit: 'Unit 2: Convolutions, Pooling, Receptive Fields, and Residual Connections (ResNets)',
    title: 'Convolutional Neural Networks and ResNets',
    syllabusNote: 'Covers kernel weight sharing, feature maps, pooling, VGG/ResNet skip connections, and BatchNorm. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Why CNNs Beat Dense MLPs on Images',
        body: 'Flattening a 224x224x3 photo into an MLP needs millions of first-layer weights while losing 2D spatial layout. CNNs apply small shared 3x3 filters locally across the entire canvas, exploiting Translation Equivariance and local spatial hierarchy (edges -> textures -> object parts).'
      },
      {
        heading: '2. Output Shapes, Stride, Padding, and Pooling',
        body: 'Convolving (H x W x C_in) with K filters of size (F x F x C_in) produces K output channels of spatial size floor((H - F + 2P)/S) + 1. MaxPooling downsamples spatial dimensions (2x2 stride 2 cuts map size by 75%) while expanding subsequent effective receptive fields.'
      },
      {
        heading: '3. Deep Degradation Problem and Residual Skip Connections (ResNet)',
        body: 'Surprisingly, plain 56-layer CNNs perform WORSE even on training accuracy than 20-layer nets due to optimization decay. ResNets fit residual delta F(x) added directly via identity shortcut y = F(x) + x, creating direct unobstructed gradient highways cleanly back to early layers!'
      },
      {
        heading: '4. 1x1 Bottleneck Convolutions and Data Augmentation',
        body: '1x1 convolutions mix channel dimensions linearly (compressing 256 -> 64 channels cheaply before 3x3 work). Random crops, horizontal flips, color jitter, and transfer learning (fine-tuning ImageNet backbones) prevent overfitting on small datasets.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute parameters vs output shape for Conv2D(in=3, out=32, kernel=3x3, stride=1, pad=1) on 64x64x3.',
        steps: [
          'Step 1: Output shape: (64 - 3 + 2)/1 + 1 = 64 -> 64x64x32.',
          'Step 2: Parameters = 32 filters * (3 * 3 * 3 weights + 1 bias) = 32 * 28 = 896 parameters total!'
        ]
      },
      {
        problem: 'Example 2: Compare parameters of one 5x5 conv (C=64->64) vs two stacked 3x3 convs having the SAME 5x5 receptive field.',
        steps: [
          'Step 1: Single 5x5: (5*5*64)*64 = 102,400 weights.',
          'Step 2: Two stacked 3x3: 2 * (3*3*64)*64 = 73,728 weights (~28% fewer params AND an extra ReLU nonlinearity!).'
        ]
      }
    ],
    summary: [
      'Parameter count of a Conv2D layer depends ONLY on kernel size and input/output channels, independent of image height/width!',
      'Stacking two 3x3 filters matches a 5x5 receptive field cheaper and deeper.',
      'Global Average Pooling replaces huge parameter-heavy final Dense flattening layers cleanly.',
      'Batch Normalization normalizes per-channel mini-batch activations (switch to running mean/var in eval() mode!).',
      'Skip connections allow gradients to flow cleanly across 100+ layers without collapsing.'
    ],
    questions: [
      '1. Calculate parameter reduction from replacing VGG-style Flatten->Dense(25088->4096) with Global Average Pooling.',
      '2. Explain depthwise separable convolutions (MobileNet) and compute their FLOP savings vs standard 3x3.',
      '3. Why must model.eval() run during validation/test inference when BatchNorm and Dropout are present?',
      '4. Trace gradient flow d(F(x) + x)/dx explaining why identity shortcuts halt vanishing gradients.',
      '5. How does Transfer Learning adapt a pretrained ResNet classifier cleanly to 5 custom campus categories?'
    ]
  },
  {
    subjectCode: 'DL',
    subjectName: 'Deep Learning',
    filename: '03-sequence-models-rnn-lstm-attention.pdf',
    unit: 'Unit 3: Recurrent Neural Networks, BPTT, LSTM/GRU Gates, and Seq2Seq Attention',
    title: 'Sequence Models: RNNs, LSTMs, and Attention',
    syllabusNote: 'Covers hidden-state recurrence, BPTT vanishing/exploding gradients, LSTM cell state gates, and Bahdanau/Luong attention. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Recurrent Neural Networks (RNNs) and BPTT',
        body: 'RNNs share one transition matrix across variable-length time steps h_t = tanh(W_hh h_(t-1) + W_xh x_t + b). Training unfolds across T steps (Backpropagation Through Time); repeated multiplication by W_hh causes gradients to vanish (<1 eigenvalues) or explode (>1 eigenvalues) over long contexts.'
      },
      {
        heading: '2. LSTM and GRU Gated Memory',
        body: 'Long Short-Term Memory (LSTM) networks preserve a clean additive Cell State highway C_t regulated by three sigmoid gates in [0,1]: Forget gate (what old info to drop), Input gate (what candidate write to merge), and Output gate (what fraction exposes to h_t). GRUs merge forget+input cleanly into 2 gates.'
      },
      {
        heading: '3. Encoder-Decoder Information Bottleneck',
        body: 'Basic Seq2Seq translation compresses an entire 50-word paragraph into ONE fixed-size final vector h_T, losing fine early details as sentences lengthen.'
      },
      {
        heading: '4. Additive and Multiplicative Attention',
        body: 'Instead of compressing into a single vector, Attention lets every Decoder step peek dynamically at ALL Encoder hidden states weighted by Softmax alignment scores, removing the bottleneck and providing interpretable word alignment heatmaps!'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace why Cell State addition C_t = f_t * C_(t-1) + i_t * C_tilde preserves memory far better than vanilla h_t = tanh(W*h_(t-1)).',
        steps: [
          'Step 1: Vanilla RNN multiplies W and squashes through tanh\' at EVERY step, shrinking long-range derivatives.',
          'Step 2: When Forget gate f_t stays near 1.0, gradient dC_t / dC_(t-1) = f_t ~ 1 travels backward cleanly across dozens of tokens like a skip connection.'
        ]
      },
      {
        problem: 'Example 2: Compare Teacher Forcing during training vs greedy/beam decoding at test time.',
        steps: [
          'Step 1: Training feeds known ground-truth word y_(t-1) into step t so early mistakes do not derail the rest of the sentence.',
          'Step 2: Test inference feeds the model\'s OWN sampled prediction; Beam Search (width k) keeps top-k active prefixes instead of greedy 1-best.'
        ]
      }
    ],
    summary: [
      'Always clip gradient norms (e.g., max_norm = 1.0 or 5.0) before stepping optimizers on RNN/LSTM models.',
      'Bidirectional RNNs read context forward AND backward cleanly (valid for non-causal text classification/NER, invalid for autoregressive generation).',
      'LSTMs reduce vanishing gradients over tens/hundreds of steps, though inherently sequential steps limit GPU parallelism.',
      'Packing variable-length batches requires masking out <PAD> tokens cleanly in loss and attention.',
      'Attention aligns Decoder queries dynamically with Encoder keys across the whole input.'
    ],
    questions: [
      '1. Why does LSTM forget gate bias often initialize positively (+1.0) at start of training?',
      '2. Compare LSTM vs GRU gate count, parameter count, and empirical speed.',
      '3. Compute Scaled Attention weights alpha = softmax([q.k1, q.k2, q.k3]) and resulting context vector.',
      '4. Explain why greedy decoding often misses globally higher-probability translations found by Beam Search.',
      '5. How does Bidirectional LSTM double hidden vector dimension before the classification head?'
    ]
  },
  {
    subjectCode: 'DL',
    subjectName: 'Deep Learning',
    filename: '04-transformers-regularization-and-generative.pdf',
    unit: 'Unit 4: Self-Attention Transformers, LayerNorm/Dropout, Autoencoders, and GAN/Diffusion',
    title: 'Transformers, Regularization, and Generative Models',
    syllabusNote: 'Covers Scaled Dot-Product Multi-Head Attention, Positional Encoding, Dropout/Weight Decay, VAEs, GANs, and Diffusion intro. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Transformer Multi-Head Self-Attention',
        body: 'Transformers drop recurrence completely, processing all N tokens in parallel via Attention(Q, K, V) = softmax((Q K^T) / sqrt(d_k)) * V. Dividing by sqrt(d_k) keeps dot-product variance near 1 so softmax never saturates into near-zero gradients. Multi-head splits attend jointly to syntax, coreference, and semantics.'
      },
      {
        heading: '2. Positional Encodings, Causal Masking, and LayerNorm',
        body: 'Because attention is permutation-equivariant, sinusoidal or learned/rotary positional encodings inject order information. Autoregressive decoders add an upper-triangular -infinity causal mask blocking future token peeking. LayerNorm stabilizes feature stats per single token independently of batch size!'
      },
      {
        heading: '3. Deep Regularization Techniques',
        body: 'Dropout randomly zeroes hidden activations with probability p during training (scaling by 1/(1-p)) to discourage brittle feature co-adaptation; Early Stopping halts before validation loss climbs; Label Smoothing softens hard 1/0 targets slightly against overconfidence.'
      },
      {
        heading: '4. Generative Modeling Landscape: VAE, GAN, Diffusion',
        body: 'Variational Autoencoders (VAEs) encode inputs into smooth Gaussian latent spaces using Reconstruction + KL Divergence loss. GANs pit Generator vs Discriminator in a minimax game (sharp samples, tricky mode collapse). Diffusion models iteratively learn to denoise Gaussian noise back into realistic signals cleanly.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Why does Self-Attention require O(N^2 * d) time/memory for sequence length N?',
        steps: [
          'Step 1: Every token Query (N tokens) scores pairwise against every token Key (N tokens), building an N x N attention matrix.',
          'Step 2: Doubling sequence length from 1000 to 2000 quadruples raw attention matrix memory!'
        ]
      },
      {
        problem: 'Example 2: Verify Inverted Dropout scaling at train vs test time.',
        steps: [
          'Step 1: Suppose p_drop = 0.2 (keep prob = 0.8). During training, surviving activations multiply by 1 / 0.8 = 1.25 so expected sum stays unchanged.',
          'Step 2: At inference, Dropout shuts off completely with zero runtime rescaling math needed!'
        ]
      }
    ],
    summary: [
      'Transformers trade quadratic O(N^2) attention cost for massive GPU training parallelism over sequential RNNs.',
      'Pre-Norm (LayerNorm BEFORE residual block) trains deep Transformers significantly more stably than Post-Norm.',
      'Transformers combine Multi-Head Attention (cross-token mixing) with position-wise FFNs (per-token feature mixing).',
      'Reparameterization trick z = mu + sigma * eps lets gradients backpropagate cleanly through stochastic VAE sampling.',
      'Diffusion achieves high sample diversity without adversarial discriminator instability.'
    ],
    questions: [
      '1. Derive why variance of dot product q . k of d_k unit-variance elements equals d_k, motivating 1/sqrt(d_k).',
      '2. Contrast BatchNorm (across batch axis) vs LayerNorm (across feature axis) on variable-length sequences.',
      '3. Draw the Encoder vs Decoder Transformer blocks showing Cross-Attention and Masked Self-Attention.',
      '4. Explain GAN mode collapse vs vanishing generator gradients intuitively.',
      '5. How does LoRA (Low-Rank Adaptation) fine-tune huge pretrained models updating <1% of weights?'
    ]
  },

  // ================= PE3 =================
  {
    subjectCode: 'PE3',
    subjectName: 'Professional Elective 3',
    filename: '01-reinforcement-learning-foundations.pdf',
    unit: 'Unit 1: Elective Scope Note, Bandits, Bellman Q-Learning, and Policy Gradients',
    title: 'Elective Foundations: Reinforcement Learning',
    syllabusNote: 'NOTE: Elective content depends on your chosen department course (covers popular Sem 7 electives: RL, Blockchain, HPC/GPU, and SRE). Check against your syllabus.',
    concepts: [
      {
        heading: '1. Elective Selection Scope Notice',
        body: 'Professional Elective 3 offerings vary across specializations (Reinforcement Learning, Blockchain/Web3, Parallel GPU Computing, or Advanced Cloud SRE). These four units provide self-contained study guides covering the core principles of those popular 7th-semester electives.'
      },
      {
        heading: '2. Multi-Armed Bandits: Exploration vs Exploitation',
        body: 'Before full sequential states, bandits highlight choosing actions to maximize cumulative reward cleanly via epsilon-greedy, Upper Confidence Bound (UCB picking uncertain high-potential arms), or Thompson Sampling.'
      },
      {
        heading: '3. Model-Free TD Learning: SARSA vs Q-Learning',
        body: 'Temporal Difference updates bootstrap estimates from single transitions without full episode waits. SARSA is on-policy (updates Q(s,a) using the NEXT action actually taken by policy); Q-Learning is off-policy (updates toward max_{a\'} Q(s\',a\'), learning optimal greedy Q* even under exploratory exploration!).'
      },
      {
        heading: '4. Deep Q-Networks (DQN) and Policy Gradients (REINFORCE)',
        body: 'Naive deep neural Q-learning diverges due to correlated frames and shifting targets; DQN stabilizes via Experience Replay Buffers and slow Target Networks. Policy gradient methods parameterize pi_theta(a|s) directly for continuous robotics actions.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Apply one Q-learning update with alpha=0.5, gamma=0.9 on transition s->s\', reward r=10, old Q(s,a)=4, and max Q(s\', a\')=8.',
        steps: [
          'Step 1: TD Target = r + gamma * max Q(s\', a\') = 10 + 0.9 * 8 = 17.2.',
          'Step 2: TD Error = 17.2 - 4 = +13.2.',
          'Step 3: Q_new(s, a) = 4 + 0.5 * 13.2 = 10.6.'
        ]
      },
      {
        problem: 'Example 2: Why does Cliff-Walking cause safe SARSA paths vs risky edge-hugging Q-Learning paths?',
        steps: [
          'Step 1: During epsilon-greedy exploration, random sidesteps occasionally drop off the cliff (-100).',
          'Step 2: On-policy SARSA prices its own exploratory slips into Q-values and steers safely away; off-policy Q-Learning computes optimal cliff-edge path assuming future greedy play.'
        ]
      }
    ],
    summary: [
      'Confirm your official Sem 7 Elective 3 syllabus title before prioritizing elective chapters.',
      'Bootstrapping updates predictions using downstream estimates without full Monte Carlo rollouts.',
      'Experience replay breaks temporal correlation across sequential frames during SGD.',
      'Actor-Critic merges a Policy network (Actor) with a low-variance Value baseline (Critic).',
      'Reward shaping must match true goals cleanly or agents exploit unintended loopholes ("reward hacking").'
    ],
    questions: [
      '1. Contrast Monte Carlo return updates vs TD(0) bootstrapped updates.',
      '2. Explain UCB formula Q(a) + c * sqrt(ln(t) / N(a)) intuitively.',
      '3. Why are Target Networks frozen periodically in Deep Q-Networks?',
      '4. When do continuous-control policy gradients outperform discrete action Q-tables?',
      '5. How does Advantage A(s, a) = Q(s, a) - V(s) cut variance in Actor-Critic training?'
    ]
  },
  {
    subjectCode: 'PE3',
    subjectName: 'Professional Elective 3',
    filename: '02-blockchain-and-distributed-ledgers.pdf',
    unit: 'Unit 2: Cryptographic Hash Chains, Merkle Trees, PoW/PoS, and Smart Contracts',
    title: 'Elective Foundations: Blockchain and Ledgers',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers core Distributed Ledger and Smart Contract concepts. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Append-Only Hash Pointers and Tamper Evidence',
        body: 'Each block embeds the cryptographic hash of the previous block header (prevHash). Modifying any historical transaction alters its block hash and breaks EVERY downstream link visibly across all full nodes.'
      },
      {
        heading: '2. Merkle Trees and Light-Client Verification',
        body: 'Transactions inside a block pair up into a binary hash tree whose single 32-byte Merkle Root sits in the block header. Simplified Payment Verification (SPV) light wallets verify inclusion of 1 transaction out of 4096 using ONLY 12 sibling hashes (O(log n))!'
      },
      {
        heading: '3. Permissionless Consensus: PoW vs PoS vs BFT',
        body: 'Proof-of-Work (Nakamoto consensus) secures open entry via Sybil-resistant computation puzzle nonces (high energy cost, probabilistic finality). Proof-of-Stake locks validator stake slashed on equivocation (low energy). Permissioned consortium ledgers use BFT finality protocols (PBFT/Tendermint).'
      },
      {
        heading: '4. Smart Contracts and Security Pitfalls',
        body: 'Deterministic bytecode programs run identically across validating nodes metered by execution Gas (halting infinite loops cleanly). Smart contract audits prevent integer bugs, unchecked external calls, and Reentrancy attacks cleanly via Checks-Effects-Interactions ordering!'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Verify Merkle Proof size for a block holding 1024 transactions.',
        steps: [
          'Step 1: Binary tree height = log_2(1024) = 10 levels.',
          'Step 2: Client needs only 10 sibling hashes (320 bytes!) instead of downloading all 1024 full transactions.'
        ]
      },
      {
        problem: 'Example 2: Prevent Reentrancy vulnerability during contract withdraw().',
        steps: [
          'Step 1: Unsafe order: send ETH BEFORE setting balances[msg.sender] = 0 -> attacker fallback calls withdraw() repeatedly before balance resets!',
          'Step 2: Checks-Effects-Interactions: verify balance -> update balances[msg.sender] = 0 FIRST -> transfer funds LAST (plus ReentrancyGuard).'
        ]
      }
    ],
    summary: [
      'A blockchain is a poor choice whenever a single trusted database suffices cleanly without multi-party trust boundaries.',
      'Public blockchains optimize censorship resistance and public verifiability at the expense of throughput vs centralized DBs.',
      'Never store private user data or plain PII directly onto immutable public blockchains.',
      'Always execute State updates BEFORE external contract transfers (Checks-Effects-Interactions).',
      'Layer-2 Rollups compress thousands of off-chain transactions cleanly onto L1 validity/fraud proofs.'
    ],
    questions: [
      '1. Contrast UTXO transaction accounting (Bitcoin) vs Account/Balance state model (Ethereum).',
      '2. Explain longest-chain (heaviest cumulative difficulty) fork resolution cleanly.',
      '3. Compare Public permissionless vs Private consortium blockchains for university credential verification.',
      '4. Why does execution Gas fee stop Turing-complete Halting denial-of-service on smart contracts?',
      '5. Draw a Merkle Inclusion Proof checking transaction T3 among [T1, T2, T3, T4].'
    ]
  },
  {
    subjectCode: 'PE3',
    subjectName: 'Professional Elective 3',
    filename: '03-parallel-hpc-openmp-and-cuda.pdf',
    unit: 'Unit 3: Shared-Memory OpenMP, Message-Passing MPI, and GPU CUDA Warps',
    title: 'Elective Foundations: High-Performance Parallel Computing',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers shared-memory OpenMP, MPI clusters, and GPU parallelism. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Data Parallelism vs Task Parallelism and Scaling Laws',
        body: 'Strong scaling measures speedup on a FIXED total problem size as cores grow (bounded tightly by Amdahl Law). Weak scaling grows problem size proportionally with cores (Gustafson Law), letting huge scientific grids scale smoothly to thousands of nodes.'
      },
      {
        heading: '2. OpenMP Shared-Memory Pragmas',
        body: 'Compiler directives (#pragma omp parallel for reduction(+:sum)) spawn thread teams across CPU cores easily, specifying private vs shared loop variables and reduction merges without data races.',
        code: 'double sum = 0.0;\n#pragma omp parallel for reduction(+:sum)\nfor (int i = 0; i < N; i++) { sum += a[i] * b[i]; }'
      },
      {
        heading: '3. Distributed-Memory MPI Clusters',
        body: 'Across multi-node clusters lacking shared RAM, MPI processes communicate explicitly via point-to-point MPI_Send/Recv and optimized collective trees (MPI_Bcast, MPI_Scatter, MPI_Gather, MPI_Allreduce).'
      },
      {
        heading: '4. GPU Architecture and CUDA Thread Hierarchy',
        body: 'GPUs devote vast silicon to parallel ALUs organized into Grids -> Thread Blocks -> Threads executing in 32-thread lockstep Warps. Coalesced adjacent DRAM loads and Shared Memory tiling accelerate matrix math massively; minimize warp divergence inside conditional if/else branches!'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Speed up tiled GPU Matrix Multiplication using On-Chip Shared Memory.',
        steps: [
          'Step 1: Naive kernel reads each matrix element N times from slow global HBM/GDDR.',
          'Step 2: Loading 16x16 or 32x32 tiles into ultra-fast on-chip Shared Memory reuses each fetched word across 16-32 multiply-adds, cutting global memory bandwidth pressure cleanly!'
        ]
      },
      {
        problem: 'Example 2: Spot a deadlock risk in naive paired MPI_Send calls.',
        steps: [
          'Step 1: Rank 0 calls blocking MPI_Send to Rank 1 BEFORE calling MPI_Recv; Rank 1 simultaneously calls blocking MPI_Send to Rank 0.',
          'Step 2: For big messages exceeding eager buffer thresholds, BOTH wait forever -> fix via ordered odd-even exchange or non-blocking MPI_Isend / MPI_Irecv!'
        ]
      }
    ],
    summary: [
      'Memory bandwidth and PCIe/network transfers bottleneck parallel kernels far more often than raw FLOP rates.',
      'OpenMP reduction clauses eliminate slow explicit mutex locking inside parallel loops.',
      'Avoid warp divergence across the 32 threads inside one CUDA warp.',
      'Coalesced global memory access merges consecutive threads reading adjacent 32-bit addresses into single memory bursts.',
      'Profile kernels before optimizing manually using Roofline bandwidth/compute bounds.'
    ],
    questions: [
      '1. Contrast Strong Scaling vs Weak Scaling with an atmospheric simulation example.',
      '2. Explain OpenMP static, dynamic, and guided loop schedules on uneven workloads.',
      '3. Why does PCIe CPU-to-GPU transfer overhead defeat small vector GPU acceleration?',
      '4. Draw Grid, Block, ThreadIdx, and Warp hierarchy in CUDA.',
      '5. How does tree-based MPI_Allreduce aggregate sums across P nodes in O(log P) steps?'
    ]
  },
  {
    subjectCode: 'PE3',
    subjectName: 'Professional Elective 3',
    filename: '04-cloud-native-sre-and-observability.pdf',
    unit: 'Unit 4: Site Reliability Engineering, Chaos Testing, Error Budgets, and Tracing',
    title: 'Elective Foundations: Cloud-Native SRE and Resilience',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers SRE practices, incident management, and telemetry instrumentation. Check against your syllabus.',
    concepts: [
      {
        heading: '1. SRE Principles: SLIs, SLOs, and Error Budgets',
        body: 'SRE treats operations as a software engineering problem. SLI measures concrete reliability (ratio of good <250ms HTTP responses); SLO sets the internal reliability target (e.g., 99.9%); Error Budget (0.1%) aligns Product velocity vs Stability cleanly: spend budget shipping features, freeze risky launches when exhausted!'
      },
      {
        heading: '2. Eliminating Toil Through Automation',
        body: 'Toil is manual, repetitive, interrupt-driven operational work lacking enduring value (hand-restarting crashed services or cleaning logs). SRE caps toil below 50% so engineers keep coding self-healing automation.'
      },
      {
        heading: '3. Distributed Tracing and OpenTelemetry',
        body: 'Propagating traceparent context headers (TraceID + SpanID) across HTTP/gRPC hops reconstructs end-to-end waterfall flamegraphs identifying WHICH slow microservice or SQL query blew the request latency budget.'
      },
      {
        heading: '4. Blameless Postmortems',
        body: 'After outages recover, teams write blameless postmortems dissecting root system conditions, alert gaps, timeline, and tracked action items rather than blaming individuals, so engineers surface hidden risks honestly.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute monthly error budget for 10,000,000 monthly requests under a 99.9% SLO.',
        steps: [
          'Step 1: Allowed failure rate = 1 - 0.999 = 0.001 (0.1%).',
          'Step 2: Error budget = 0.001 * 10,000,000 = 10,000 failed requests across the month.'
        ]
      },
      {
        problem: 'Example 2: Apply Load Shedding + Graceful Degradation during a 5x traffic spike.',
        steps: [
          'Step 1: Protect core login and PDF download paths by capping queue lengths and returning fast HTTP 503 for excess optional background search suggestions.',
          'Step 2: Serve stale-while-revalidate cached public home views instead of collapsing primary SQLite/Postgres DB.'
        ]
      }
    ],
    summary: [
      '100% uptime is rarely desirable; chasing the extra nine multiplies cost while freezing feature innovation.',
      'Golden Signals of monitoring: Latency, Traffic, Errors, and Saturation.',
      'Alert on urgent SLO burn-rate symptoms, NOT noisy vanity hardware spikes.',
      'Canary deploys validate new builds on 1-5% live traffic before global rollout.',
      'Blameless postmortems turn production incidents into durable engineering safeguards.'
    ],
    questions: [
      '1. List the Four Golden Signals and define concrete thresholds for an academic web portal.',
      '2. Why are symptom-based alerts ("5xx rate burning 2% error budget in 1h") better than paging on "CPU 82%"?',
      '3. Design a structured JSON log entry carrying requestId, latencyMs, route, and status without leaking passwords/tokens.',
      '4. Explain Graceful Degradation vs Retry Storms and how circuit breaking stops cascading collapses.',
      '5. Outline the key sections of an effective blameless incident postmortem.'
    ]
  },

  // ================= OE =================
  {
    subjectCode: 'OE',
    subjectName: 'Open Elective',
    filename: '01-operations-research-and-linear-programming.pdf',
    unit: 'Unit 1: Open Elective Scope Note, Linear Programming, Graphical & Simplex Basics',
    title: 'Open Elective: Operations Research and Linear Programming',
    syllabusNote: 'NOTE: Open Elective content depends on the interdisciplinary department course chosen. Covers widely offered OR/Economics/Law/Green electives. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Open Elective Scope Notice',
        body: 'Open Electives span courses outside the home CSE core (such as Operations Research, Engineering Economics, Intellectual Property Law, or Environmental Sustainability). These four units provide structured guides on common cross-disciplinary topics.'
      },
      {
        heading: '2. Formulating Linear Programming (LP) Models',
        body: 'Every LP defines Decision Variables (non-negative quantities x_1..x_n), a Linear Objective Function (maximize profit or minimize cost), and Linear Resource Constraints forming a convex feasible polytope.'
      },
      {
        heading: '3. Corner-Point Theorem and Graphical Solution',
        body: 'The Fundamental Theorem of LP guarantees that if a bounded optimal solution exists, at least one extreme vertex (corner point) of the feasible polygon achieves it! Two-variable LPs plot constraint lines cleanly and check corner evaluations.'
      },
      {
        heading: '4. Simplex, Slack Variables, and Duality',
        body: 'Adding non-negative slack variables converts inequalities (<=) into standard equalities. Simplex marches cleanly from corner to improving adjacent corner; every Primal maximization problem pairs with a Dual minimization sharing the identical optimal objective value.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Maximize Z = 40*x + 30*y subject to x + y <= 12, 2x + y <= 16, x >= 0, y >= 0.',
        steps: [
          'Step 1: Find feasible corner intersections: (0,0), (8,0) [from 2x<=16], (0,12) [from y<=12], and intersection of x+y=12 & 2x+y=16.',
          'Step 2: Subtract equations: x = 4, y = 8 -> corner (4, 8).',
          'Step 3: Evaluate Z: (0,0)->0; (8,0)->320; (0,12)->360; (4,8)->40*4 + 30*8 = 160 + 240 = 400. Optimal at (4, 8) with Z = 400!'
        ]
      },
      {
        problem: 'Example 2: Interpret Dual shadow price cleanly.',
        steps: [
          'Step 1: If shadow price for machine-hour constraint 2x + y <= 16 equals 10, relaxing capacity from 16 to 17 adds +10 directly to max profit.',
          'Step 2: Unbinding slack constraints (unused surplus capacity) always have shadow price = 0.'
        ]
      }
    ],
    summary: [
      'Confirm your registered Open Elective syllabus title before focusing study hours.',
      'Feasible regions of linear inequalities are always convex polygons/polyhedra.',
      'Shadow prices quantify marginal value of relaxing tight bottleneck constraints.',
      'Integer Programming restricts variables to whole integers (making problems NP-hard vs poly-time LP!).',
      'Sensitivity analysis reveals how far objective coefficients can shift without changing the optimal basis.'
    ],
    questions: [
      '1. Formulate a balanced Cloud Server Allocation problem (VM types A and B) as a standard LP.',
      '2. Solve graphically: Minimize C = 5x + 8y subject to x + 2y >= 8, 3x + 2y >= 12, x, y >= 0.',
      '3. Distinguish unbounded feasible regions from infeasible conflicting constraint sets.',
      '4. Explain why rounding continuous LP optimal values often produces suboptimal or infeasible integer answers.',
      '5. Write the Dual LP corresponding to Maximize 3x1 + 5x2 s.t. x1 <= 4, 2x2 <= 12, 3x1 + 2x2 <= 18.'
    ]
  },
  {
    subjectCode: 'OE',
    subjectName: 'Open Elective',
    filename: '02-engineering-economics-and-break-even.pdf',
    unit: 'Unit 2: Time Value of Money, NPV/IRR, Break-Even Analysis, and Project Budgeting',
    title: 'Open Elective: Engineering Economics Basics',
    syllabusNote: 'NOTE: Open Elective content depends on your chosen course. Covers core financial math used in tech management electives. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Time Value of Money and Compounding',
        body: 'Money available today earns returns immediately, making it worth more than equal future cash. Present Value PV = FV / (1 + r)^n discounts future receipts at discount rate r (cost of capital / inflation) across n periods.'
      },
      {
        heading: '2. Net Present Value (NPV) and Internal Rate of Return (IRR)',
        body: 'NPV sums all discounted future net cash flows minus initial investment outlay C_0: accept projects with NPV > 0. IRR is the breakeven discount rate driving NPV = 0; choose IRR exceeding company hurdle rate.'
      },
      {
        heading: '3. Fixed vs Variable Costs and Break-Even Point',
        body: 'Fixed Costs F (infrastructure base, core salaries) stay constant regardless of user volume; Variable Costs V per unit scale linearly. Contribution margin per unit = (Selling Price P - V); Break-Even volume Q_BE = F / (P - V).'
      },
      {
        heading: '4. Build vs Buy and TCO (Total Cost of Ownership)',
        body: 'Technical project budgets compare upfront licensing/dev fees cleanly against 3-5 year Total Cost of Ownership: cloud runtime, maintenance engineering hours, upgrade toil, and opportunity cost.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute Break-Even subscribers for a SaaS tool with Fixed Cost = 120,000, Monthly Price P = 50, Variable Support Cost V = 20.',
        steps: [
          'Step 1: Contribution margin per subscriber = P - V = 50 - 20 = 30.',
          'Step 2: Break-Even volume Q_BE = 120,000 / 30 = 4,000 active subscriber-months.'
        ]
      },
      {
        problem: 'Example 2: Calculate NPV of spending 10,000 today for 6,500 at Year 1 and 6,500 at Year 2 under r = 10%.',
        steps: [
          'Step 1: PV(Year 1) = 6,500 / 1.10 = 5,909.09.',
          'Step 2: PV(Year 2) = 6,500 / (1.10)^2 = 6,500 / 1.21 = 5,371.90.',
          'Step 3: NPV = (5,909.09 + 5,371.90) - 10,000 = +1,280.99 > 0 -> Financially viable!'
        ]
      }
    ],
    summary: [
      'NPV properly respects both project scale and time-value compounding better than raw payback period.',
      'Lowering fixed infrastructure commitments drops break-even risk early in startups.',
      'Depreciation shields non-cash asset wear cleanly in tax/accounting sheets without changing real cash flows except taxes.',
      'Always evaluate Total Cost of Ownership over multi-year maintenance rather than launch-day build cost alone.',
      'Sunk costs spent past point of no return should NOT warp rational forward decisions.'
    ],
    questions: [
      '1. Calculate FV after 4 years of 50,000 compounded annually at 8% vs quarterly at 8%.',
      '2. Explain why Payback Period alone can wrongly reject high-payoff R&D investments.',
      '3. Analyze Build-vs-Buy for an internal auth module using 3-year engineering TCO assumptions.',
      '4. Draw a Break-Even revenue vs total cost chart labeling profit and loss regions cleanly.',
      '5. Why can mutually exclusive projects show conflicting rankings under IRR vs NPV?'
    ]
  },
  {
    subjectCode: 'OE',
    subjectName: 'Open Elective',
    filename: '03-ipr-patents-and-open-source-licensing.pdf',
    unit: 'Unit 3: Intellectual Property (Patents, Copyrights, Trademarks) and OSS Licenses',
    title: 'Open Elective: IP Law and Open-Source Licensing',
    syllabusNote: 'NOTE: Open Elective content depends on your chosen course. Covers software IP protection and open-source licensing obligations. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Four Pillars of Intellectual Property',
        body: 'Copyright protects concrete creative expression (source code, articles, UI artwork) automatically upon creation. Patents protect novel, non-obvious, useful technical inventions for limited monopoly terms (~20 years) in exchange for public disclosure. Trademarks protect brand names/logos; Trade Secrets protect confidential algorithms/recipes via NDAs.'
      },
      {
        heading: '2. Copyright vs Patent Boundaries in Software',
        body: 'Copyright stops literal copying of source code yet does NOT block someone independently coding the exact same algorithm idea cleanly from scratch! Patents cover technical processes/systems, though pure mathematical formulas and abstract mental ideas alone are generally unpatentable.'
      },
      {
        heading: '3. Permissive vs Copyleft Open-Source Licenses',
        body: 'Permissive licenses (MIT, Apache-2.0, BSD) allow commercial closed-source reuse provided original copyright notices and disclaimers stay intact (Apache-2.0 adds explicit patent grant!). Strong Copyleft (GPLv3) mandates derivative combined distributions ALSO release source under GPL!'
      },
      {
        heading: '4. Attribution, Fair Use, and License Hygiene',
        body: 'Shipping third-party npm/PyPI dependencies creates legal notice obligations; teams track Software Bills of Materials (SBOMs) ensuring GPL/AGPL code does not accidentally conflict with proprietary distribution plans.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Choose an OSS license when sharing an educational library meant for maximum university and startup adoption vs strict openness.',
        steps: [
          'Step 1: Maximum adoption including proprietary apps (with explicit patent shield) -> Apache-2.0 or MIT.',
          'Step 2: Ensuring every public modification stays open to community -> GPLv3 (or AGPLv3 for hosted network SaaS).'
        ]
      },
      {
        problem: 'Example 2: Why can a student NOT paste MIT textbook diagrams or unlicensed snippets into published notes?',
        steps: [
          'Step 1: Copyright attaches automatically even without a (c) symbol unless an explicit open license grants copying rights.',
          'Step 2: Author original diagrams and explanations cleanly, keeping proper attribution on third-party permissive assets.'
        ]
      }
    ],
    summary: [
      'Copyright protects specific expression (exact code/text); Patents protect underlying functional inventions.',
      'Publicly posting a novel invention before filing a patent application can forfeit patent novelty rights.',
      'MIT and BSD require retaining license/copyright headers; Apache-2.0 also grants contributor patent rights.',
      'Copyleft licenses (GPL) enforce reciprocal source sharing when distributing combined binaries.',
      'Always audit transitive library licenses cleanly via SBOM checks before commercial releases.'
    ],
    questions: [
      '1. Compare Patents, Copyrights, Trademarks, and Trade Secrets across duration, public disclosure, and scope.',
      '2. Contrast MIT, Apache-2.0, LGPL, GPL, and AGPL obligations.',
      '3. Why did Coca-Cola keep its formula as a Trade Secret instead of patenting it?',
      '4. Explain Clean-Room Engineering used to reimplement compatible APIs legally without copying code.',
      '5. What risks arise when developers paste unvetted snippets into proprietary production builds?'
    ]
  },
  {
    subjectCode: 'OE',
    subjectName: 'Open Elective',
    filename: '04-green-computing-and-sustainability.pdf',
    unit: 'Unit 4: Data Center PUE, Carbon-Aware Computing, E-Waste, and Lifecycle Analysis',
    title: 'Open Elective: Sustainable and Green Computing',
    syllabusNote: 'NOTE: Open Elective content depends on your chosen course. Covers energy efficiency, PUE, embodied carbon, and e-waste. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Power Usage Effectiveness (PUE) and Cooling',
        body: 'Data center efficiency is measured by PUE = Total Facility Power / IT Equipment Power. Ideal PUE approaches 1.0 (zero cooling/conversion loss; legacy server closets exceed 2.0, hyperscalers reach ~1.1 via free air cooling, hot/cold aisle containment, and direct liquid cooling).'
      },
      {
        heading: '2. Operational vs Embodied Carbon',
        body: 'Operational emissions come from electricity burning during runtime; Embodied emissions come from mining rare earths, chip fab lithography, manufacturing, and shipping servers BEFORE boot! Extending hardware lifespans and raising server utilization via virtualization shrink embodied footprint sharply.'
      },
      {
        heading: '3. Energy-Proportional Software and Carbon-Aware Scheduling',
        body: 'Idle servers still burn 30-50% peak power, so consolidating low-load services onto fewer dense nodes saves huge energy. Batch ML training and builds can shift in time or cloud region to ride clean solar/wind grid hours.'
      },
      {
        heading: '4. E-Waste and Right-to-Repair Circularity',
        body: 'Short device upgrade cycles dump heavy metals (lead, cadmium, lithium) into landfills. Designing modular repairable laptops, refurbishing enterprise hardware cleanly, and certified material recycling close electronic loops.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute facility IT draw vs overhead cooling if Data Center pulls 1.8 MW total with PUE = 1.2.',
        steps: [
          'Step 1: PUE = Total / IT -> IT Power = 1.8 / 1.2 = 1.5 MW reaching actual servers/switches.',
          'Step 2: Non-IT cooling + UPS conversion overhead = 1.8 - 1.5 = 0.3 MW (300 kW).'
        ]
      },
      {
        problem: 'Example 2: Compare software optimization (replacing O(n^2) polling/compression with efficient C/Rust binary) vs hardware upgrade.',
        steps: [
          'Step 1: Algorithmic improvements reduce active CPU utilization and cluster count permanently across millions of runs.',
          'Step 2: Avoiding buying 10 new servers saves BOTH operational electricity AND 100% of their manufacturing embodied carbon!'
        ]
      }
    ],
    summary: [
      'PUE approaches 1.0 as cooling/power distribution losses shrink toward zero.',
      'Algorithmic efficiency and compact binary protocols directly save datacenter watts.',
      'Consolidating zombie idle VMs prevents paying baseline static server power for zero output.',
      'Embodied carbon often dominates short-lived client devices like phones and laptops.',
      'Carbon-aware batch workloads prioritize cleaner renewable grid regions and hours.'
    ],
    questions: [
      '1. Why does consolidating four 15%-busy physical servers onto one 60%-busy hypervisor slash electricity drastically?',
      '2. Explain Hot-Aisle / Cold-Aisle containment inside server rooms.',
      '3. Contrast operational carbon vs embodied carbon across a smartphone vs a 24/7 GPU training node.',
      '4. List three software choices that waste battery/datacenter energy silently (polling, bloat, uncached transfers).',
      '5. How does Extended Producer Responsibility (EPR) address electronic e-waste recycling?'
    ]
  }
];

generateSemesterPdfs(7, UNITS).catch((err) => {
  console.error('Failed to generate Semester 7 notes:', err);
  process.exit(1);
});
