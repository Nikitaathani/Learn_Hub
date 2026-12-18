const { generateSemesterPdfs } = require('./pdf-note-builder');

const UNITS = [
  // ================= DAA =================
  {
    subjectCode: 'DAA',
    subjectName: 'Design and Analysis of Algorithms',
    filename: '01-asymptotics-and-master-theorem.pdf',
    unit: 'Unit 1: Recurrences, Substitution, Recursion Trees, and Master Theorem',
    title: 'Asymptotics and Master Theorem',
    syllabusNote: 'Covers asymptotic bounds, substitution method, recursion trees, and Master Theorem cases. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Time-Space Tradeoffs and Tight Bounds',
        body: 'Algorithm efficiency tracks worst-case time T(n) and auxiliary space S(n) as input size n grows. Theta(g(n)) asserts both c1*g(n) <= T(n) <= c2*g(n) for n >= n0.'
      },
      {
        heading: '2. Solving Recurrences via Substitution and Recursion Trees',
        body: 'Substitution guesses a closed form and proves it by mathematical induction. A recursion tree sums work per level across depth d (typically log_b(n)) to distinguish root-heavy, balanced, and leaf-heavy costs.'
      },
      {
        heading: '3. Master Theorem for T(n) = a*T(n/b) + f(n)',
        body: 'For a >= 1, b > 1, compare f(n) against critical polynomial n^(log_b a): (Case 1) f(n) = O(n^(log_b a - eps)) gives Theta(n^(log_b a)); (Case 2) f(n) = Theta(n^(log_b a) * log^k n) gives Theta(n^(log_b a) * log^(k+1) n); (Case 3) f(n) = Omega(n^(log_b a + eps)) with regularity condition gives Theta(f(n)).'
      },
      {
        heading: '4. Amortized Analysis (Aggregate and Potential)',
        body: 'Even when an occasional dynamic-array resize costs O(n), doubling capacity yields O(1) amortized cost per append because total work over n pushes stays bounded by 3n.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Solve T(n) = 4*T(n/2) + n using the Master Theorem.',
        steps: [
          'Step 1: Identify a = 4, b = 2, f(n) = n. Compute critical exponent: log_2(4) = 2, so n^(log_2 4) = n^2.',
          'Step 2: Compare f(n) = n with n^2: n = O(n^(2 - 1)), satisfying Case 1 (eps = 1).',
          'Step 3: Conclude T(n) = Theta(n^2).'
        ]
      },
      {
        problem: 'Example 2: Solve T(n) = 2*T(n/2) + n*log(n).',
        steps: [
          'Step 1: a = 2, b = 2 -> n^(log_2 2) = n.',
          'Step 2: f(n) = n^1 * log^1(n), matching Case 2 with k = 1.',
          'Step 3: Conclude T(n) = Theta(n * log^2 n).'
        ]
      }
    ],
    summary: [
      'Master Theorem requires polynomial gap n^eps between f(n) and n^(log_b a) in Cases 1 and 3.',
      'Unequal splits like T(n) = T(n/3) + T(2n/3) + n are solved via recursion tree height log_(3/2)(n).',
      'Substitution guesses may fail unless a lower-order term is subtracted cleanly.',
      'Amortized O(1) bounds worst-case total cost across a sequence, distinct from probabilistic average-case.',
      'Decreasing constant work inside recursion matters little compared to lowering asymptotic branching factor a.'
    ],
    questions: [
      '1. Solve T(n) = 9*T(n/3) + n and T(n) = 3*T(n/2) + n^2 via the Master Theorem.',
      '2. Why does the standard Master Theorem NOT apply to T(n) = 2*T(n/2) + n / log(n)?',
      '3. Draw the recursion tree for T(n) = T(n-1) + n and prove T(n) = Theta(n^2).',
      '4. Perform potential-method amortized analysis on a binary counter incremented n times.',
      '5. Give two examples showing Case 3 of the Master Theorem needs the regularity condition.'
    ]
  },
  {
    subjectCode: 'DAA',
    subjectName: 'Design and Analysis of Algorithms',
    filename: '02-divide-conquer-and-greedy.pdf',
    unit: 'Unit 2: Divide and Conquer (Merge/Quick Sort, Strassen) and Greedy Algorithms',
    title: 'Divide and Conquer and Greedy Methods',
    syllabusNote: 'Covers MergeSort, QuickSort, Fractional Knapsack, Huffman coding, and MST algorithms. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Divide-and-Conquer Sorting and Recurrences',
        body: 'MergeSort guarantees O(n log n) worst-case time by splitting in half and merging sorted halves in O(n). QuickSort averages O(n log n) in-place via partitioning around a pivot, though naive sorted pivot selection degrades to O(n^2).',
        code: 'int partition(int a[], int l, int r) {\n  int pivot = a[r], i = l - 1;\n  for (int j = l; j < r; j++) {\n    if (a[j] <= pivot) { i++; int t = a[i]; a[i] = a[j]; a[j] = t; }\n  }\n  int t = a[i + 1]; a[i + 1] = a[r]; a[r] = t;\n  return i + 1;\n}'
      },
      {
        heading: '2. Greedy Choice Property and Optimal Substructure',
        body: 'A greedy algorithm commits to the locally best choice at each stage without reconsidering prior decisions. Greedy gives global optimality ONLY when both the greedy-choice property and optimal substructure hold.'
      },
      {
        heading: '3. Minimum Spanning Trees: Kruskal and Prim',
        body: 'Kruskal sorts all edges by weight O(E log E) and adds edges that do not form a cycle using Union-Find (Disjoint Set Union). Prim grows a single connected tree from a source using a min-priority queue.'
      },
      {
        heading: '4. Huffman Coding and Activity Selection',
        body: 'Activity selection sorts intervals by earliest finish time O(n log n). Huffman coding repeatedly merges the two lowest-frequency symbols in a min-heap to build an optimal prefix-free binary code.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Solve Fractional Knapsack (Capacity W = 50) for items (v=60, w=10), (v=100, w=20), (v=120, w=30).',
        steps: [
          'Step 1: Compute value-to-weight ratios: 60/10 = 6.0, 100/20 = 5.0, 120/30 = 4.0.',
          'Step 2: Take full Item 1 (w=10, remaining=40, v=60) and full Item 2 (w=20, remaining=20, v=160).',
          'Step 3: Take 20/30 = 2/3 fraction of Item 3 -> +80 value. Total maximum value = 240.'
        ]
      },
      {
        problem: 'Example 2: Trace Dijkstra shortest paths from source S with edges S->A(4), S->B(2), B->A(1), A->C(3), B->C(7).',
        steps: [
          'Step 1: Init dist = {S:0, A:inf, B:inf, C:inf}. Pop S -> relax A=4, B=2.',
          'Step 2: Pop min B(2) -> relax A via B: 2+1=3 < 4 (update A=3); relax C = 2+7 = 9.',
          'Step 3: Pop min A(3) -> relax C via A: 3+3=6 < 9 (update C=6). Final: S:0, B:2, A:3, C:6.'
        ]
      }
    ],
    summary: [
      'MergeSort is stable and O(n log n) worst-case; QuickSort is in-place with superior cache locality.',
      'Randomized or median-of-three pivot choice prevents adversarial O(n^2) QuickSort inputs.',
      'Greedy works for Fractional Knapsack (ratios), NOT for 0/1 Knapsack where whole items must fit.',
      'Kruskal suits sparse graphs with pre-sorted edges; Prim with binary heap runs in O((V + E) log V).',
      'Dijkstra requires non-negative edge weights; Bellman-Ford handles negative edges in O(V * E).'
    ],
    questions: [
      '1. Prove why earliest-finish-time greedy choice is always safe in Activity Selection.',
      '2. Why does Strassen matrix multiplication achieve O(n^2.81) instead of O(n^3)?',
      '3. Construct a 4-item counterexample proving highest value/weight greedy fails for 0/1 Knapsack.',
      '4. Build the Huffman prefix code for symbols A:5, B:9, C:12, D:13, E:16, F:45.',
      '5. How do path compression and union-by-rank speed up Disjoint Set Union in Kruskal algorithm?'
    ]
  },
  {
    subjectCode: 'DAA',
    subjectName: 'Design and Analysis of Algorithms',
    filename: '03-dynamic-programming.pdf',
    unit: 'Unit 3: Dynamic Programming, Memoization, and Classic Table Formulations',
    title: 'Dynamic Programming',
    syllabusNote: 'Covers overlapping subproblems, 0/1 Knapsack, LCS, Matrix Chain Multiplication, and Floyd-Warshall. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Overlapping Subproblems and Optimal Substructure',
        body: 'Unlike Divide and Conquer (disjoint subproblems), Dynamic Programming (DP) solves problems whose recursive tree recomputes identical subproblems repeatedly. DP caches subproblem answers via top-down memoization or bottom-up tabulation.'
      },
      {
        heading: '2. 0/1 Knapsack Recurrence',
        body: 'Given weights w[i], values v[i], and capacity W, state dp[i][c] represents max value using first i items within capacity c: dp[i][c] = dp[i-1][c] if w[i] > c, else max(dp[i-1][c], v[i] + dp[i-1][c - w[i]]). Time and space can drop to O(n*W) and O(W).',
        code: 'for (int i = 0; i < n; i++) {\n  for (int c = W; c >= w[i]; c--) {\n    dp[c] = Math.max(dp[c], v[i] + dp[c - w[i]]);\n  }\n}'
      },
      {
        heading: '3. Longest Common Subsequence (LCS)',
        body: 'For strings X[1..m] and Y[1..n]: if X[i] == Y[j], L[i][j] = 1 + L[i-1][j-1]; else L[i][j] = max(L[i-1][j], L[i][j-1]). Running time is O(m * n), and backtracking diagonal arrows recovers the sequence.'
      },
      {
        heading: '4. All-Pairs Shortest Paths (Floyd-Warshall)',
        body: 'Floyd-Warshall runs in O(V^3) updating shortest distance allowed through intermediate vertices {1..k}: dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j]). Negative cycles appear if any diagonal dist[i][i] turns < 0.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute LCS length of X = "ABCB" and Y = "BDCAB".',
        steps: [
          'Step 1: Fill 5 x 6 DP grid initialized to 0 in row 0 and col 0.',
          'Step 2: Match B (pos 2,1), C (pos 3,3), B (pos 4,5) incrementing diagonals.',
          'Step 3: Bottom-right entry L[4][5] = 3 (subsequence "BCB").'
        ]
      },
      {
        problem: 'Example 2: Minimum multiplications for matrix chain dimensions [10, 30, 5, 60] (A1:10x30, A2:30x5, A3:5x60).',
        steps: [
          'Step 1: Option ((A1*A2)*A3): 10*30*5 + 10*5*60 = 1500 + 3000 = 4500.',
          'Step 2: Option (A1*(A2*A3)): 30*5*60 + 10*30*60 = 9000 + 18000 = 27000.',
          'Step 3: Choose minimum cost 4500 with split k = 2.'
        ]
      }
    ],
    summary: [
      'Identify DP suitability by noticing overlapping subproblems and clean state transitions.',
      '1D Knapsack compression MUST loop capacity c downwards so each item is used at most once.',
      'Unbounded knapsack or coin change loops capacity upwards to allow item reuse.',
      'Bellman-Ford detects negative cycles reachable from source; Floyd-Warshall checks all pairs.',
      'Parenthesizing matrix chains alters multiplication operations drastically without changing the final matrix.'
    ],
    questions: [
      '1. Solve 0/1 Knapsack for W = 5, weights [2, 3, 4], values [3, 4, 5] showing the full DP table.',
      '2. Explain why the outer loop k MUST precede i and j in Floyd-Warshall.',
      '3. Formulate Coin Change (minimum coins for amount S) with state transition and base case.',
      '4. Compute Edit Distance (Levenshtein) between "KITTEN" and "SITTING".',
      '5. Why does 0/1 Knapsack in O(n*W) count as pseudo-polynomial rather than true polynomial time?'
    ]
  },
  {
    subjectCode: 'DAA',
    subjectName: 'Design and Analysis of Algorithms',
    filename: '04-backtracking-branch-bound-and-np.pdf',
    unit: 'Unit 4: Backtracking, Branch and Bound, P, NP, and NP-Completeness',
    title: 'Backtracking, Branch-and-Bound, and NP-Completeness',
    syllabusNote: 'Covers N-Queens, Subset Sum, Branch-and-Bound TSP, P vs NP, and reductions. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Backtracking and State-Space Pruning',
        body: 'Backtracking incrementally builds candidate solutions depth-first and abandons partial states (pruning) as soon as constraints fail. Classic problems include N-Queens, Graph Coloring, Hamiltonian Cycle, and Subset Sum.'
      },
      {
        heading: '2. Branch and Bound for Optimization',
        body: 'While backtracking seeks any feasible or valid solution via DFS, Branch and Bound solves optimization problems (like 0/1 Knapsack or TSP) by computing a relaxed optimistic bound at every node and pruning branches whose bound cannot beat the best incumbent solution.'
      },
      {
        heading: '3. Complexity Classes: P, NP, NP-Hard, NP-Complete',
        body: 'Class P contains decision problems solvable in polynomial time. Class NP contains decision problems whose YES certificates are verifiable in polynomial time. A problem X is NP-Hard if every NP problem reduces to X in polynomial time; X is NP-Complete if X is BOTH in NP and NP-Hard.'
      },
      {
        heading: '4. Polynomial Reductions and Approximation',
        body: 'To prove a new problem Y is NP-Complete: (1) show Y is in NP; (2) reduce a known NP-Complete problem X (such as 3-SAT, Clique, or Vertex Cover) to Y in polynomial time (X <=_p Y). Practical solvers handle NP-Hard instances using approximation or heuristics.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace 4-Queens backtracking placement starting at row 0, col 1.',
        steps: [
          'Step 1: Place Q0 at (0, 1). Row 1 cols 0,1,2 are attacked -> place Q1 at (1, 3).',
          'Step 2: Row 2 places Q2 safely at (2, 0). Row 3 places Q3 safely at (3, 2).',
          'Step 3: Valid solution vector [1, 3, 0, 2] found without exploring blocked subtrees.'
        ]
      },
      {
        problem: 'Example 2: Explain polynomial reduction direction to prove Y is NP-Complete.',
        steps: [
          'Step 1: Pick a KNOWN NP-Complete problem X (e.g., 3-SAT).',
          'Step 2: Construct a poly-time function f mapping any instance x of X to an instance f(x) of Y such that x is YES iff f(x) is YES.',
          'Step 3: Then any poly-time solver for Y would solve X too -> Y is at least as hard as X.'
        ]
      }
    ],
    summary: [
      'P is always a subset of NP (any problem solvable in poly-time is trivially verifiable in poly-time).',
      'Reduction goes FROM known-hard problem TO new problem (never backwards!).',
      'Decision vs optimization: "Does a tour of cost <= K exist?" sits in NP; finding minimum cost is NP-Hard.',
      '2-approximation for Vertex Cover repeatedly picks an uncovered edge and includes both endpoints.',
      'Backtracking beats brute-force empirically via early constraint pruning, though worst-case remains exponential.'
    ],
    questions: [
      '1. Draw the state-space search tree for Subset Sum on S = {3, 5, 6, 7} with target sum d = 15.',
      '2. Explain the difference between FIFO, LIFO, and Least-Cost Branch-and-Bound.',
      '3. State Cook-Levin theorem and why SAT was the founding NP-Complete problem.',
      '4. If a polynomial-time algorithm were found for Traveling Salesperson Decision, what would happen to P vs NP?',
      '5. Show why reducing Independent Set to Clique proves Clique is NP-Hard.'
    ]
  },

  // ================= DBMS =================
  {
    subjectCode: 'DBMS',
    subjectName: 'Database Management Systems',
    filename: '01-er-modeling-and-relational-algebra.pdf',
    unit: 'Unit 1: Database Architecture, ER Modeling, and Relational Algebra',
    title: 'ER Modeling and Relational Algebra',
    syllabusNote: 'Covers three-schema architecture, ER-to-table mapping, keys, and relational algebra operators. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Three-Schema Architecture and Data Independence',
        body: 'DBMS separates External views (user subsets), Conceptual schema (logical tables and constraints), and Internal physical storage (indexes, files). Logical independence shields user views from conceptual edits; physical independence shields logical tables from index/storage changes.'
      },
      {
        heading: '2. Entity-Relationship (ER) Modeling',
        body: 'Entities (strong with own key vs weak identified via owner entity and partial discriminator) link through relationships typed by cardinality (1:1, 1:N, M:N) and participation (total vs partial).'
      },
      {
        heading: '3. Keys: Superkey, Candidate Key, Primary Key, Foreign Key',
        body: 'A superkey uniquely identifies tuples. A candidate key is a minimal superkey (no redundant attributes). One candidate key becomes Primary Key; Foreign Key enforces referential integrity by matching a parent Primary Key or being NULL.'
      },
      {
        heading: '4. Relational Algebra Operators',
        body: 'Core operators include Select (sigma, filters rows), Project (pi, picks columns and removes duplicates), Cartesian Product (x), Union/Intersection/Set Difference (union-compatible), Natural Join (bowtie), and Rename (rho).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Map an M:N relationship ENROLLS(Student, Course, grade) into relational tables.',
        steps: [
          'Step 1: Keep tables Student(sid PK, name) and Course(cid PK, title).',
          'Step 2: M:N cannot live inside Student or Course without repeating groups -> create junction table Enrolls(sid FK, cid FK, grade, PRIMARY KEY(sid, cid)).'
        ]
      },
      {
        problem: 'Example 2: Write relational algebra to find names of students enrolled in course CS301.',
        steps: [
          'Step 1: Filter enrollment rows: sigma_(cid = "CS301")(Enrolls).',
          'Step 2: Natural join with Student on sid and project name: pi_name(Student bowtie sigma_(cid = "CS301")(Enrolls)).'
        ]
      }
    ],
    summary: [
      'A weak entity always has total participation in its identifying relationship.',
      'Every M:N ER relationship requires a separate associative table in SQL.',
      'Union-compatible sets require equal column count and matching attribute domains.',
      'Natural join equates all identically named attributes and eliminates duplicate join columns.',
      'Division operator (/) answers "for all" queries like students taking ALL core courses.'
    ],
    questions: [
      '1. Design an ER diagram for a University Library with Members, Books, Copies (weak entity), and Loans.',
      '2. Distinguish Candidate Key, Primary Key, Alternate Key, and Foreign Key with examples.',
      '3. Express Left Outer Join using basic relational algebra operators or theta-join.',
      '4. Explain ON DELETE CASCADE vs ON DELETE SET NULL for foreign keys.',
      '5. Convert a 1:1 relationship with total participation on one side into minimal relational tables.'
    ]
  },
  {
    subjectCode: 'DBMS',
    subjectName: 'Database Management Systems',
    filename: '02-sql-queries-joins-and-views.pdf',
    unit: 'Unit 2: SQL DDL, DML, Joins, Subqueries, Views, and Triggers',
    title: 'SQL Queries, Joins, and Constraints',
    syllabusNote: 'Covers DDL constraints, GROUP BY/HAVING, INNER/OUTER joins, correlated subqueries, and views. Check against your syllabus.',
    concepts: [
      {
        heading: '1. DDL Constraints and Three-Valued NULL Logic',
        body: 'SQL enforces NOT NULL, UNIQUE, CHECK, PRIMARY KEY, and FOREIGN KEY. Comparing anything with NULL (= NULL) yields UNKNOWN; ALWAYS filter nulls with IS NULL or IS NOT NULL.'
      },
      {
        heading: '2. Logical Execution Order and GROUP BY / HAVING',
        body: 'Although written SELECT -> FROM -> WHERE -> GROUP BY -> HAVING -> ORDER BY, SQL executes FROM/JOIN -> WHERE (row filter BEFORE grouping) -> GROUP BY -> Aggregates/HAVING (group filter AFTER grouping) -> SELECT -> ORDER BY -> LIMIT.'
      },
      {
        heading: '3. INNER vs LEFT / RIGHT / FULL OUTER JOIN',
        body: 'INNER JOIN outputs matching pairs only. LEFT OUTER JOIN keeps every left-table row, padding unmatched right attributes with NULL.',
        code: 'SELECT d.dept_name, COUNT(e.emp_id) AS headcount\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.id\nGROUP BY d.id, d.dept_name\nHAVING COUNT(e.emp_id) >= 5;'
      },
      {
        heading: '4. Views, Subqueries, and EXISTS',
        body: 'Correlated subqueries reference outer-query columns per row; EXISTS returns TRUE immediately when at least one matching inner tuple exists, ignoring NULL traps inside NOT IN.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Why does WHERE status NOT IN (SELECT status FROM archived) fail if one archived status is NULL?',
        steps: [
          'Step 1: x NOT IN (1, NULL) expands to x != 1 AND x != NULL.',
          'Step 2: x != NULL evaluates to UNKNOWN, making the whole AND expression UNKNOWN (0 rows returned!).',
          'Step 3: Fix by replacing with NOT EXISTS or filtering WHERE status IS NOT NULL inside the subquery.'
        ]
      },
      {
        problem: 'Example 2: Find employees earning more than their own department average salary.',
        steps: [
          'Step 1: Correlate inner subquery to e1.dept_id.',
          'Step 2: SELECT name, salary FROM employees e1 WHERE salary > (SELECT AVG(salary) FROM employees e2 WHERE e2.dept_id = e1.dept_id).'
        ]
      }
    ],
    summary: [
      'WHERE filters individual rows before grouping; HAVING filters aggregated groups.',
      'COUNT(*) counts all rows including nulls; COUNT(col) skips NULL values.',
      'Prefer NOT EXISTS over NOT IN whenever nullable columns can appear in subqueries.',
      'Parameterized queries (? placeholders) prevent SQL injection completely.',
      'Updatable views must map cleanly to a single base table without aggregates or GROUP BY.'
    ],
    questions: [
      '1. Write SQL to create tables Students and Enrollments with CHECK(semester BETWEEN 1 AND 8).',
      '2. Explain the difference between DELETE, TRUNCATE, and DROP.',
      '3. Find the second-highest distinct salary in an Employees table without relying on vendor extensions.',
      '4. Compare IN vs EXISTS performance and NULL semantics.',
      '5. When should a database designer use a BEFORE INSERT trigger vs a CHECK constraint?'
    ]
  },
  {
    subjectCode: 'DBMS',
    subjectName: 'Database Management Systems',
    filename: '03-normalization-and-functional-dependencies.pdf',
    unit: 'Unit 3: Functional Dependencies, Canonical Cover, and Normal Forms (1NF to BCNF)',
    title: 'Normalization and Functional Dependencies',
    syllabusNote: 'Covers Armstrong axioms, attribute closures, 1NF, 2NF, 3NF, BCNF, and lossless join decomposition. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Anomalies and Attribute Closure (X+)',
        body: 'Redundant schemas suffer Insertion, Deletion, and Update anomalies. A Functional Dependency X -> Y holds if equal X values force equal Y values. Computing attribute closure X+ applies Armstrong axioms repeatedly to test superkeys (X is a superkey iff X+ equals all attributes).'
      },
      {
        heading: '2. 1NF, 2NF, and 3NF',
        body: '1NF mandates atomic cell values (no multi-valued lists). 2NF (relevant for composite keys) eliminates PARTIAL dependencies (non-prime attribute depending on part of a candidate key). 3NF eliminates TRANSITIVE dependencies: every X -> A satisfies X is superkey OR A is a prime attribute (part of some candidate key).'
      },
      {
        heading: '3. Boyce-Codd Normal Form (BCNF)',
        body: 'BCNF strictly strengthens 3NF: for EVERY non-trivial functional dependency X -> Y, X MUST be a superkey. Always decompose without violating lossless join (intersection of decomposed tables must be a superkey of at least one half).'
      },
      {
        heading: '4. Dependency Preservation vs Lossless Join',
        body: 'Lossless join guarantees natural-joining decomposed tables produces zero spurious extra rows (MANDATORY!). BCNF always achieves lossless join, though occasionally a 3NF schema must be kept if strict BCNF sacrifices dependency preservation.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Find all candidate keys of R(A, B, C, D) given AB -> C, C -> D, D -> A.',
        steps: [
          'Step 1: B never appears on any RHS, so EVERY candidate key MUST contain B.',
          'Step 2: Test closures with B: (AB)+ = {A,B,C,D} (key!); (BC)+ = {B,C,D,A} (key!); (BD)+ = {B,D,A,C} (key!).',
          'Step 3: Candidate keys are AB, BC, and BD; prime attributes are {A, B, C, D}. Since A, B, C, D are ALL prime, R is already in 3NF!'
        ]
      },
      {
        problem: 'Example 2: Test Example 1 schema R(A,B,C,D) for BCNF.',
        steps: [
          'Step 1: Check FD C -> D: is C a superkey? C+ = {C, D, A} (missing B), so NO.',
          'Step 2: Therefore R violates BCNF even though it is in 3NF.'
        ]
      }
    ],
    summary: [
      'Attributes missing from ALL FD right-hand sides must belong to every candidate key.',
      'Lossless decomposition requires (R1 intersect R2) -> R1 OR (R1 intersect R2) -> R2.',
      '3NF always permits BOTH lossless join and dependency-preserving decomposition.',
      'BCNF eliminates ALL FD-driven redundancy; 4NF removes Multi-Valued Dependencies (MVDs).',
      'Always compute canonical (minimal) cover before applying 3NF synthesis.'
    ],
    questions: [
      '1. Define 1NF, 2NF, 3NF, and BCNF formally in terms of functional dependencies.',
      '2. Compute the canonical cover for {A -> BC, B -> C, A -> B, AB -> C}.',
      '3. Decompose R(A, B, C, D, E) with {AB -> C, C -> D, D -> E} into BCNF showing lossless join.',
      '4. Construct a concrete example of spurious tuples resulting from a lossy decomposition.',
      '5. Why are multi-valued attributes converted to separate tables during 1NF normalization?'
    ]
  },
  {
    subjectCode: 'DBMS',
    subjectName: 'Database Management Systems',
    filename: '04-transactions-concurrency-and-indexing.pdf',
    unit: 'Unit 4: ACID Properties, Serializability, 2PL, WAL Recovery, and B+ Trees',
    title: 'Transactions, Concurrency, and Indexing',
    syllabusNote: 'Covers ACID, conflict serializability, Strict 2PL, ARIES/WAL recovery, and B+ Tree indexing. Check against your syllabus.',
    concepts: [
      {
        heading: '1. ACID Transaction Properties',
        body: 'Atomicity (all-or-nothing via undo logging), Consistency (valid invariants before and after), Isolation (concurrent execution appears serial), and Durability (committed writes survive crashes via redo logs on non-volatile storage).'
      },
      {
        heading: '2. Conflict Serializability and Precedence Graphs',
        body: 'Two operations conflict if they belong to different transactions, access the same item, and at least one is a WRITE (RW, WR, WW). Draw directed edge Ti -> Tj when Ti performs a conflicting operation before Tj; the schedule is conflict-serializable iff the graph is acyclic.'
      },
      {
        heading: '3. Two-Phase Locking (2PL) and Strict 2PL',
        body: 'Basic 2PL has a growing phase (acquire locks only) and shrinking phase (release locks only). Strict 2PL holds all exclusive (X) locks until transaction commit or abort, preventing cascading rollbacks and dirty reads.'
      },
      {
        heading: '4. B+ Tree Indexing',
        body: 'Database indexes store balanced B+ Trees with high fan-out (hundreds of keys per disk page), keeping ALL record pointers in doubly-linked leaf nodes so both equality lookups and sorted range scans stay shallow (3-4 disk I/Os).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Test schedule r1(X), w1(X), r2(X), w2(Y), r1(Y) for conflict serializability.',
        steps: [
          'Step 1: Conflict on X: w1(X) before r2(X) adds edge T1 -> T2.',
          'Step 2: Conflict on Y: w2(Y) before r1(Y) adds edge T2 -> T1.',
          'Step 3: Graph contains cycle T1 -> T2 -> T1 -> NOT conflict-serializable.'
        ]
      },
      {
        problem: 'Example 2: Why Write-Ahead Logging (WAL) forces log records to disk BEFORE dirty data pages?',
        steps: [
          'Step 1: Suppose a dirty page reaches disk first and power fails before commit.',
          'Step 2: Without an undo log on disk, recovery has no old value to roll back the uncommitted edit!',
          'Step 3: WAL ensures undo records flush prior to page eviction and redo records flush prior to commit.'
        ]
      }
    ],
    summary: [
      'Acyclic precedence graph guarantees conflict serializability (topological sort gives equivalent serial order).',
      'Read-Uncommitted risks dirty reads; Repeatable-Read prevents non-repeatable reads; Serializable prevents phantoms.',
      'Timestamp ordering avoids deadlocks cleanly by aborting out-of-order accesses.',
      'Wait-for graphs detect lock deadlocks; wait-die / wound-wait prevent them preemptively.',
      'B+ Trees beat plain B-Trees for databases because leaf scans skip upper internal nodes.'
    ],
    questions: [
      '1. Check if r1(A), r2(B), w1(B), w2(A) is conflict-serializable and identify anomalies.',
      '2. Explain phantom reads and how index-range locking prevents them.',
      '3. Compare clustered primary indexes with secondary non-clustered indexes.',
      '4. Trace B+ Tree insertion with leaf split when node order p = 3 overflows.',
      '5. Why does Strict 2PL guarantee cascadeless schedules while basic 2PL does not?'
    ]
  },

  // ================= OS =================
  {
    subjectCode: 'OS',
    subjectName: 'Operating Systems',
    filename: '01-processes-threads-and-scheduling.pdf',
    unit: 'Unit 1: OS Architecture, Process States, Threads, and CPU Scheduling',
    title: 'Processes, Threads, and CPU Scheduling',
    syllabusNote: 'Covers syscalls, PCB, user vs kernel threads, and FCFS/SJF/SRTF/RR/Priority scheduling. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Dual-Mode Execution and System Calls',
        body: 'Hardware enforces User Mode vs Kernel Mode via a mode bit. Privileged instructions (I/O, halting CPU, editing page tables) trap into the kernel through system calls (fork, exec, read, open), protecting the OS from faulty user apps.'
      },
      {
        heading: '2. Processes, PCBs, and Context Switching',
        body: 'A Process Control Block (PCB) tracks PID, program counter, registers, open file descriptors, and memory maps. A context switch saves the running PCB state and loads the next PCB state, which is pure overhead while user instructions pause.'
      },
      {
        heading: '3. Multithreading Models',
        body: 'Threads within one process share code, heap, and open files while keeping private stacks and registers, making thread switching and IPC far cheaper than multi-process switches.'
      },
      {
        heading: '4. CPU Scheduling Algorithms',
        body: 'FCFS risks the convoy effect behind one long CPU burst. SJF / SRTF minimizes average waiting time (optimal, needs burst estimation). Round Robin uses time quantum q to guarantee fair interactive response; Priority scheduling avoids starvation via aging.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute average waiting time for P1(AT=0, BT=6), P2(AT=1, BT=3), P3(AT=2, BT=1) under non-preemptive SJF.',
        steps: [
          'Step 1: At t=0 only P1 is ready -> run P1 from [0..6].',
          'Step 2: At t=6 both P2(3) and P3(1) have arrived -> pick shorter P3 from [6..7], then P2 from [7..10].',
          'Step 3: Waiting times: P1 = 0 - 0 = 0; P3 = 6 - 2 = 4; P2 = 7 - 1 = 6. Average = (0 + 4 + 6) / 3 = 3.33 units.'
        ]
      },
      {
        problem: 'Example 2: Why does fork() followed by wait() behave differently in parent and child?',
        steps: [
          'Step 1: fork() clones the calling process and returns 0 to the child, >0 (child PID) to the parent.',
          'Step 2: Child inspects pid == 0 branch (often calling exec()), while parent invokes wait() to reap child exit status without leaving zombies.'
        ]
      }
    ],
    summary: [
      'Turnaround time = Completion - Arrival; Waiting time = Turnaround - Burst.',
      'Preemptive SRTF always achieves minimum possible average waiting time for a job set.',
      'Too small a Round Robin quantum inflates context-switch overhead; too large degrades to FCFS.',
      'Zombie processes already exited but await parent wait(); orphan processes are adopted by init/PID 1.',
      'Aging gradually boosts priority of waiting processes so starvation never happens.'
    ],
    questions: [
      '1. Draw Gantt charts and find avg waiting/turnaround for RR (q=2) on P1(0,5), P2(1,4), P3(2,2).',
      '2. Explain the differences between user-level threads (N:1) and kernel-level threads (1:1).',
      '3. What happens during a hardware trap/syscall transitioning from user space to kernel mode?',
      '4. Contrast Multi-Level Queue vs Multi-Level Feedback Queue (MLFQ) scheduling.',
      '5. How many total processes (including original) exist after calling fork(); fork(); fork();?'
    ]
  },
  {
    subjectCode: 'OS',
    subjectName: 'Operating Systems',
    filename: '02-synchronization-and-deadlocks.pdf',
    unit: 'Unit 2: Critical Sections, Semaphores, Classical Sync Problems, and Deadlocks',
    title: 'Synchronization, Semaphores, and Deadlocks',
    syllabusNote: 'Covers race conditions, Peterson solution, mutex/semaphores, Producer-Consumer, and Banker algorithm. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Critical Section Requirements',
        body: 'Concurrent shared-memory edits cause race conditions. Any critical-section protocol must satisfy three invariants: (1) Mutual Exclusion (at most one thread inside); (2) Progress (non-blocked decisions); (3) Bounded Waiting (no indefinite starvation).'
      },
      {
        heading: '2. Mutex Locks, Semaphores, and Monitors',
        body: 'Atomic hardware instructions (Test-and-Set, Compare-and-Swap) build spinlocks and mutexes. Counting semaphores track resource units using atomic wait()/P() and signal()/V(). Monitors bundle shared state, mutex, and condition variables inside language-safe scopes.'
      },
      {
        heading: '3. Four Coffman Conditions for Deadlock',
        body: 'Deadlock happens iff ALL four hold simultaneously: (1) Mutual Exclusion, (2) Hold and Wait, (3) No Preemption, and (4) Circular Wait. Breaking any single condition prevents deadlock structurally.'
      },
      {
        heading: '4. Safe-State Allocation and the Banker Algorithm',
        body: 'Avoidance inspects each request dynamically and grants it only if a safe execution sequence exists where every process can reach Max = Allocation + Need using Available plus released allocations.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace Bounded Buffer (Producer-Consumer) semaphore order to avoid deadlock.',
        steps: [
          'Step 1: Producer calls wait(empty) BEFORE wait(mutex); Consumer calls wait(full) BEFORE wait(mutex).',
          'Step 2: If Producer called wait(mutex) first while buffer was full, Consumer could never enter wait(mutex) to empty a slot -> instant deadlock!'
        ]
      },
      {
        problem: 'Example 2: Check safe state with Available = 3, P0(Alloc=2, Max=4 -> Need=2), P1(Alloc=2, Max=6 -> Need=4).',
        steps: [
          'Step 1: Compare Need against Available=3: P0 needs 2 <= 3 (run P0!).',
          'Step 2: P0 finishes and releases 2 -> Available = 3 + 2 = 5.',
          'Step 3: Now P1 needs 4 <= 5 (run P1!). Safe sequence <P0, P1> exists.'
        ]
      }
    ],
    summary: [
      'Always acquire condition/slot semaphores BEFORE mutual-exclusion mutex locks.',
      'Releasing a lock must NEVER be skipped on error paths; pair lock/release cleanly.',
      'Enforcing global lock acquisition ordering (lock A before lock B) breaks Circular Wait simply.',
      'Unsafe state does not guarantee immediate deadlock; it means deadlock CANNOT be ruled out safely.',
      'Priority inversion is solved by priority inheritance protocols.'
    ],
    questions: [
      '1. Write pseudocode for Readers-Writers using semaphores ensuring no writer waits indefinitely.',
      '2. Trace Dining Philosophers deadlock and show how picking asymmetric chopsticks fixes it.',
      '3. Run the full multi-resource Banker safety check for 4 processes and 3 resource types A, B, C.',
      '4. Explain why spinlocks make sense on short kernel multicore locks but waste CPU on uniprocessors.',
      '5. Distinguish between binary semaphore and a mutex with ownership rules.'
    ]
  },
  {
    subjectCode: 'OS',
    subjectName: 'Operating Systems',
    filename: '03-memory-management-and-paging.pdf',
    unit: 'Unit 3: Paging, TLBs, Virtual Memory, Page Replacement, and Thrashing',
    title: 'Memory Management, Paging, and Virtual Memory',
    syllabusNote: 'Covers contiguous allocation, paging/TLB, demand paging, FIFO/LRU/Optimal replacement, and thrashing. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Internal vs External Fragmentation',
        body: 'Variable-sized contiguous partitions cause external fragmentation (free memory scattered into tiny unusable gaps). Paging divides physical RAM into fixed frames and logical memory into same-sized pages, eliminating external fragmentation entirely.'
      },
      {
        heading: '2. Paging Address Translation and TLB',
        body: 'A virtual address splits into Page Number p and Offset d. Page Table maps p -> Frame f, yielding physical address (f * page_size + d). A fast hardware Translation Lookaside Buffer (TLB) caches recent p -> f translations to avoid doubling RAM latency.'
      },
      {
        heading: '3. Demand Paging and Page Faults',
        body: 'Pages load from disk lazily upon first access. When a page valid-invalid bit reads invalid, hardware traps a Page Fault; the OS locates the backing page on swap/disk, picks a victim frame if full, updates the page table, and restarts the instruction.'
      },
      {
        heading: '4. Page Replacement and Thrashing',
        body: 'FIFO suffers Belady anomaly (more frames causing MORE faults!). Optimal (MIN) replaces the page unused farthest in the future (benchmark only). LRU approximates Optimal using recency. Thrashing happens when active working sets exceed physical frames, burying CPU in constant paging.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute Effective Access Time (EAT) with 90% TLB hit rate, TLB = 10ns, RAM = 100ns.',
        steps: [
          'Step 1: On TLB hit: 10ns (TLB) + 100ns (data read) = 110ns.',
          'Step 2: On TLB miss: 10ns (TLB) + 100ns (page table) + 100ns (data read) = 210ns.',
          'Step 3: EAT = 0.90 * 110 + 0.10 * 210 = 99 + 21 = 120ns.'
        ]
      },
      {
        problem: 'Example 2: Count LRU page faults (3 frames) for reference string [7, 0, 1, 2, 0, 3, 0, 4].',
        steps: [
          'Step 1: 7(F:[7]), 0(F:[7,0]), 1(F:[7,0,1]) -> 3 misses.',
          'Step 2: 2 evicts LRU 7 -> [2,0,1] (F); 0 hits -> [2,1,0]; 3 evicts LRU 1 -> [2,3,0] (F); 0 hits -> [2,3,0]; 4 evicts LRU 2 -> [4,3,0] (F). Total = 6 faults.'
        ]
      }
    ],
    summary: [
      'Multilevel page tables and inverted page tables avoid huge contiguous page-table allocation.',
      'Fork uses Copy-on-Write (COW) so parent and child share read-only frames until either writes.',
      'Optimal and LRU are stack algorithms and are immune to Belady anomaly.',
      'Working-set models allocate frames proportionally to active locality to curb thrashing.',
      'Dirty bit cuts swap I/O in half by writing evicted clean pages zero times to disk.'
    ],
    questions: [
      '1. Calculate page table entry bits and two-level split for a 32-bit address, 4 KB pages, 4-byte PTEs.',
      '2. Show Belady anomaly explicitly using reference string 1,2,3,4,1,2,5,1,2,3,4,5 with 3 vs 4 FIFO frames.',
      '3. Compare Clock (Second-Chance) approximation against true LRU hardware cost.',
      '4. What is the difference between segmentation and paging?',
      '5. How does Page Fault Frequency (PFF) allocation detect and resolve thrashing?'
    ]
  },
  {
    subjectCode: 'OS',
    subjectName: 'Operating Systems',
    filename: '04-file-systems-and-disk-scheduling.pdf',
    unit: 'Unit 4: File Allocation, Unix Inodes, Directories, and Disk I/O Scheduling',
    title: 'File Systems, Inodes, and Disk Scheduling',
    syllabusNote: 'Covers contiguous/linked/indexed allocation, Unix inodes, journaling, and FCFS/SSTF/SCAN/LOOK. Check against your syllabus.',
    concepts: [
      {
        heading: '1. File Allocation Methods',
        body: 'Contiguous allocation gives fast sequential reads but external fragmentation and fixed-size growth limits. Linked (FAT) eliminates external fragmentation but slows random seeks. Indexed (Unix inode) combines direct block pointers with single/double/triple indirect blocks for both tiny and multi-GB files.'
      },
      {
        heading: '2. Hard Links vs Symbolic (Soft) Links',
        body: 'A directory maps human filenames to inode numbers. A hard link adds another directory name pointing to the SAME inode (file data persists until link count drops to 0). A symlink stores a path string pointing elsewhere (can dangle or cross filesystems).'
      },
      {
        heading: '3. Crash Consistency via Journaling',
        body: 'Creating/extending a file edits multiple disk structures (free bitmap, inode, data block). A power cut mid-update corrupts metadata; journaling writes metadata intents to a sequential write-ahead log before modifying home structures.'
      },
      {
        heading: '4. Disk Scheduling: SSTF, SCAN, C-SCAN, LOOK',
        body: 'Seek latency dominates HDD access. SSTF picks nearest track (low seek, risks starvation). SCAN (elevator) sweeps end-to-end across tracks; C-SCAN wraps back for uniform wait variance; LOOK stops at the last request instead of track 0/max.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute maximum file size for an inode with 12 direct, 1 single, 1 double indirect block (4 KB block, 4-byte block pointers).',
        steps: [
          'Step 1: Pointers per 4 KB block = 4096 / 4 = 1024 = 2^10.',
          'Step 2: Direct = 12 * 4 KB = 48 KB. Single indirect = 1024 * 4 KB = 4 MB.',
          'Step 3: Double indirect = 1024 * 1024 * 4 KB = 4 GB. Total ~ 4 GB + 4 MB + 48 KB.'
        ]
      },
      {
        problem: 'Example 2: Calculate total head seek distance for requests [98, 183, 37, 122, 14] starting at 53 moving UP via SCAN (tracks 0..199).',
        steps: [
          'Step 1: Move UP servicing 98 -> 122 -> 183 -> wall 199 (distance 199 - 53 = 146).',
          'Step 2: Reverse DOWN servicing 37 -> 14 (distance 199 - 14 = 185).',
          'Step 3: Total head movement = 146 + 185 = 331 tracks (LOOK skips 199, saving 32 tracks -> 299).'
        ]
      }
    ],
    summary: [
      'Unix separates human filenames (directories) from file metadata and block lists (inodes).',
      'Free-space tracking commonly uses bitmaps (fast bit scans) or linked free lists.',
      'Open-file tables store per-process seek offset while global v-node/inode tables keep shared metadata.',
      'SSDs lack mechanical arms; TRIM and wear-leveling replace rotational seek optimization.',
      'RAID 1 mirrors for redundancy, RAID 0 stripes for speed, RAID 5/6 distributes parity.'
    ],
    questions: [
      '1. Compute SSTF, FCFS, C-SCAN, and C-LOOK seek counts on queue [82, 170, 43, 140, 24, 16, 190] from head 50.',
      '2. Why can a hard link NOT span two separate mounted filesystems while a symlink can?',
      '3. Explain metadata-only journaling vs full data journaling performance tradeoffs.',
      '4. Trace all disk blocks read to open /usr/bin/cat assuming uncached directory entries.',
      '5. How many disks can fail simultaneously without data loss in RAID 10 vs RAID 5 vs RAID 6?'
    ]
  },

  // ================= CA =================
  {
    subjectCode: 'CA',
    subjectName: 'Computer Architecture',
    filename: '01-performance-isa-and-pipelining.pdf',
    unit: 'Unit 1: CPU Performance Equation, Amdahl Law, RISC vs CISC, and 5-Stage Pipeline',
    title: 'Performance, ISA, and Instruction Pipelining',
    syllabusNote: 'Covers Iron Law of Performance, Amdahl Law, RISC principles, and 5-stage pipeline throughput. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Iron Law of Processor Performance',
        body: 'CPU Time = Instruction Count (IC) * Cycles Per Instruction (CPI) * Clock Cycle Time. Optimizing IC falls to compilers/ISA; lowering CPI and raising clock frequency trade off pipeline depth against hazard stalls.'
      },
      {
        heading: '2. Amdahl Law of Speedup',
        body: 'If fraction f of runtime improves by speedup S, overall speedup is 1 / ((1 - f) + f / S). Unimproved sequential portion (1 - f) caps maximum asymptotic speedup at 1 / (1 - f) even with infinite cores.'
      },
      {
        heading: '3. RISC vs CISC and Addressing Modes',
        body: 'RISC favors fixed-length instructions, load-store memory access, many general-purpose registers, and simple decode logic suited to deep pipelining; CISC packs complex multi-cycle memory-to-memory operations per instruction.'
      },
      {
        heading: '4. Classical 5-Stage Pipeline (IF, ID, EX, MEM, WB)',
        body: 'Overlapping Fetch, Decode, Execute, Memory, and Writeback across consecutive instructions aims for ideal CPI = 1 without shrinking individual instruction latency, improving throughput proportional to stage balance.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Program spends 70% time in parallelizable matrix loops sped up 7x. Find overall speedup.',
        steps: [
          'Step 1: Plug f = 0.70 and S = 7 into Amdahl Law: Speedup = 1 / ((1 - 0.70) + 0.70 / 7).',
          'Step 2: Speedup = 1 / (0.30 + 0.10) = 1 / 0.40 = 2.5x overall.'
        ]
      },
      {
        problem: 'Example 2: Compare unpipelined 5ns cycle (single cycle) vs balanced 5-stage 1ns pipeline (plus 0.1ns latch overhead per stage).',
        steps: [
          'Step 1: Pipelined clock period = (5 / 5) + 0.1 = 1.1 ns.',
          'Step 2: Steady-state throughput improves from 1 instruction / 5ns to 1 instruction / 1.1ns (~4.55x speedup).'
        ]
      }
    ],
    summary: [
      'Amdahl Law warns against over-optimizing a small fraction of total execution time.',
      'Pipelining increases instruction THROUGHPUT, whereas single-instruction latency actually rises slightly due to latch overhead.',
      'Load-store architectures separate memory addressing cleanly from ALU operations.',
      'Pipeline register latches (IF/ID, ID/EX, EX/MEM, MEM/WB) isolate instructions cleanly between clock ticks.',
      'Power consumption grows dynamically as C * V^2 * f, motivating multicore scaling instead of endless GHz clocks.'
    ],
    questions: [
      '1. Machine A runs at 2 GHz with CPI 1.6; Machine B runs at 3 GHz with CPI 2.0 on the same IC. Which finishes faster?',
      '2. To double total runtime speed when floating-point takes 40% of time, how fast must FP become?',
      '3. List five reasons fixed 32-bit RISC instructions simplify hardware pipelining.',
      '4. Why does pipeline speedup fall short of K stages on real programs?',
      '5. Sketch control signals carried through ID/EX, EX/MEM, and MEM/WB pipeline registers.'
    ]
  },
  {
    subjectCode: 'CA',
    subjectName: 'Computer Architecture',
    filename: '02-pipeline-hazards-and-branch-prediction.pdf',
    unit: 'Unit 2: Structural, Data, and Control Hazards, Forwarding, and Dynamic Execution',
    title: 'Pipeline Hazards and Branch Prediction',
    syllabusNote: 'Covers RAW/WAR/WAW hazards, forwarding, load-use stalls, branch predictors, and Tomasulo basics. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Structural, Data, and Control Hazards',
        body: 'Structural hazards arise when two stages contest one hardware unit (fixed via split I-cache/D-cache). Data hazards happen when instructions depend on in-flight results (RAW true dependency; WAR/WAW name dependencies). Control hazards stem from conditional branch targets unknown until EX/MEM.'
      },
      {
        heading: '2. Forwarding (Bypassing) and Load-Use Stalls',
        body: 'Hardware forwarding wires ALU output directly from EX/MEM or MEM/WB back to EX inputs, removing ALU-to-ALU stalls. However, a LOAD followed immediately by a consumer still suffers a 1-cycle load-use bubble unless a compiler reorders independent code into that slot.'
      },
      {
        heading: '3. Branch Prediction Strategies',
        body: 'Dynamic 2-bit saturating counters tolerate single loop-exit anomalies (only flipping state after two consecutive mispredictions). Branch Target Buffers (BTB) cache predicted target addresses directly during IF.'
      },
      {
        heading: '4. Superscalar and Out-of-Order (OoO) Execution',
        body: 'Superscalar issues multiple instructions per clock. Register renaming and Reorder Buffers (ROB) eliminate false WAR/WAW stalls so independent instructions execute out-of-order while committing results strictly in program order for precise exceptions.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace pipeline stalls WITH forwarding on: LD R1, 0(R2); ADD R3, R1, R4; SUB R5, R3, R6.',
        steps: [
          'Step 1: LD reads memory at end of MEM stage (cycle 4), too late for ADD EX stage (cycle 3).',
          'Step 2: Hazard unit injects 1 stall bubble before ADD EX; MEM/WB forwards R1 to ADD EX in cycle 4.',
          'Step 3: EX/MEM forwards R3 cleanly to SUB EX with zero additional stalls -> total 1 stall cycle.'
        ]
      },
      {
        problem: 'Example 2: Compare 1-bit vs 2-bit predictors on an inner loop executed 9 times then exiting once.',
        steps: [
          'Step 1: After exiting, 1-bit predictor flips to Not-Taken, causing TWO mispredictions per loop reentry (once at exit, once at next entry).',
          'Step 2: A 2-bit predictor stays Strongly Taken -> Weakly Taken on exit, mispredicting ONLY once on loop exit.'
        ]
      }
    ],
    summary: [
      'Split L1 instruction and data caches plus split-phase register read/write eliminate structural hazards.',
      'Only RAW (Read After Write) is a true data hazard in strict in-order pipelines; WAR and WAW are solved by renaming.',
      'Forwarding removes back-to-back ALU-ALU stalls but cannot look forward in time past MEM for load-use.',
      'Branch penalty drops cleanly by moving branch evaluation into ID and predicting dynamically.',
      'Reorder Buffer guarantees precise interrupts despite out-of-order execution.'
    ],
    questions: [
      '1. Identify every RAW, WAR, and WAW dependency across a 4-instruction sequence you construct.',
      '2. Rewrite a 4-instruction loop body to eliminate a load-use stall without altering final values.',
      '3. Draw the state transition diagram of a 2-bit saturating branch predictor.',
      '4. Explain how speculative execution interacts with mispredicted branches and rollback.',
      '5. What limits scalar ILP (Instruction-Level Parallelism) in integer workloads?'
    ]
  },
  {
    subjectCode: 'CA',
    subjectName: 'Computer Architecture',
    filename: '03-advanced-caches-and-virtual-memory.pdf',
    unit: 'Unit 3: Cache Optimizations (3Cs), Write Buffers, TLBs, and Virtual Caches',
    title: 'Cache Performance and Virtual Memory Architecture',
    syllabusNote: 'Covers Compulsory/Capacity/Conflict misses, multi-level caches, write buffers, VIPT indexing, and page walks. Check against your syllabus.',
    concepts: [
      {
        heading: '1. The Three Cs of Cache Misses',
        body: 'Compulsory (cold-start) misses happen on first block access (mitigated by larger blocks or hardware prefetching). Capacity misses happen when working set exceeds cache size. Conflict misses occur when multiple blocks compete for the same set index (mitigated by higher associativity or victim caches).'
      },
      {
        heading: '2. Multi-Level Cache Inclusion and AMAT',
        body: 'L1 optimizes hit latency (tiny, split I/D, low associativity); L2/L3 optimize capacity and miss rate (unified, higher associativity). Global AMAT = Hit_L1 + MissRate_L1 * (Hit_L2 + MissRate_L2 * MissPenalty_L2).'
      },
      {
        heading: '3. Virtually Indexed, Physically Tagged (VIPT) Caches',
        body: 'Physical caches wait for TLB lookup before indexing, slowing L1. VIPT indexes cache sets using page-offset bits (identical between virtual and physical addresses!) IN PARALLEL with TLB translation, then compares physical TLB tag against cache tags!'
      },
      {
        heading: '4. Write Buffers and Non-Blocking Caches',
        body: 'Write buffers queue store data asynchronously toward L2/RAM so write-through stores never stall CPU. Non-blocking caches use Miss Status Holding Registers (MSHRs) to support "hit under miss" in OoO cores.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute AMAT with L1 hit = 1 cycle, L1 miss = 10%, L2 hit = 10 cycles, L2 local miss = 20%, RAM penalty = 100 cycles.',
        steps: [
          'Step 1: L2 AMAT penalty = 10 + 0.20 * 100 = 30 cycles.',
          'Step 2: Total AMAT = 1 + 0.10 * 30 = 1 + 3.0 = 4.0 cycles.'
        ]
      },
      {
        problem: 'Example 2: Max size of direct-mapped VIPT L1 cache with 4 KB pages without aliasing.',
        steps: [
          'Step 1: Page offset occupies 12 bits (2^12 = 4 KB).',
          'Step 2: Direct-mapped size <= 4 KB ensures ALL index+offset bits live inside invariant page offset; 4-way associativity extends capacity safely to 16 KB (4 * 4 KB).'
        ]
      }
    ],
    summary: [
      'Increasing block size lowers compulsory misses initially, then worsens conflict misses and miss transfer time.',
      'Doubling associativity cuts conflict misses roughly in half (2-to-4-way gives strong gains; past 8-way returns diminish).',
      'VIPT overlaps TLB translation latency directly with L1 SRAM indexing.',
      'A tiny 4-entry fully-associative victim cache catches evicted hot lines cheaply.',
      'Hardware stride prefetchers detect sequential array loops and bring cache lines early.'
    ],
    questions: [
      '1. Classify six classic techniques that lower miss rate, miss penalty, or hit time.',
      '2. Why do virtually indexed, virtually tagged (VIVT) caches suffer homonym and synonym bugs on context switch?',
      '3. Calculate local vs global L2 miss rate when L1 misses 40 times per 1000 instructions and L2 misses 10 times.',
      '4. Explain why critical-word-first + early restart accelerates large cache-block fills.',
      '5. How does a hardware page-table walker interact with L1/L2 caches on a TLB miss?'
    ]
  },
  {
    subjectCode: 'CA',
    subjectName: 'Computer Architecture',
    filename: '04-multicore-coherence-and-parallelism.pdf',
    unit: 'Unit 4: Flynn Taxonomy, SIMD/Vector, Cache Coherence (MSI/MESI), and Consistency',
    title: 'Multicore Architecture, Coherence, and Parallelism',
    syllabusNote: 'Covers Flynn taxonomy, SIMD/SIMT GPUs, snooping MSI/MESI coherence, and false sharing. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Flynn Taxonomy and SIMD / Vector Processing',
        body: 'Flynn classifies architectures into SISD, SIMD (one instruction stream operating across wide vector registers/GPU warps), MISD, and MIMD (modern multi-core CPUs running independent threads).'
      },
      {
        heading: '2. Cache Coherence vs Memory Consistency',
        body: 'Coherence defines what value a read returns for a SINGLE memory address (every core sees writes serialized consistently). Consistency defines the global visibility ordering across DIFFERENT addresses (e.g., whether flag = 1 becomes visible before data = 42).'
      },
      {
        heading: '3. Snooping Coherence: MSI and MESI Protocols',
        body: 'In write-invalidate snooping caches, cores broadcast Read/Upgrade intents over a shared bus. MESI tracks Modified (dirty, sole copy), Exclusive (clean, sole copy; saves bus upgrade on private write!), Shared (clean, multiple readers), and Invalid.'
      },
      {
        heading: '4. False Sharing',
        body: 'Coherence tracks whole 64-byte cache blocks, NOT individual variables. If Core 0 updates arr[0] and Core 1 updates adjacent arr[1] inside the SAME 64-byte line, cache lines ping-pong constantly across cores, solved by padding thread-local counters.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace MESI transition when Core 0 reads clean unshared line X, then Core 0 writes X, then Core 1 reads X.',
        steps: [
          'Step 1: Core 0 misses and sees no other caches holding X -> loads line X in Exclusive (E) state.',
          'Step 2: Core 0 writes X -> transitions E -> M silently without broadcasting an invalidate bus message!',
          'Step 3: Core 1 issues BusRd -> Core 0 snoops, supplies latest X data, and downgrades M -> S; Core 1 enters S.'
        ]
      },
      {
        problem: 'Example 2: Calculate peak Roofline GFLOP/s if core offers 200 GFLOP/s peak compute, 50 GB/s memory bandwidth, and kernel Arithmetic Intensity (AI) = 2 FLOPs/byte.',
        steps: [
          'Step 1: Memory-bound ceiling = Bandwidth * AI = 50 * 2 = 100 GFLOP/s.',
          'Step 2: Attainable performance = min(200, 100) = 100 GFLOP/s (memory-bandwidth bound!).'
        ]
      }
    ],
    summary: [
      'MIMD multicore fits irregular branching; SIMD/GPU warps excel at data-parallel dense math.',
      'MESI adds the Exclusive state specifically to avoid extra bus invalidations on private thread variables.',
      'Directory-based coherence scales past shared-bus bottlenecks on 64+ core chips.',
      'False sharing degrades parallel scalability silently; align per-thread structs to 64-byte boundaries.',
      'Memory fences (barriers) enforce store visibility order under relaxed consistency models.'
    ],
    questions: [
      '1. Why must read-modify-write atomics use Load-Linked/Store-Conditional (LL/SC) or bus lock?',
      '2. Compare write-invalidate vs write-update snooping under producer-consumer bursts.',
      '3. Draw a two-thread false-sharing benchmark in C and explain how padding fixes it.',
      '4. Explain how GPUs hide global DRAM latency using zero-overhead warp context switching.',
      '5. Why does weak/relaxed memory ordering give higher single-core performance than strict Sequential Consistency?'
    ]
  },

  // ================= TOC =================
  {
    subjectCode: 'TOC',
    subjectName: 'Theory of Computation',
    filename: '01-finite-automata-and-regular-expressions.pdf',
    unit: 'Unit 1: DFA, NFA, Epsilon-NFA, Regular Expressions, and Minimization',
    title: 'Finite Automata and Regular Languages',
    syllabusNote: 'Covers DFA/NFA equivalence, subset construction, Kleene theorem, and Myhill-Nerode minimization. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Deterministic Finite Automaton (DFA)',
        body: 'A DFA is a 5-tuple M = (Q, Sigma, delta, q0, F) with finite states Q, alphabet Sigma, deterministic transition delta: Q x Sigma -> Q, start state q0, and accept states F. Every symbol induces exactly one outgoing path.'
      },
      {
        heading: '2. NFA and Subset Construction',
        body: 'An NFA allows zero, one, or multiple transitions per symbol (and epsilon-NFA allows spontaneous transitions without consuming input). Every NFA recognizes ONLY regular languages: Subset Construction transforms an n-state NFA into an equivalent DFA whose states are subsets of Q (at most 2^n states).'
      },
      {
        heading: '3. Regular Expressions and Kleene Theorem',
        body: 'Regular expressions build languages from empty, single symbols, union (+), concatenation, and Kleene star (*). Kleene theorem proves regular expressions, DFAs, and NFAs recognize the exact same class of Regular Languages.'
      },
      {
        heading: '4. DFA State Minimization',
        body: 'Unreachable states are removed first; table-filling (Myhill-Nerode equivalence) marks pairs (p, q) as distinguishable if one accepts and one rejects, or if delta(p, a) and delta(q, a) are already marked distinguishable. Indistinguishable pairs merge into the unique minimum DFA.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Build a minimal DFA over {0, 1} accepting strings divisible by 3 in binary.',
        steps: [
          'Step 1: Track remainder mod 3 in states {q0 (accept), q1, q2}. Start at q0.',
          'Step 2: Appending bit b transforms value n -> 2n + b, so transitions are delta(q_r, b) = q_((2r + b) mod 3).',
          'Step 3: Specifically: q0 --0-> q0, q0 --1-> q1; q1 --0-> q2, q1 --1-> q0; q2 --0-> q1, q2 --1-> q2.'
        ]
      },
      {
        problem: 'Example 2: Write a regular expression for strings over {a, b} containing an even number of a\'s.',
        steps: [
          'Step 1: Zero a\'s = b*. Pairs of a\'s interleaved with any b\'s = (b* a b* a b*)*.',
          'Step 2: Combined shortest regex: b* (a b* a b*)*.'
        ]
      }
    ],
    summary: [
      'A DFA accepts string w iff delta_hat(q0, w) lands inside F.',
      'NFAs never recognize strictly more languages than DFAs, though NFAs can be exponentially smaller.',
      'To complement a DFA, ensure it is total (all transitions defined) and flip F to Q - F.',
      'Minimal DFA for any regular language is unique up to state renaming.',
      'Arden Lemma solves state transition equations systematically to extract a regex from a DFA.'
    ],
    questions: [
      '1. Convert an NFA accepting strings ending in "01" over {0, 1} into a complete DFA via subset construction.',
      '2. Minimize a 6-state DFA using the table-filling algorithm and show equivalent classes.',
      '3. Construct an epsilon-NFA for regular expression (0 + 1)* 1 (0 + 1) using Thompson rules.',
      '4. Complement the DFA for "contains substring ab" and confirm its accepted language.',
      '5. Explain the distinction between Moore and Mealy transducers vs DFA acceptors.'
    ]
  },
  {
    subjectCode: 'TOC',
    subjectName: 'Theory of Computation',
    filename: '02-pumping-lemma-and-closure-properties.pdf',
    unit: 'Unit 2: Pumping Lemma for Regular Languages, Non-Regularity, and Closure',
    title: 'Pumping Lemma and Closure Properties',
    syllabusNote: 'Covers Regular Pumping Lemma proofs, closure under operations, and decision algorithms. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Closure Properties of Regular Languages',
        body: 'Regular languages are closed under Union, Intersection, Complement, Concatenation, Kleene Star, Reversal, Homomorphism, and Inverse Homomorphism. Product construction on two DFAs (Q1 x Q2) proves intersection and union cleanly.'
      },
      {
        heading: '2. Pumping Lemma for Regular Languages',
        body: 'If L is regular, there exists pumping length p >= 1 such that every string s in L with |s| >= p splits as s = x y z satisfying: (1) |y| >= 1, (2) |x y| <= p, and (3) for all i >= 0, x (y^i) z stays in L.'
      },
      {
        heading: '3. Proving Non-Regularity by Contradiction',
        body: 'Because DFAs have finite memory (states), they cannot count unbounded matches like a^n b^n. Pick a strategic witness s in L with |s| >= p; constraint |xy| <= p traps y strictly inside the front prefix, so pumping y (i = 0 or i = 2) breaks the balance and forces x y^i z out of L!'
      },
      {
        heading: '4. Decidable Decision Problems for DFAs',
        body: 'Given DFAs M1, M2: Emptiness (reachability from q0 to F), Finiteness (cycle detection on path to F), Membership (simulate DFA), and Equivalence (check symmetric difference (L1 - L2) U (L2 - L1) == empty) are all decidable in polynomial time.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Prove L = { 0^n 1^n : n >= 0 } is NOT regular.',
        steps: [
          'Step 1: Assume L is regular with pumping length p.',
          'Step 2: Choose string s = 0^p 1^p in L (length 2p >= p).',
          'Step 3: Any valid split s = xyz with |xy| <= p forces y = 0^k with k >= 1 (all zeros).',
          'Step 4: Pump with i = 2: x y^2 z = 0^(p+k) 1^p has strictly more 0s than 1s, so it is NOT in L. Contradiction!'
        ]
      },
      {
        problem: 'Example 2: Prove L = { 0^p : p is prime } is not regular.',
        steps: [
          'Step 1: Assume pumping length N exists. Pick prime q >= N + 2 so s = 0^q in L.',
          'Step 2: Split s = xyz with |y| = k >= 1. Pump i = q + 1: length = q + q*k = q*(1 + k).',
          'Step 3: Since q >= 2 and 1 + k >= 2, product q*(1 + k) is composite -> string not in L!'
        ]
      }
    ],
    summary: [
      'Pumping Lemma is a NECESSARY condition for regularity, NEVER sufficient to prove a language IS regular.',
      'To use Pumping Lemma, your witness choice depends ONLY on p; never pick specific numbers for p or assume where y sits beyond |xy| <= p.',
      'Sometimes intersecting L with a known regular language (like a*b*) simplifies a Pumping proof cleanly.',
      'Decision problems for finite automata are among the best-behaved decidable problems in CS.',
      'Remember finite languages (even huge ones like 10^9 strings) are ALWAYS regular.'
    ],
    questions: [
      '1. Prove L = { w w : w in {a, b}* } is not regular using Pumping Lemma.',
      '2. Prove L = { w in {a, b}* : count(a) = count(b) } is not regular by intersecting with a*b*.',
      '3. Explain why DFA equivalence L(M1) == L(M2) is decidable.',
      '4. Give an infinite non-regular language whose complement IS or IS NOT regular (test closure!).',
      '5. Prove { a^(n^2) : n >= 0 } is not regular.'
    ]
  },
  {
    subjectCode: 'TOC',
    subjectName: 'Theory of Computation',
    filename: '03-cfg-and-pushdown-automata.pdf',
    unit: 'Unit 3: Context-Free Grammars, Ambiguity, CNF, and Pushdown Automata',
    title: 'Context-Free Grammars and Pushdown Automata',
    syllabusNote: 'Covers derivations, parse trees, ambiguity, Chomsky Normal Form, and DPDA/NPDA equivalence. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Context-Free Grammars (CFG) and Parse Trees',
        body: 'A CFG G = (V, T, P, S) uses productions A -> alpha where A is a single non-terminal. Leftmost derivations always expand the leftmost non-terminal first; parse trees visualize hierarchical structure cleanly without derivation order.'
      },
      {
        heading: '2. Ambiguity and Grammar Elimination',
        body: 'A grammar is ambiguous if some string admits two distinct parse trees (or two distinct leftmost derivations), breaking deterministic compiler semantics (e.g., E -> E + E | E * E | id). Associativity and precedence rules rewrite grammars unambiguously.'
      },
      {
        heading: '3. Chomsky Normal Form (CNF)',
        body: 'Every CFG without epsilon (or allowing S -> epsilon) converts into CNF where every rule has form A -> BC or A -> a. Simplification drops useless symbols, epsilon-rules, and unit rules (A -> B), enabling O(n^3) CYK parsing.'
      },
      {
        heading: '4. Pushdown Automata (PDA)',
        body: 'A PDA adds an unbounded LIFO stack to an NFA. Crucially, unlike DFAs and NFAs, NON-DETERMINISTIC PDAs (accepting all CFLs, e.g., even-length palindromes w w^R) are strictly MORE powerful than Deterministic PDAs (DCFLs).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Design a CFG and PDA for L = { a^n b^n : n >= 1 }.',
        steps: [
          'Step 1: CFG rules: S -> aSb | ab.',
          'Step 2: PDA pushes one marker X onto stack per input "a" in state q0; upon seeing "b", transitions to q1 and pops one X per "b"; accepts upon empty stack marker Z0 at end of input.'
        ]
      },
      {
        problem: 'Example 2: Convert rule A -> b B c into valid CNF rules.',
        steps: [
          'Step 1: Replace terminals inside long RHS with dummy non-terminals: T_b -> b, T_c -> c.',
          'Step 2: Binarize chain A -> T_b B T_c by adding intermediate X1 -> B T_c and A -> T_b X1.'
        ]
      }
    ],
    summary: [
      'Ambiguity is a property of a GRAMMAR, though a few inherently ambiguous CFLs allow zero unambiguous CFGs.',
      'All regular languages are also Context-Free (every right-linear grammar is a CFG).',
      'CFLs are closed under Union, Concatenation, and Star, NOT closed under Intersection or Complement!',
      'CFL intersected with a Regular language IS guaranteed to remain Context-Free.',
      'NPDA acceptance by final state equals NPDA acceptance by empty stack.'
    ],
    questions: [
      '1. Remove left recursion and ambiguity from E -> E + E | E * E | (E) | id.',
      '2. Convert S -> aSa | bSb | epsilon into Chomsky Normal Form step-by-step.',
      '3. Design a PDA accepting strings over {a, b} with equal counts of a and b in any order.',
      '4. Prove CFLs are not closed under intersection using {a^n b^n c^m} and {a^m b^n c^n}.',
      '5. State the Pumping Lemma for Context-Free Languages (uvxyz) and apply it to { a^n b^n c^n }.'
    ]
  },
  {
    subjectCode: 'TOC',
    subjectName: 'Theory of Computation',
    filename: '04-turing-machines-and-undecidability.pdf',
    unit: 'Unit 4: Turing Machines, Church-Turing Thesis, Halting Problem, and Rice Theorem',
    title: 'Turing Machines and Undecidability',
    syllabusNote: 'Covers TM formal definition, decidable vs recognizable languages, diagonalization, Halting Problem, and reductions. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Turing Machine Model and Variants',
        body: 'A Turing Machine (TM) equips a finite control with an infinite read/write tape and movable head (L/R/Stay). Multi-tape, non-deterministic, and stay-option TMs are ALL equivalent in computational power to a single-tape deterministic TM (Church-Turing Thesis).'
      },
      {
        heading: '2. Turing-Decidable (Recursive) vs Turing-Recognizable (RE)',
        body: 'A TM DECIDES language L if it halts cleanly (accepts or rejects) on EVERY input. A TM RECOGNIZES L if it accepts strings in L, while on strings outside L it may reject OR loop forever. A language is decidable iff both L and complement(L) are Turing-recognizable.'
      },
      {
        heading: '3. Cantor Diagonalization and The Halting Problem',
        body: 'Real numbers (or languages over {0,1}*) are uncountable, whereas TMs are countable, so unrecognizably many languages have no TM at all! Specifically, HALT_TM = { <M, w> : M halts on input w } is undecidable via self-referential diagonalization.'
      },
      {
        heading: '4. Mapping Reductions and Rice Theorem',
        body: 'If A reduces to B (A <=_m B) via computable f and A is undecidable, then B must be undecidable too. Rice Theorem states that EVERY non-trivial semantic property of the language recognized by a TM (like "is L(M) empty or regular?") is undecidable!'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Outline the diagonalization proof that A_TM = {<M, w> : M accepts w} is undecidable.',
        steps: [
          'Step 1: Suppose decider H(<M, w>) exists (always halts returning accept/reject).',
          'Step 2: Build adversary TM D(<M>) that invokes H(<M, <M>>) and outputs the OPPOSITE decision.',
          'Step 3: Feed D its own description D(<D>): D accepts <D> iff H rejects <D, <D>> iff D does NOT accept <D>. Contradiction!'
        ]
      },
      {
        problem: 'Example 2: Prove E_TM = { <M> : L(M) = empty } is undecidable by reducing A_TM to E_TM.',
        steps: [
          'Step 1: Given <M, w>, construct helper machine M_w that ignores input x != w, or runs M on w when x == w.',
          'Step 2: Note L(M_w) is non-empty iff M accepts w.',
          'Step 3: If an oracle could decide E_TM, inverting its answer on <M_w> would decide A_TM, impossible!'
        ]
      }
    ],
    summary: [
      'Turing-recognizable languages allow infinite loops on non-member inputs; deciders always halt.',
      'No decider can exist for complement(A_TM); in fact complement(A_TM) is NOT even Turing-recognizable!',
      'Every context-free language is decidable (convert to CNF and check derivations bounded by 2n-1 steps).',
      'Post Correspondence Problem (PCP) is an undecidable combinatorial puzzle proved by simulating TM histories.',
      'Rice Theorem applies strictly to semantic properties of L(M), NOT syntactic properties like "<M> has 5 states".'
    ],
    questions: [
      '1. Design state transitions for a single-tape TM deciding { 0^n 1^n 2^n : n >= 1 }.',
      '2. Prove that L is decidable iff both L and L_complement are Turing-recognizable.',
      '3. Apply Rice Theorem to determine whether "M accepts at least 3 strings" is decidable.',
      '4. Compare Chomsky Hierarchy Levels 3, 2, 1, and 0 (grammars, automata, and closure differences).',
      '5. Explain why Checking "<M> has fewer than 100 states" IS decidable despite Rice Theorem.'
    ]
  }
];

generateSemesterPdfs(4, UNITS).catch((err) => {
  console.error('Failed to generate Semester 4 notes:', err);
  process.exit(1);
});
