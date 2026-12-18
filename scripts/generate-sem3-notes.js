const { generateSemesterPdfs } = require('./pdf-note-builder');

const UNITS = [
  // ================= DM =================
  {
    subjectCode: 'DM',
    subjectName: 'Discrete Mathematics',
    filename: '01-propositional-logic-and-proof-methods.pdf',
    unit: 'Unit 1: Propositional Logic, Quantifiers, and Proofs',
    title: 'Propositional Logic and Proof Methods',
    syllabusNote: 'Covers truth tables, logical equivalences, quantifiers, and direct/indirect proof strategies. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Propositions and Logical Connectives',
        body: 'A proposition is a declarative statement that is either true (T) or false (F), never both. Compound propositions combine atomic variables using negation (!p), conjunction (p AND q), disjunction (p OR q), conditional (p -> q, false only when p is true and q is false), and biconditional (p <-> q, true when p and q share the same truth value).'
      },
      {
        heading: '2. Contrapositive, Converse, and Equivalences',
        body: 'For an implication p -> q, its contrapositive (!q -> !p) is always logically equivalent to p -> q, whereas its converse (q -> p) and inverse (!p -> !q) are not equivalent to it. Key laws include De Morgan laws !(p AND q) === (!p OR !q) and implication expansion p -> q === (!p OR q).'
      },
      {
        heading: '3. Predicate Logic and Quantifiers',
        body: 'Predicates such as P(x) become propositions when variables are bound by the universal quantifier "for all x, P(x)" or the existential quantifier "there exists x such that P(x)". Negating quantifiers flips them: !(for all x, P(x)) === exists x such that !P(x).'
      },
      {
        heading: '4. Mathematical Proof Techniques',
        body: 'Standard proof styles include Direct Proof (assume p, deduce q), Proof by Contraposition (assume !q, deduce !p), Proof by Contradiction (assume p AND !q, reach a logical impossibility), and Mathematical Induction (prove base case P(n0) and inductive step P(k) -> P(k+1)).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Prove that if n^2 is even for an integer n, then n is even.',
        steps: [
          'Step 1: Use proof by contraposition: assume n is odd, and show n^2 is odd.',
          'Step 2: Write n = 2k + 1 for some integer k.',
          'Step 3: Square both sides: n^2 = (2k + 1)^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1.',
          'Step 4: Since 2k^2 + 2k is an integer, n^2 is odd. Contrapositive holds, so the original claim holds.'
        ]
      },
      {
        problem: 'Example 2: Simplify !(p -> q) AND q using logical equivalences.',
        steps: [
          'Step 1: Rewrite p -> q as (!p OR q).',
          'Step 2: Apply De Morgan law: !(!p OR q) === (p AND !q).',
          'Step 3: Combine with q: (p AND !q) AND q === p AND (!q AND q) === p AND F === F (contradiction).'
        ]
      }
    ],
    summary: [
      'p -> q is false only when hypothesis p is true and conclusion q is false.',
      'An implication and its contrapositive (!q -> !p) always share the exact same truth table.',
      'Negating "for all" turns it into "there exists" with a negated predicate.',
      'Contradiction assumes the hypothesis true and conclusion false until an inconsistency appears.',
      'Strong induction assumes P(j) for all j from n0 up to k when proving P(k+1).'
    ],
    questions: [
      '1. Construct the truth table for (p -> q) <-> (!q -> !p).',
      '2. Write the converse, inverse, and contrapositive of "If a program compiles, it has no syntax errors."',
      '3. Negate the quantified statement: For every student s, there exists a course c such that s passed c.',
      '4. Prove by contradiction that sqrt(2) is irrational.',
      '5. Use mathematical induction to prove 1 + 3 + 5 + ... + (2n - 1) = n^2 for all n >= 1.'
    ]
  },
  {
    subjectCode: 'DM',
    subjectName: 'Discrete Mathematics',
    filename: '02-sets-relations-and-functions.pdf',
    unit: 'Unit 2: Sets, Binary Relations, Equivalence, and Functions',
    title: 'Sets, Relations, and Functions',
    syllabusNote: 'Covers set operations, relation properties, equivalence classes, Hasse diagrams, and function bijections. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Sets, Power Sets, and Cartesian Products',
        body: 'A set is an unordered collection of distinct elements. The power set P(A) contains all subsets of A and has size 2^|A|. The Cartesian product A x B consists of all ordered pairs (a, b) with a in A and b in B, having size |A| * |B|.'
      },
      {
        heading: '2. Properties of Binary Relations on a Set A',
        body: 'A relation R is a subset of A x A. R is reflexive if (a, a) in R for all a; symmetric if (a, b) in R implies (b, a) in R; antisymmetric if (a, b) and (b, a) in R imply a = b; and transitive if (a, b) and (b, c) in R imply (a, c) in R.'
      },
      {
        heading: '3. Equivalence Relations vs Partial Orders',
        body: 'An equivalence relation is reflexive, symmetric, and transitive; it partitions A into disjoint equivalence classes. A partial order is reflexive, antisymmetric, and transitive; its minimal diagram without self-loops and transitive edges is called a Hasse diagram.'
      },
      {
        heading: '4. Injective, Surjective, and Bijective Functions',
        body: 'A function f: A -> B assigns each a in A a unique b in B. It is injective (one-to-one) if distinct inputs produce distinct outputs, surjective (onto) if every b in B is hit by some a in A, and bijective if both hold, guaranteeing an inverse f^(-1): B -> A.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Check whether R = {(a, b) in Z x Z : a - b is divisible by 3} is an equivalence relation.',
        steps: [
          'Step 1 (Reflexive): a - a = 0 = 3 * 0, so (a, a) in R for every integer a.',
          'Step 2 (Symmetric): If a - b = 3k, then b - a = 3(-k), so (b, a) in R.',
          'Step 3 (Transitive): If a - b = 3k and b - c = 3m, adding gives a - c = 3(k + m), so (a, c) in R.',
          'Step 4: All three properties hold, partitioning Z into congruence classes [0], [1], and [2].'
        ]
      },
      {
        problem: 'Example 2: Test f: R -> R defined by f(x) = 3x - 7 for bijection and find f^(-1).',
        steps: [
          'Step 1 (Injective): If 3x1 - 7 = 3x2 - 7, then 3x1 = 3x2, so x1 = x2.',
          'Step 2 (Surjective): For any y in R, set x = (y + 7) / 3 in R; then f(x) = y.',
          'Step 3 (Inverse): Both hold, so f is bijective with f^(-1)(y) = (y + 7) / 3.'
        ]
      }
    ],
    summary: [
      'A finite set with n elements has exactly 2^n subsets in its power set.',
      'Symmetric and antisymmetric are not opposites: {(1,1)} satisfies both simultaneously.',
      'Every equivalence relation defines a unique partition of its domain set.',
      'Divisibility on positive integers is a classic partial order drawn via Hasse diagrams.',
      'Only bijective functions have true two-sided inverse functions.'
    ],
    questions: [
      '1. List all elements of P({1, 2, 3}) and verify its cardinality.',
      '2. For A = {1, 2, 3, 4}, test R = {(1,1), (2,2), (3,3), (4,4), (1,2), (2,1)} for reflexivity, symmetry, and transitivity.',
      '3. Draw the Hasse diagram for the divisibility relation on D_12 = {1, 2, 3, 4, 6, 12}.',
      '4. Determine whether f: Z -> Z given by f(n) = n^2 + 1 is injective or surjective.',
      '5. If |A| = 4 and |B| = 3, how many functions exist from A to B, and how many are injective?'
    ]
  },
  {
    subjectCode: 'DM',
    subjectName: 'Discrete Mathematics',
    filename: '03-counting-pigeonhole-and-recurrences.pdf',
    unit: 'Unit 3: Counting Principles, Pigeonhole Principle, and Recurrences',
    title: 'Counting, Pigeonhole Principle, and Recurrences',
    syllabusNote: 'Covers permutations, combinations, inclusion-exclusion, pigeonhole principle, and linear recurrences. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Sum, Product, Permutations, and Combinations',
        body: 'The Product Rule multiplies independent stage choices, while the Sum Rule adds mutually exclusive choices. Ordered arrangements of r objects from n distinct items equal P(n, r) = n! / (n - r)!. Unordered selections equal C(n, r) = n! / (r!(n - r)!).'
      },
      {
        heading: '2. Pigeonhole Principle',
        body: 'If k + 1 or more objects are placed into k boxes, at least one box contains two or more objects. Generalized version: placing N objects into k boxes guarantees at least one box has at least ceil(N / k) objects.'
      },
      {
        heading: '3. Principle of Inclusion-Exclusion (PIE)',
        body: 'To count elements in the union of overlapping sets without double counting: |A U B| = |A| + |B| - |A intersect B|. For three sets: add singles, subtract pairwise intersections, and add the triple intersection.'
      },
      {
        heading: '4. Linear Homogeneous Recurrence Relations',
        body: 'A recurrence a_n = c_1*a_(n-1) + c_2*a_(n-2) is solved by assuming a_n = r^n, forming the characteristic polynomial r^2 - c_1*r - c_2 = 0, and fitting constants to initial conditions.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: How many positive integers up to 100 are divisible by 2 or 5?',
        steps: [
          'Step 1: Let A = multiples of 2 up to 100 -> |A| = floor(100 / 2) = 50.',
          'Step 2: Let B = multiples of 5 up to 100 -> |B| = floor(100 / 5) = 20.',
          'Step 3: Multiples of both 2 and 5 are multiples of 10 -> |A intersect B| = floor(100 / 10) = 10.',
          'Step 4: By Inclusion-Exclusion: |A U B| = 50 + 20 - 10 = 60.'
        ]
      },
      {
        problem: 'Example 2: Solve a_n = 5*a_(n-1) - 6*a_(n-2) with a_0 = 1 and a_1 = 4.',
        steps: [
          'Step 1: Characteristic equation: r^2 - 5r + 6 = 0 -> (r - 2)(r - 3) = 0 -> r = 2, 3.',
          'Step 2: General closed form: a_n = alpha * 2^n + beta * 3^n.',
          'Step 3: Plug a_0 = 1: alpha + beta = 1. Plug a_1 = 4: 2*alpha + 3*beta = 4.',
          'Step 4: Subtract 2*(alpha + beta = 1) -> beta = 2, alpha = -1. So a_n = 2*(3^n) - 2^n.'
        ]
      }
    ],
    summary: [
      'Use permutations when selection order matters and combinations when order does not.',
      'Combinations with repetition from n types choosing r items equal C(n + r - 1, r).',
      'Generalized pigeonhole guarantees ceil(N / k) items in at least one container.',
      'Inclusion-exclusion alternates signs across intersection sizes.',
      'Repeated characteristic root r in a recurrence multiplies the second term by n.'
    ],
    questions: [
      '1. How many 6-character alphanumeric passwords exist with at least one digit?',
      '2. Show that among any 13 people, at least two share the same birth month.',
      '3. Count integers from 1 to 300 that are not divisible by 3, 5, or 7.',
      '4. Solve a_n = 4*a_(n-1) - 4*a_(n-2) given a_0 = 2 and a_1 = 6.',
      '5. How many ways can 10 identical coins be distributed among 4 students if each gets at least 1?'
    ]
  },
  {
    subjectCode: 'DM',
    subjectName: 'Discrete Mathematics',
    filename: '04-graph-theory-and-trees.pdf',
    unit: 'Unit 4: Graph Terminology, Connectivity, Planar Graphs, and Trees',
    title: 'Graph Theory and Trees',
    syllabusNote: 'Covers handshaking lemma, Euler/Hamilton paths, planar graphs, graph coloring, and spanning trees. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Graphs and the Handshaking Lemma',
        body: 'An undirected graph G = (V, E) consists of vertices V and edges E. The degree deg(v) counts incident edges (loops count twice). By the Handshaking Lemma, sum of deg(v) over all v in V equals 2|E|, implying every graph has an even number of odd-degree vertices.'
      },
      {
        heading: '2. Eulerian vs Hamiltonian Circuits',
        body: 'An Euler circuit traverses every EDGE exactly once and exists in a connected graph if and only if every vertex has even degree. A Hamilton cycle visits every VERTEX once; checking its existence has no known simple degree equivalence and is NP-complete in general.'
      },
      {
        heading: '3. Planar Graphs and Euler Formula',
        body: 'A graph is planar if it can be drawn in a plane without edge crossings. For any connected planar drawing with v vertices, e edges, and r regions (faces), Euler formula states v - e + r = 2.'
      },
      {
        heading: '4. Trees and Spanning Trees',
        body: 'A tree is a connected acyclic undirected graph. Any tree on n vertices has exactly n - 1 edges and a unique simple path between every pair of vertices. Removing any edge disconnects it.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Can a simple graph have 5 vertices with degrees 4, 3, 3, 2, 1?',
        steps: [
          'Step 1: Compute degree sum: 4 + 3 + 3 + 2 + 1 = 13.',
          'Step 2: By the Handshaking Lemma, the sum of all degrees must equal 2|E|, an even integer.',
          'Step 3: Since 13 is odd, no such graph can exist.'
        ]
      },
      {
        problem: 'Example 2: Verify whether K_5 (complete graph on 5 vertices) is planar.',
        steps: [
          'Step 1: K_5 has v = 5 vertices and e = C(5, 2) = 10 edges.',
          'Step 2: For any simple connected planar graph with v >= 3, edge count obeys e <= 3v - 6.',
          'Step 3: Compute bound: 3(5) - 6 = 9. Since e = 10 > 9, K_5 is non-planar.'
        ]
      }
    ],
    summary: [
      'Sum of vertex degrees always equals twice the edge count (2|E|).',
      'Connected graph has an Euler circuit iff all vertex degrees are even.',
      'Connected graph has an Euler path iff exactly 0 or 2 vertices have odd degree.',
      'Euler planar formula v - e + r = 2 yields e <= 3v - 6 for simple planar graphs (v >= 3).',
      'A graph with n vertices and n - 1 edges is a tree iff it is connected (or acyclic).'
    ],
    questions: [
      '1. Prove that every tree with at least two vertices contains at least two leaves (degree 1).',
      '2. Determine whether K_(3,3) is planar using the bipartite bound e <= 2v - 4.',
      '3. Find the chromatic number of C_4, C_5, and K_4.',
      '4. Draw two non-isomorphic trees on 5 vertices and verify each has 4 edges.',
      '5. A graph has 21 edges, 3 vertices of degree 4, and all other vertices of degree 3. Find |V|.'
    ]
  },

  // ================= DSA =================
  {
    subjectCode: 'DSA',
    subjectName: 'Data Structures and Algorithms',
    filename: '01-arrays-recursion-and-asymptotics.pdf',
    unit: 'Unit 1: Asymptotic Complexity, Arrays, Sparse Matrices, and Recursion',
    title: 'Arrays, Recursion, and Asymptotic Analysis',
    syllabusNote: 'Covers Big-O notation, row/column-major array addressing, sparse matrix triples, and recursion call stacks. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Big-O, Omega, and Theta Notation',
        body: 'Asymptotic notation characterizes algorithm growth as input size n increases. O(g(n)) gives an asymptotic upper bound, Omega(g(n)) gives a lower bound, and Theta(g(n)) bounds both tightly.'
      },
      {
        heading: '2. Contiguous Arrays and Address Calculation',
        body: 'Arrays support O(1) indexed access because memory locations are contiguous. For a 2D array A[M][N] stored in row-major order starting at base B with element size w, element A[i][j] sits at B + (i * N + j) * w.'
      },
      {
        heading: '3. Sparse Matrices via Triplet Representation',
        body: 'When most entries of an M x N matrix are zero, storing an explicit array wastes space. A compact triplet table stores (row, col, value) only for non-zero elements, saving space when non-zero count t satisfies 3(t + 1) < M * N.'
      },
      {
        heading: '4. Recursion vs Iteration',
        body: 'Recursion breaks a problem into smaller self-similar subproblems reaching a base case. Each nested invocation pushes an activation frame onto the call stack, risking stack overflow if depth grows linearly without tail-call optimization.',
        code: 'int binarySearchRec(int a[], int low, int high, int target) {\n  if (low > high) return -1;\n  int mid = low + (high - low) / 2;\n  if (a[mid] == target) return mid;\n  return (a[mid] < target) ? binarySearchRec(a, mid + 1, high, target)\n                           : binarySearchRec(a, low, mid - 1, target);\n}'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute address of A[3][4] in int A[5][6] (w = 4 bytes, Base = 2000, row-major).',
        steps: [
          'Step 1: Using 0-based indexing: offset = (3 * 6 + 4) = 22 elements.',
          'Step 2: Multiply by element size: 22 * 4 = 88 bytes.',
          'Step 3: Add to base address: 2000 + 88 = 2088.'
        ]
      },
      {
        problem: 'Example 2: Trace binarySearchRec on [4, 9, 14, 21, 35, 42] for target = 21.',
        steps: [
          'Step 1: low = 0, high = 5 -> mid = 2 -> a[2] = 14 < 21.',
          'Step 2: Recurse on right half: low = 3, high = 5 -> mid = 4 -> a[4] = 35 > 21.',
          'Step 3: Recurse on left half: low = 3, high = 3 -> mid = 3 -> a[3] = 21 == 21 -> return 3.'
        ]
      }
    ],
    summary: [
      'O(1) array indexing relies on arithmetic offset calculation from a base pointer.',
      'Nested dependent loops commonly give O(n^2) time; halving search space gives O(log n).',
      'Always write low + (high - low) / 2 to avoid signed integer overflow.',
      'Sparse matrix triplet representation cuts memory whenever zero entries dominate.',
      'Every recursive function needs a reachable base case and a converging parameter.'
    ],
    questions: [
      '1. Calculate the column-major address of B[2][3] in B[4][5] with Base = 1000 and w = 8 bytes.',
      '2. Compare fast transpose of a sparse matrix (O(cols + t)) against simple transpose (O(cols * t)).',
      '3. Determine the worst-case space complexity of recursive vs iterative binary search.',
      '4. Write a recursive C/Java/Python function to solve Tower of Hanoi for n disks and count moves.',
      '5. Rank in increasing growth order: n*log(n), 2^n, n^2, log(n), n!.'
    ]
  },
  {
    subjectCode: 'DSA',
    subjectName: 'Data Structures and Algorithms',
    filename: '02-stacks-queues-and-applications.pdf',
    unit: 'Unit 2: Stacks, Queues, Circular Buffers, and Expression Parsing',
    title: 'Stacks, Queues, and Applications',
    syllabusNote: 'Covers LIFO stacks, infix-to-postfix conversion, circular queues, and priority queues. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Stack ADT (LIFO)',
        body: 'A stack permits push (insert) and pop (remove) at one end called top, running in O(1) time. Stacks drive function-call activation records, undo history, balanced-parenthesis matching, and DFS traversal.'
      },
      {
        heading: '2. Infix, Postfix, and Evaluation',
        body: 'Postfix (Reverse Polish) eliminates parentheses and ambiguity. To evaluate postfix left-to-right: push operands onto a stack; upon an operator op, pop right operand b then left operand a, compute (a op b), and push back.',
        code: '// Postfix: 5 3 + 8 2 - *\n// Push 5, 3 -> "+" pops 3,5 -> pushes 8\n// Push 8, 2 -> "-" pops 2,8 -> pushes 6\n// "*" pops 6,8 -> pushes 48 (Result: 48)'
      },
      {
        heading: '3. Queue ADT (FIFO) and Circular Queues',
        body: 'A queue inserts at rear (enqueue) and removes from front (dequeue). In a linear fixed array, front advances without reusing freed slots; a circular queue wraps indices modulo capacity: next = (idx + 1) % CAP.'
      },
      {
        heading: '4. Deques and Priority Queues',
        body: 'A deque (double-ended queue) inserts/deletes at both ends. A priority queue serves the element with minimum (or maximum) key first, typically implemented efficiently with a binary heap.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Convert infix A + B * (C - D) / E to postfix.',
        steps: [
          'Step 1: Output A; push +.',
          'Step 2: Output B; push * (higher precedence than +).',
          'Step 3: Push (; output C; push -; output D.',
          'Step 4: Read ): pop and output - then discard (. Next read /: pop * (same precedence), push /, output E.',
          'Step 5: End of input: pop / then +. Final postfix: A B C D - * E / +.'
        ]
      },
      {
        problem: 'Example 2: Circular queue of capacity 5 with front = 3, rear = 1 after enqueue(99).',
        steps: [
          'Step 1: Full check in 1-slot-reserved circular queue: (rear + 1) % 5 == front? (1 + 1) % 5 = 2 != 3, so not full.',
          'Step 2: Advance rear: rear = (1 + 1) % 5 = 2.',
          'Step 3: Store q[2] = 99.'
        ]
      }
    ],
    summary: [
      'All core stack and circular queue operations complete in O(1) time.',
      'In postfix evaluation, watch operand order on subtraction and division: first popped is right operand.',
      'Modulo arithmetic prevents false overflow in array-backed circular queues.',
      'Keep one empty sentinel slot or an explicit count variable to distinguish empty vs full queues.',
      'Two stacks can simulate one FIFO queue in amortized O(1) time per operation.'
    ],
    questions: [
      '1. Evaluate the postfix expression: 6 2 3 + - 3 8 2 / + * 2 ^ 3 +.',
      '2. Convert infix (a + b) * c - (d - e) * (f + g) to both postfix and prefix.',
      '3. Write push() and pop() with overflow/underflow checks in C or Python.',
      '4. Why does a circular queue waste one slot unless a size counter is tracked?',
      '5. Describe how to verify balanced [], {}, and () brackets in O(n) time.'
    ]
  },
  {
    subjectCode: 'DSA',
    subjectName: 'Data Structures and Algorithms',
    filename: '03-linked-lists-and-hashing.pdf',
    unit: 'Unit 3: Linked Lists, Pointer Manipulation, and Hash Tables',
    title: 'Linked Lists and Hashing',
    syllabusNote: 'Covers singly, doubly, and circular linked lists plus hash collision resolution. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Singly Linked List Operations',
        body: 'Each node stores data and a next pointer. Insertion at head takes O(1); searching or inserting before a specific middle node takes O(n) traversal. Always update the new node next pointer before modifying predecessor pointers so references are not lost.',
        code: 'Node* reverseList(Node* head) {\n  Node *prev = NULL, *curr = head, *nxt = NULL;\n  while (curr != NULL) {\n    nxt = curr->next;\n    curr->next = prev;\n    prev = curr;\n    curr = nxt;\n  }\n  return prev;\n}'
      },
      {
        heading: '2. Doubly and Circular Linked Lists',
        body: 'Doubly linked nodes store both prev and next pointers, allowing O(1) deletion when the node pointer is already known and bidirectional traversal. Circular lists point the tail node back to head (ideal for round-robin scheduling).'
      },
      {
        heading: '3. Hash Functions and Load Factor',
        body: 'A hash table maps keys into slots [0..m-1] via h(k) = k mod m (choosing prime m avoids patterns). Load factor alpha = n / m governs collision frequency.'
      },
      {
        heading: '4. Collision Resolution: Chaining vs Open Addressing',
        body: 'Separate chaining keeps a linked list at each bucket. Open addressing probes alternate slots directly in the array: linear probing h_i = (h(k) + i) mod m suffers primary clustering; quadratic probing and double hashing reduce clustering.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Insert keys [22, 15, 29, 8] into hash table of size m = 7 using linear probing.',
        steps: [
          'Step 1: h(22) = 22 mod 7 = 1 -> slot 1 = 22.',
          'Step 2: h(15) = 15 mod 7 = 1 -> occupied -> probe slot 2 -> slot 2 = 15.',
          'Step 3: h(29) = 29 mod 7 = 1 -> slots 1, 2 occupied -> slot 3 = 29.',
          'Step 4: h(8) = 8 mod 7 = 1 -> slots 1, 2, 3 occupied -> slot 4 = 8.'
        ]
      },
      {
        problem: 'Example 2: Detect whether a singly linked list has a cycle in O(1) extra space.',
        steps: [
          'Step 1: Maintain slow = head and fast = head.',
          'Step 2: Move slow one step (slow = slow->next) and fast two steps (fast = fast->next->next).',
          'Step 3: If fast reaches NULL, no cycle exists; if slow == fast, a cycle is detected.'
        ]
      }
    ],
    summary: [
      'Linked lists trade contiguous O(1) random indexing for O(1) pointer insertion/deletion once positioned.',
      'Dummy sentinel head nodes eliminate special cases when inserting/deleting at position 0.',
      'Open-addressed deletions require a TOMBSTONE marker so probe chains do not break prematurely.',
      'Rehashing doubles capacity and re-inserts items when load factor alpha exceeds ~0.7.',
      'Double hashing uses a second nonzero-step hash function to break primary and secondary clustering.'
    ],
    questions: [
      '1. Write a function to delete all occurrences of key k from a doubly linked list.',
      '2. Explain how two sorted singly linked lists are merged in O(n + m) time and O(1) extra nodes.',
      '3. Given m = 11 and h(k) = k mod 11, insert [12, 44, 13, 88, 23, 94, 11] using separate chaining.',
      '4. Why must a hash table delete marker (tombstone) be distinguished from EMPTY during search?',
      '5. How do you find the middle element of a singly linked list in a single pass?'
    ]
  },
  {
    subjectCode: 'DSA',
    subjectName: 'Data Structures and Algorithms',
    filename: '04-trees-graphs-and-heaps.pdf',
    unit: 'Unit 4: Binary Search Trees, AVL Rotations, Heaps, and Graph Traversals',
    title: 'Trees, Balanced BSTs, Heaps, and Graphs',
    syllabusNote: 'Covers BST operations, AVL rotations, binary heaps, and BFS/DFS traversals. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Binary Tree Traversals and BST Property',
        body: 'In a Binary Search Tree (BST), left subtree keys are strictly less than the root key and right subtree keys are greater. Preorder (Root-L-R), Inorder (L-Root-R, producing sorted sequence on BSTs), Postorder (L-R-Root), and Level-order (BFS) visit all nodes in O(n).'
      },
      {
        heading: '2. AVL Trees and Four Rotations',
        body: 'Skewed BSTs degrade to O(n) height. An AVL tree maintains balance factor BF = height(L) - height(R) in {-1, 0, +1} via single LL/RR and double LR/RL rotations, guaranteeing O(log n) search, insert, and delete.'
      },
      {
        heading: '3. Binary Heaps and Array Mapping',
        body: 'A binary max-heap is a complete binary tree where every parent >= children. Stored in a 0-indexed array: parent(i) = (i - 1)/2, left(i) = 2i + 1, right(i) = 2i + 2. Building a heap bottom-up takes O(n) time.'
      },
      {
        heading: '4. Graph Representations: Adjacency List vs Matrix',
        body: 'An adjacency matrix uses O(V^2) space with O(1) edge check, suited to dense graphs. An adjacency list uses O(V + E) space and powers O(V + E) BFS (using a queue, finding unweighted shortest paths) and DFS (using a stack/recursion, detecting cycles).',
        code: '// Iterative DFS / BFS skeleton uses a visited[] array\n// BFS pushes start into Queue, loops while !empty(), visits unvisited neighbors'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace BST deletion of node 50 when 50 has both left and right children.',
        steps: [
          'Step 1: Find the inorder successor (smallest node in the right subtree of 50), say 55.',
          'Step 2: Copy value 55 into node 50.',
          'Step 3: Recursively delete 55 from the right subtree (55 has at most a right child, making removal trivial).'
        ]
      },
      {
        problem: 'Example 2: Insert [10, 20, 30] into an initially empty AVL tree.',
        steps: [
          'Step 1: Insert 10, then 20 (root BF = -1), then 30 -> right-skewed chain 10 -> 20 -> 30.',
          'Step 2: Node 10 now has BF = -2 (RR imbalance).',
          'Step 3: Perform a single left rotation at 10: 20 becomes root with left child 10 and right child 30 (all BFs = 0).'
        ]
      }
    ],
    summary: [
      'Inorder traversal of any valid BST visits keys in non-decreasing sorted order.',
      'Deleting a 2-child BST node replaces it with its inorder successor or inorder predecessor.',
      'AVL rotations preserve the BST ordering property while restoring O(log n) height.',
      'Bottom-up heapify builds a heap in O(n), faster than n repeated O(log n) insertions.',
      'BFS finds shortest hop paths in unweighted graphs; DFS classifies tree/back edges.'
    ],
    questions: [
      '1. Construct the BST formed by inserting [45, 25, 65, 15, 35, 55, 75, 30] and write its postorder traversal.',
      '2. Explain when an AVL tree needs a Left-Right (LR) double rotation vs a single LL rotation.',
      '3. Convert the array [4, 10, 3, 5, 1] into a max-heap using bottom-up heapify.',
      '4. Perform BFS and DFS starting from vertex A on a 6-vertex graph of your choice.',
      '5. Why does Dijkstra algorithm fail or misbehave when edge weights can be negative?'
    ]
  },

  // ================= DDCO =================
  {
    subjectCode: 'DDCO',
    subjectName: 'Digital Design and Computer Organization',
    filename: '01-boolean-algebra-and-kmaps.pdf',
    unit: 'Unit 1: Number Systems, Boolean Algebra, and Karnaugh Maps',
    title: 'Boolean Algebra and K-Map Minimization',
    syllabusNote: 'Covers two complement arithmetic, SOP/POS canonical forms, and 3-4 variable K-maps with don\'t cares. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Signed Representation: Two\'s Complement',
        body: 'An n-bit two\'s complement number represents range [-2^(n-1), 2^(n-1) - 1]. Negating x works by inverting all bits and adding 1 (~x + 1). Addition handles signed and unsigned bits identically, with signed overflow flagged when carry-in to MSB differs from carry-out.'
      },
      {
        heading: '2. Canonical SOP and POS Forms',
        body: 'Sum of Products (SOP) sums minterms (m_i) where output f = 1. Product of Sums (POS) multiplies maxterms (M_i) where f = 0. Universal gates NAND and NOR can synthesize any Boolean expression alone.'
      },
      {
        heading: '3. Karnaugh Maps (K-Maps)',
        body: 'K-maps arrange minterms in Gray-code order so adjacent cells differ by only one literal. Grouping power-of-two rectangles (1, 2, 4, 8, 16) eliminates variables that appear both complemented and uncomplemented inside the group.'
      },
      {
        heading: '4. Don\'t-Care Conditions (X)',
        body: 'Input combinations that never occur (such as invalid BCD codes 10-15) can be marked as X. Include X cells inside prime implicant loops ONLY when doing so creates a larger group (fewer literals); never create a loop made purely of X cells.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute 18 - 25 in 6-bit two\'s complement.',
        steps: [
          'Step 1: +18 in 6 bits = 010010. +25 in 6 bits = 011001.',
          'Step 2: Take two\'s complement of +25: invert 100110, add 1 -> 100111 (-25).',
          'Step 3: Add: 010010 + 100111 = 111001.',
          'Step 4: Sign bit is 1 (negative); invert and add 1 -> 000110 + 1 = 000111 (7), so result is -7.'
        ]
      },
      {
        problem: 'Example 2: Simplify f(A, B, C, D) = Sum_m(0, 1, 2, 3, 8, 9, 10, 11).',
        steps: [
          'Step 1: Plot eight 1s across row A=0,B=0 (0..3) and row A=1,B=0 (8..11).',
          'Step 2: Wrap top and bottom rows together to form one 8-cell octet covering B = 0.',
          'Step 3: Variables A, C, D all vary across the octet and cancel -> simplified SOP is f = B\'.'
        ]
      }
    ],
    summary: [
      'Two\'s complement has a single unique zero and turns subtraction into addition.',
      'Adjacent K-map cells obey 1-bit Gray code transitions including wrap-around edges.',
      'A group of 2^k cells in an n-variable K-map leaves (n - k) literals in its product term.',
      'Identify essential prime implicants first (cells covered by only one maximal group).',
      'NAND-NAND realizes two-level SOP; NOR-NOR realizes two-level POS.'
    ],
    questions: [
      '1. Convert decimal -42 into 8-bit two\'s complement and verify signed addition (-42 + 19).',
      '2. Minimize f(A,B,C,D) = Sum_m(1,3,7,11,15) + d(0,2,5) using a K-map.',
      '3. Draw the two-level all-NAND implementation of Y = A*B + C\'*D.',
      '4. Distinguish between prime implicant and essential prime implicant with an example.',
      '5. Write the canonical POS of f(x, y, z) = x + y\'*z.'
    ]
  },
  {
    subjectCode: 'DDCO',
    subjectName: 'Digital Design and Computer Organization',
    filename: '02-combinational-circuits-and-adders.pdf',
    unit: 'Unit 2: Combinational Building Blocks and Arithmetic Circuits',
    title: 'Combinational Circuits and Adders',
    syllabusNote: 'Covers multiplexers, decoders, encoders, ripple-carry vs look-ahead adders. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Multiplexers (MUX) and Demultiplexers',
        body: 'A 2^n-to-1 MUX routes one of 2^n data lines to a single output using n select bits. Any Boolean function of n variables can be implemented directly with a 2^(n-1)-to-1 MUX by feeding (n-1) variables to select lines and 0, 1, A, or A\' to data inputs.'
      },
      {
        heading: '2. Decoders and Priority Encoders',
        body: 'An n-to-2^n decoder activates exactly one output line matching its n-bit binary input (generating all 2^n minterms). A priority encoder outputs the binary index of the highest-priority active input line, handling simultaneous requests.'
      },
      {
        heading: '3. Half Adder, Full Adder, and Ripple-Carry Adder',
        body: 'A Half Adder adds two bits producing Sum = A XOR B and Carry = A * B. A Full Adder accepts Cin with Sum = A XOR B XOR Cin and Cout = A*B + Cin*(A XOR B). Chaining n Full Adders forms a ripple-carry adder whose delay grows as O(n).'
      },
      {
        heading: '4. Carry Look-Ahead Adder (CLA)',
        body: 'Defining generate G_i = A_i * B_i and propagate P_i = A_i XOR B_i lets every carry bit C_(i+1) = G_i + P_i*C_i be computed directly from inputs in two logic levels, reducing O(n) carry delay to O(1) across blocks.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Implement f(A, B, C) = Sum_m(1, 3, 5, 6) using a 4-to-1 MUX with selects A, B.',
        steps: [
          'Step 1: Pair minterms by (A, B): (00 -> 0,1), (01 -> 2,3), (10 -> 4,5), (11 -> 6,7).',
          'Step 2: For (A,B)=00, m1=1 so I0 = C. For (0,1), m3=1 so I1 = C.',
          'Step 3: For (1,0), m5=1 so I2 = C. For (1,1), m6=1, m7=0 so I3 = C\'.',
          'Step 4: Connect A -> S1, B -> S0, I0=I1=I2=C, and I3=C\'.'
        ]
      },
      {
        problem: 'Example 2: Write carry equations C_1 and C_2 for a 4-bit CLA.',
        steps: [
          'Step 1: C_1 = G_0 + P_0*C_0.',
          'Step 2: Substitute C_1 into C_2 = G_1 + P_1*C_1 = G_1 + P_1*G_0 + P_1*P_0*C_0.'
        ]
      }
    ],
    summary: [
      'Combinational outputs depend solely on current inputs without memory feedback.',
      'An active-high n-to-2^n decoder plus an OR gate realizes any n-variable SOP function.',
      'XOR with a control bit M turns a ripple adder into a unified adder/subtractor (Cin = M).',
      'Carry look-ahead eliminates serial carry propagation latency at the cost of extra gate fan-in.',
      '7-segment BCD decoders convert 4-bit digits 0..9 into segment drive lines a..g.'
    ],
    questions: [
      '1. Implement a Full Adder using a 3-to-8 decoder and two OR gates.',
      '2. Show how an n-bit 2s complement adder/subtractor detects signed overflow.',
      '3. Design a 1-bit magnitude comparator producing A > B, A = B, and A < B.',
      '4. Draw a 16-to-1 MUX built hierarchically from five 4-to-1 MUX blocks.',
      '5. Why do practical 64-bit ALUs split CLA into 4-bit or 8-bit hierarchical groups?'
    ]
  },
  {
    subjectCode: 'DDCO',
    subjectName: 'Digital Design and Computer Organization',
    filename: '03-sequential-circuits-and-fsm.pdf',
    unit: 'Unit 3: Latches, Flip-Flops, Counters, and Finite State Machines',
    title: 'Sequential Circuits, Flip-Flops, and FSMs',
    syllabusNote: 'Covers SR/D/JK/T flip-flops, registers, ripple vs synchronous counters, and Mealy/Moore FSM design. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Latches vs Edge-Triggered Flip-Flops',
        body: 'A latch is level-sensitive and transparent whenever Enable = 1, risking race-around oscillations. Edge-triggered flip-flops sample inputs only on a rising (or falling) clock transition, enforcing clean synchronous timing.'
      },
      {
        heading: '2. Flip-Flop Excitation Tables (D, T, JK)',
        body: 'D flip-flop obeys Q(next) = D. T flip-flop toggles when T = 1 (Q(next) = T XOR Q). JK solves the forbidden SR = 11 condition by toggling Q(next) = !Q when J = K = 1.'
      },
      {
        heading: '3. Shift Registers and Counters',
        body: 'Chaining D flip-flops forms SISO/SIPO/PISO/PIPO shift registers. Ripple (asynchronous) counters clock each stage from the previous output, accumulating propagation delay; synchronous counters share a single common clock.'
      },
      {
        heading: '4. Moore vs Mealy Finite State Machines',
        body: 'Moore machine outputs depend strictly on present state (glitch-free, one cycle delay on input). Mealy machine outputs depend on both present state and current inputs (often fewer states, responds in same clock period).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Design a synchronous mod-4 binary up-counter (00 -> 01 -> 10 -> 11 -> 00) using T flip-flops.',
        steps: [
          'Step 1: Two bits Q1 Q0 cover 4 states.',
          'Step 2: LSB Q0 toggles on every clock pulse -> T0 = 1.',
          'Step 3: MSB Q1 toggles only when Q0 = 1 -> T1 = Q0.'
        ]
      },
      {
        problem: 'Example 2: Determine minimum flip-flops needed for a 10-state BCD counter and unused states.',
        steps: [
          'Step 1: Need 2^n >= 10 -> n = 4 flip-flops (16 total binary codes).',
          'Step 2: States 0000..1001 are valid; 6 unused codes (1010..1111) should map back to 0000 to avoid lockup.'
        ]
      }
    ],
    summary: [
      'Setup time t_su and hold time t_h specify how long D must stay stable around the clock edge.',
      'Maximum clock frequency f_max <= 1 / (t_clk_to_q + t_comb + t_su).',
      'Synchronous counters avoid cumulative ripple delays and false decoded glitches.',
      'State minimization merges equivalent states that share outputs and transition targets.',
      'Johnson counter with n flip-flops cycles through 2n distinct states.'
    ],
    questions: [
      '1. Derive the characteristic and excitation tables for a JK flip-flop.',
      '2. Draw the Moore state diagram for a serial sequence detector matching overlapping "101".',
      '3. Convert a D flip-flop to behave as a T flip-flop using external XOR logic.',
      '4. Given t_pcq = 2ns, t_comb = 5ns, and t_su = 1ns, calculate maximum synchronous clock frequency.',
      '5. Why does a ring counter with 4 flip-flops produce only 4 unique states while a 4-bit binary counter produces 16?'
    ]
  },
  {
    subjectCode: 'DDCO',
    subjectName: 'Digital Design and Computer Organization',
    filename: '04-datapath-control-and-memory-hierarchy.pdf',
    unit: 'Unit 4: Instruction Execution, Single-Cycle Datapath, Control, and Memory',
    title: 'Datapath, Control Unit, and Memory Hierarchy',
    syllabusNote: 'Covers fetch-decode-execute cycle, hardwired vs microprogrammed control, cache mapping, and I/O basics. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Stored-Program Execution Cycle',
        body: 'The CPU repeats Fetch (PC -> MAR, fetch instruction into IR, PC += 4), Decode (read opcode and register operands), Execute (ALU operation or effective address), Memory access (LOAD/STORE), and Writeback (update destination register).'
      },
      {
        heading: '2. Hardwired vs Microprogrammed Control',
        body: 'Hardwired control uses fast combinational/FSM logic suited to RISC ISAs with fixed-width instructions. Microprogrammed control stores sequences of micro-instructions in a control ROM, easing complex CISC instruction decoding at slight speed cost.'
      },
      {
        heading: '3. Cache Memory and Mapping Policies',
        body: 'Caches exploit temporal and spatial locality. Direct-mapped places block B strictly into line (B mod L), simple but prone to conflict misses; N-way set-associative lets B sit in any of N lines within set (B mod S); fully associative allows any line.'
      },
      {
        heading: '4. Write Policies and Interrupts',
        body: 'Write-through updates cache and RAM together; write-back defers RAM updates until dirty eviction (requiring a dirty bit). Interrupts let I/O devices signal the CPU asynchronously rather than wasting cycles in busy-wait polling.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Split a 32-bit byte address for a 64 KB direct-mapped cache with 64-byte blocks.',
        steps: [
          'Step 1: Block size = 64 bytes = 2^6 -> Byte offset = 6 bits.',
          'Step 2: Number of cache lines = 64 KB / 64 B = 1024 = 2^10 -> Index = 10 bits.',
          'Step 3: Remaining upper bits = 32 - 10 - 6 = 16 Tag bits.'
        ]
      },
      {
        problem: 'Example 2: Calculate Average Memory Access Time (AMAT) with Hit Time = 1 cycle, Miss Rate = 5%, Miss Penalty = 40 cycles.',
        steps: [
          'Step 1: AMAT = Hit Time + Miss Rate * Miss Penalty.',
          'Step 2: AMAT = 1 + 0.05 * 40 = 1 + 2.0 = 3.0 cycles.'
        ]
      }
    ],
    summary: [
      'A single-cycle CPU clocks at the latency of its slowest instruction (usually LOAD).',
      'Spatial locality justifies fetching whole multi-byte cache blocks (lines) at once.',
      'Increasing associativity reduces conflict misses at the expense of parallel tag comparators.',
      'DMA transfers bulk disk/network data directly to RAM without stalling the CPU per byte.',
      'Little-endian stores the least significant byte at the lowest memory address.'
    ],
    questions: [
      '1. Find Tag, Set, and Offset bit widths for a 32 KB 4-way set-associative cache with 32-byte blocks on a 32-bit machine.',
      '2. Compare memory-mapped I/O with isolated (port-mapped) I/O.',
      '3. Trace control signals (RegWrite, ALUSrc, MemRead, MemWrite) for a LOAD vs an ADD instruction.',
      '4. Contrast polling, interrupt-driven I/O, and Direct Memory Access (DMA).',
      '5. Why does write-back cache need a dirty bit while write-through does not?'
    ]
  },

  // ================= OOP =================
  {
    subjectCode: 'OOP',
    subjectName: 'Object Oriented Programming',
    filename: '01-classes-objects-and-encapsulation.pdf',
    unit: 'Unit 1: OOP Principles, Classes, Constructors, and Encapsulation',
    title: 'Classes, Objects, and Encapsulation',
    syllabusNote: 'Examples use standard Java/C++ OOP syntax (note memory/syntax differences in your course language). Check against your syllabus.',
    concepts: [
      {
        heading: '1. Classes, Objects, and State vs Behavior',
        body: 'A class is a blueprint specifying fields (state) and methods (behavior). An object is an instantiated entity with its own memory state. Encapsulation bundles data and methods together while hiding internal fields behind private access.'
      },
      {
        heading: '2. Constructors and Overloading',
        body: 'Constructors share the class name, have no return type, and initialize valid object invariants upon creation. Overloading defines multiple constructors or methods sharing a name with distinct parameter lists (compile-time polymorphism).',
        code: 'class BankAccount {\n  private double balance;\n  public BankAccount(double initial) {\n    if (initial < 0) throw new IllegalArgumentException();\n    this.balance = initial;\n  }\n  public double getBalance() { return balance; }\n}'
      },
      {
        heading: '3. Static Members and the "this" Reference',
        body: 'Instance variables belong per object, while static variables belong to the class and are shared across all instances (e.g., object counter). The "this" keyword resolves ambiguity between parameter names and instance fields.'
      },
      {
        heading: '4. Defensive Accessors and Immutability',
        body: 'Getters and setters validate invariants instead of exposing public mutable fields. Immutable classes (final class, private final fields, no mutator setters) naturally ensure thread safety.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace static vs instance field behavior when two Student objects are created.',
        steps: [
          'Step 1: static int count = 0 is stored once on the Student class.',
          'Step 2: s1 = new Student("Asha") increments count to 1; s1.name = "Asha".',
          'Step 3: s2 = new Student("Ravi") increments count to 2; s1.name stays "Asha", while Student.count reads 2 for both.'
        ]
      },
      {
        problem: 'Example 2: Explain constructor chaining with this(...).',
        steps: [
          'Step 1: No-arg constructor Rectangle() invokes this(1, 1) as its very first statement.',
          'Step 2: Two-arg constructor validates width and height once, preventing duplicated validation logic.'
        ]
      }
    ],
    summary: [
      'Encapsulation protects invariants by forcing field edits through validated methods.',
      'Method overloading is resolved at compile time based strictly on parameter signatures (not return type alone).',
      'Static methods cannot directly read non-static instance fields because no "this" object exists.',
      'Always copy mutable arrays or dates before returning them from getters to preserve encapsulation.',
      'Prefer composition ("has-a") when an object simply uses another helper rather than specializing it.'
    ],
    questions: [
      '1. Why should data fields generally be private even when public getters and setters exist?',
      '2. Can two methods in the same class differ ONLY in their return type? Explain why or why not.',
      '3. Write a Vector2D class with a copy constructor and a static dot(Vector2D a, Vector2D b) method.',
      '4. Explain what garbage collection (Java) vs destructors (C++) accomplish when objects go out of scope.',
      '5. Differentiate composition ("has-a") from inheritance ("is-a") using Car and Engine.'
    ]
  },
  {
    subjectCode: 'OOP',
    subjectName: 'Object Oriented Programming',
    filename: '02-inheritance-and-polymorphism.pdf',
    unit: 'Unit 2: Inheritance Hierarchies, Method Overriding, and Dynamic Dispatch',
    title: 'Inheritance and Runtime Polymorphism',
    syllabusNote: 'Covers extends/super chaining, method overriding, dynamic dispatch, and upcasting. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Single, Multilevel, and Hierarchical Inheritance',
        body: 'Inheritance lets a subclass reuse and specialize fields and non-private methods of a superclass ("is-a"). Subclass constructors must invoke super(...) first to initialize the inherited parent portion.'
      },
      {
        heading: '2. Overriding vs Overloading',
        body: 'Method overriding redefines an inherited instance method with the SAME signature in a subclass, enabling specialized runtime behavior. Access visibility cannot be tightened in the overriding method.'
      },
      {
        heading: '3. Dynamic Method Dispatch (Runtime Polymorphism)',
        body: 'When a superclass reference points to a subclass object (Shape s = new Circle(5)), calling s.area() looks up the actual runtime object type (Circle) via its virtual method table (vtable) rather than the declared reference type.',
        code: 'class Shape { double area() { return 0; } }\nclass Circle extends Shape {\n  double r; Circle(double r) { this.r = r; }\n  @Override double area() { return Math.PI * r * r; }\n}\n// Shape s = new Circle(2); -> s.area() calls Circle.area()'
      },
      {
        heading: '4. Liskov Substitution and the Fragile Base Class',
        body: 'Every subclass must safely fulfill all behavioral contracts promised by its base class so client code accepting Shape works smoothly with Circle, Square, or Triangle without type checks.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace constructor execution order for A -> B -> C where C extends B extends A.',
        steps: [
          'Step 1: Calling new C() jumps first to C constructor, which invokes super() (B).',
          'Step 2: B invokes super() (A). A runs to completion first.',
          'Step 3: Then B body executes, followed by C body last.'
        ]
      },
      {
        problem: 'Example 2: Explain why Shape[] arr can compute totalArea(arr) cleanly.',
        steps: [
          'Step 1: arr holds mixed instances (Circle, Rectangle, Triangle) typed uniformly as Shape.',
          'Step 2: Loop adds s.area(); JVM/C++ vtable resolves each exact implementation at runtime with zero switch/if-else branches.'
        ]
      }
    ],
    summary: [
      'super(...) initializes the base state; super.method() calls an overridden base implementation.',
      'Private, static, and final methods cannot be overridden polymorphically.',
      'Dynamic dispatch decides WHICH overridden method runs based on the object created by "new".',
      'Fields in Java/C++ are NOT polymorphic: field access resolves from the reference type at compile time.',
      'Multiple class inheritance causes the diamond ambiguity problem, avoided by Java interfaces or C++ virtual inheritance.'
    ],
    questions: [
      '1. Trace what prints when a Parent variable holds a Child object and both define static greet() vs instance show().',
      '2. Why are constructors not inherited by subclasses?',
      '3. Explain the role of virtual / @Override keywords in C++ and Java.',
      '4. What happens during unsafe downcasting, and how do instanceof / dynamic_cast guard it?',
      '5. Design an Employee -> SalariedEmployee / HourlyEmployee hierarchy computing weekly pay polymorphically.'
    ]
  },
  {
    subjectCode: 'OOP',
    subjectName: 'Object Oriented Programming',
    filename: '03-abstraction-interfaces-and-generics.pdf',
    unit: 'Unit 3: Abstract Classes, Interfaces, Packages, and Generic Programming',
    title: 'Abstraction, Interfaces, and Generics',
    syllabusNote: 'Covers abstract classes vs interfaces, multiple interface implementation, and type-safe generics/templates. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Abstract Classes vs Interfaces',
        body: 'An abstract class can combine concrete helper methods, instance fields, constructors, and abstract signatures; subclasses extend at most one abstract class. An interface defines a pure behavioral contract (abstract and default methods) and supports implementing multiple interfaces cleanly.'
      },
      {
        heading: '2. Programming to an Interface',
        body: 'Declaring variables with interface types (List<String> items = new ArrayList<>()) decouples calling logic from a concrete storage class so implementations can swap effortlessly.'
      },
      {
        heading: '3. Generics and Type Safety',
        body: 'Generic classes and methods parameterize data types (<T>) to catch type mismatches at compile time instead of unsafe Object casts throwing ClassCastException at runtime.',
        code: 'class Box<T> {\n  private T value;\n  public void set(T v) { this.value = v; }\n  public T get() { return value; }\n}\nBox<Integer> b = new Box<>();\nb.set(42); // Compile error if b.set("text") is attempted'
      },
      {
        heading: '4. Bounded Type Parameters and Packages',
        body: 'Bounds like <T extends Comparable<T>> guarantee any chosen T supports compareTo(). Packages organize related classes into clean namespaces and govern package-private and protected visibility.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Implement Printable and Comparable<Book> on a Book class.',
        steps: [
          'Step 1: Declare class Book implements Printable, Comparable<Book>.',
          'Step 2: Provide concrete printDetails() from Printable and compareTo(Book other) sorting by ISBN or title.',
          'Step 3: Standard Arrays.sort or Collections.sort now sort Book arrays automatically.'
        ]
      },
      {
        problem: 'Example 2: Write a generic swap(T[] arr, int i, int j) helper method.',
        steps: [
          'Step 1: Syntax: public static <T> void swap(T[] arr, int i, int j).',
          'Step 2: Body swaps elements using T tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp, making it reusable across String[], Student[], etc.'
        ]
      }
    ],
    summary: [
      'Abstract classes cannot be instantiated directly with "new"; they serve as partial base templates.',
      'Use an abstract class to share common state ("is-a" family); use interfaces for capabilities ("can-do" like Comparable, Serializable).',
      'Generics eliminate unsafe runtime casting bugs via compile-time type checking.',
      'In Java, primitive types like int use wrapper classes (Integer) inside generic type arguments.',
      'Encapsulating contracts in packages keeps large multi-file codebases modular.'
    ],
    questions: [
      '1. List four structural differences between an abstract class and an interface.',
      '2. Explain why multiple inheritance of interfaces does not trigger the C++ diamond data conflict.',
      '3. Write a generic Pair<K, V> class with getters and an equals check.',
      '4. How does a bounded generic <T extends Number> allow calling doubleValue() safely inside a generic class?',
      '5. Give two examples from the standard library where "programming to an interface" improves flexibility.'
    ]
  },
  {
    subjectCode: 'OOP',
    subjectName: 'Object Oriented Programming',
    filename: '04-exceptions-collections-and-file-io.pdf',
    unit: 'Unit 4: Exception Handling, Standard Collections, and File I/O',
    title: 'Exception Handling, Collections, and File I/O',
    syllabusNote: 'Covers try-catch-finally, checked vs unchecked exceptions, Lists/Sets/Maps, and buffered resource cleanup. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Exception Hierarchy and try-catch-finally',
        body: 'Exceptions separate normal algorithm logic from error recovery. try wraps risky code, specific catch blocks handle matching failure types (most specific first), and finally (or try-with-resources) ALWAYS executes to release file handles or locks.'
      },
      {
        heading: '2. Checked vs Unchecked Exceptions and Custom Exceptions',
        body: 'Checked exceptions (e.g., IOException) force callers to either catch or declare "throws"; unchecked RuntimeExceptions (e.g., NullPointerException, IndexOutOfBoundsException) reflect logic defects. Domain errors often define custom exceptions extending Exception.',
        code: 'try (BufferedReader br = new BufferedReader(new FileReader("data.txt"))) {\n  String line;\n  while ((line = br.readLine()) != null) { process(line); }\n} catch (IOException e) {\n  System.err.println("Read failed: " + e.getMessage());\n}'
      },
      {
        heading: '3. Core Collection Interfaces: List, Set, Map',
        body: 'List (ArrayList, LinkedList) preserves insertion order and allows duplicates. Set (HashSet, TreeSet) enforces uniqueness. Map (HashMap, TreeMap) stores key-value pairs with O(1) average hash lookup.'
      },
      {
        heading: '4. equals() and hashCode() Contract',
        body: 'Any class used as a HashSet element or HashMap key MUST ensure: whenever a.equals(b) is true, a.hashCode() == b.hashCode(). Overriding equals without hashCode causes lookups to miss matching keys!'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Count word frequencies in a text array using HashMap.',
        steps: [
          'Step 1: Initialize Map<String, Integer> freq = new HashMap<>().',
          'Step 2: Loop through words: freq.put(w, freq.getOrDefault(w, 0) + 1).',
          'Step 3: Runs in O(n) average time across all words.'
        ]
      },
      {
        problem: 'Example 2: Trace catch ordering bug: catch(Exception e) before catch(IOException e).',
        steps: [
          'Step 1: Since IOException extends Exception, catch(Exception e) intercepts every exception first.',
          'Step 2: Compiler rejects catch(IOException e) as unreachable code; always place subclass catches before parent catches.'
        ]
      }
    ],
    summary: [
      'Always close files and sockets via try-with-resources or RAII destructors.',
      'Order catch blocks from most specific exception class to most general.',
      'Never swallow exceptions silently with an empty catch block; log or rethrow cleanly.',
      'Always override hashCode() whenever you override equals().',
      'Choose ArrayList for random indexing, HashSet for O(1) membership, and TreeMap for sorted keys.'
    ],
    questions: [
      '1. Trace execution of a try-catch-finally block when the try block throws an unhandled exception.',
      '2. Explain the equals() / hashCode() contract and demonstrate what fails if hashCode() is omitted.',
      '3. Create a custom InsufficientBalanceException class and throw it from withdraw().',
      '4. Compare ArrayList vs LinkedList vs HashSet for searching, appending, and memory overhead.',
      '5. Why is BufferedReader substantially faster than reading a file one byte at a time?'
    ]
  },

  // ================= PSTAT =================
  {
    subjectCode: 'PSTAT',
    subjectName: 'Probability and Statistics',
    filename: '01-descriptive-stats-and-probability-axioms.pdf',
    unit: 'Unit 1: Descriptive Statistics, Conditional Probability, and Bayes Theorem',
    title: 'Descriptive Statistics and Probability Axioms',
    syllabusNote: 'Covers mean/variance, Kolmogorov axioms, conditional probability, independence, and Bayes rule. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Measures of Center and Spread',
        body: 'Sample mean x_bar measures arithmetic average, whereas median resists extreme outliers. Sample variance s^2 = sum((x_i - x_bar)^2) / (n - 1) and standard deviation s quantify dispersion around the mean.'
      },
      {
        heading: '2. Kolmogorov Axioms of Probability',
        body: 'For sample space S: (1) 0 <= P(E) <= 1; (2) P(S) = 1; (3) for mutually exclusive events E1, E2, ..., P(union E_i) = sum P(E_i). Consequently P(E^c) = 1 - P(E) and P(A U B) = P(A) + P(B) - P(A intersect B).'
      },
      {
        heading: '3. Conditional Probability and Independence',
        body: 'Given P(B) > 0, conditional probability P(A | B) = P(A intersect B) / P(B). Events A and B are independent if knowing B leaves P(A) unchanged: P(A | B) = P(A), equivalently P(A intersect B) = P(A) * P(B).'
      },
      {
        heading: '4. Law of Total Probability and Bayes Theorem',
        body: 'If {B_1, ..., B_k} partitions S, P(A) = sum P(A | B_i) * P(B_i). Bayes Theorem updates prior belief P(B_j) after observing evidence A: P(B_j | A) = P(A | B_j) * P(B_j) / sum_i P(A | B_i) * P(B_i).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute sample mean, sample variance, and median of [4, 7, 9, 10, 15].',
        steps: [
          'Step 1: Sorted already; middle item median = 9. Mean = (4 + 7 + 9 + 10 + 15) / 5 = 45 / 5 = 9.',
          'Step 2: Squared deviations: (4-9)^2 + (7-9)^2 + 0 + (10-9)^2 + (15-9)^2 = 25 + 4 + 0 + 1 + 36 = 66.',
          'Step 3: Sample variance s^2 = 66 / (5 - 1) = 16.5; standard deviation s = sqrt(16.5) ~ 4.06.'
        ]
      },
      {
        problem: 'Example 2: Machine A makes 60% of chips (2% defective); Machine B makes 40% (5% defective). Given a randomly picked chip is defective (D), find P(Machine B | D).',
        steps: [
          'Step 1: Total probability P(D) = 0.60 * 0.02 + 0.40 * 0.05 = 0.012 + 0.020 = 0.032.',
          'Step 2: Bayes Theorem: P(B | D) = 0.020 / 0.032 = 20 / 32 = 0.625 (62.5%).'
        ]
      }
    ],
    summary: [
      'Use median and IQR for skewed distributions; use mean and SD for symmetric datasets.',
      'Sample variance divides by (n - 1) (Bessel correction) to stay unbiased.',
      'Mutually exclusive nonzero events CANNOT be independent: P(A intersect B) = 0 != P(A)P(B).',
      'Bayes Theorem swaps P(Evidence | Hypothesis) into posterior P(Hypothesis | Evidence).',
      'Always verify whether base rates (priors) dominate false-positive test scenarios.'
    ],
    questions: [
      '1. Find mean, median, and sample standard deviation of [12, 14, 15, 18, 21, 40].',
      '2. Show that if P(A) = 0.4, P(B) = 0.5, and P(A U B) = 0.7, then A and B are independent.',
      '3. A spam filter flags 95% of spam and 3% of valid mail; 20% of mail is spam. Find P(Spam | Flagged).',
      '4. Prove P(A intersect B) >= P(A) + P(B) - 1 (Bonferroni inequality).',
      '5. Two fair dice are rolled. Find P(sum = 8 | first die > 3).'
    ]
  },
  {
    subjectCode: 'PSTAT',
    subjectName: 'Probability and Statistics',
    filename: '02-random-variables-and-distributions.pdf',
    unit: 'Unit 2: Random Variables, Expectation, Binomial, Poisson, and Normal Laws',
    title: 'Random Variables and Probability Distributions',
    syllabusNote: 'Covers PMF/PDF/CDF, expectation, variance, Binomial, Poisson, Exponential, and Normal distributions. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Discrete vs Continuous Random Variables',
        body: 'A discrete RV X has a Probability Mass Function (PMF) p(x) = P(X = x) summing to 1. A continuous RV has a Probability Density Function (PDF) f(x) >= 0 integrating to 1; individual point probability P(X = c) = 0, and intervals integrate f(x).'
      },
      {
        heading: '2. Expectation and Variance',
        body: 'Expected value E[X] = sum x*p(x) (or integral x*f(x) dx). Variance Var(X) = E[X^2] - (E[X])^2. Linear scaling rules: E[aX + b] = a*E[X] + b, and Var(aX + b) = a^2 * Var(X).'
      },
      {
        heading: '3. Binomial and Poisson Distributions',
        body: 'Binomial(n, p) counts successes across n independent Bernoulli trials: P(X = k) = C(n, k) * p^k * (1 - p)^(n - k), mean n*p, variance n*p*(1-p). Poisson(lambda) models rare event arrivals: P(X = k) = e^(-lambda) * lambda^k / k!, with mean = variance = lambda.'
      },
      {
        heading: '4. Exponential and Normal (Gaussian) Distributions',
        body: 'Exponential(lambda) models memoryless waiting times with mean 1/lambda. Normal N(mu, sigma^2) forms the symmetric bell curve; any Normal X standardizes to Z = (X - mu) / sigma ~ N(0, 1).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Server receives errors at rate lambda = 2 per hour (Poisson). Find P(at least 1 error in an hour).',
        steps: [
          'Step 1: Complement event is X = 0 errors.',
          'Step 2: P(X = 0) = e^(-2) * 2^0 / 0! = e^(-2) ~ 0.1353.',
          'Step 3: P(X >= 1) = 1 - P(X = 0) = 1 - 0.1353 = 0.8647.'
        ]
      },
      {
        problem: 'Example 2: Test scores follow N(70, 10^2). Find Z-score for score 85 and apply 68-95-99.7 rule.',
        steps: [
          'Step 1: Z = (85 - 70) / 10 = +1.5 standard deviations above the mean.',
          'Step 2: ~68% of scores sit within [60, 80] and ~95% within [50, 90].'
        ]
      }
    ],
    summary: [
      'Cumulative Distribution Function F(x) = P(X <= x) increases monotonically from 0 to 1.',
      'Expected value is ALWAYS linear: E[X + Y] = E[X] + E[Y] even when X and Y are dependent.',
      'Variance adds Var(X + Y) = Var(X) + Var(Y) ONLY when X and Y are uncorrelated/independent.',
      'Poisson approximates Binomial accurately when n is large and p is small (lambda = n*p).',
      'Standardizing via Z = (X - mu)/sigma lets one Z-table serve every Normal distribution.'
    ],
    questions: [
      '1. Find constant c if f(x) = c*x^2 on [0, 3] (and 0 elsewhere) is a valid PDF, then compute E[X].',
      '2. A packet link has bit error probability p = 0.1 across n = 5 independent bits. Find P(X <= 1).',
      '3. Show algebraically why E[(X - mu)^2] simplifies to E[X^2] - mu^2.',
      '4. Suppose X ~ N(50, 16) and Y = 2X - 10. Identify the exact distribution, mean, and variance of Y.',
      '5. Explain the memoryless property of the Exponential distribution P(T > s + t | T > s) = P(T > t).'
    ]
  },
  {
    subjectCode: 'PSTAT',
    subjectName: 'Probability and Statistics',
    filename: '03-joint-distributions-correlation-and-clt.pdf',
    unit: 'Unit 3: Joint Distributions, Covariance, Regression, and Central Limit Theorem',
    title: 'Joint Distributions, Correlation, and CLT',
    syllabusNote: 'Covers joint PMF/PDF, covariance, Pearson correlation, least-squares regression, and Central Limit Theorem. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Joint and Marginal Distributions',
        body: 'Joint PMF p(x, y) = P(X = x, Y = y) captures two random variables simultaneously. Marginal distributions recover single-variable behavior by summing (or integrating) over the other variable: p_X(x) = sum_y p(x, y).'
      },
      {
        heading: '2. Covariance and Pearson Correlation',
        body: 'Cov(X, Y) = E[XY] - E[X]E[Y] measures linear co-movement. Dividing by sigma_X * sigma_Y yields dimensionless correlation rho in [-1, +1]. Zero correlation means no LINEAR trend, though nonlinear dependence may still exist.'
      },
      {
        heading: '3. Simple Linear Regression (Least Squares)',
        body: 'Predicting y_hat = b0 + b1*x by minimizing sum of squared residuals gives slope b1 = Cov(x, y) / Var(x) = r * (s_y / s_x) and intercept b0 = y_bar - b1 * x_bar.'
      },
      {
        heading: '4. Central Limit Theorem (CLT)',
        body: 'For i.i.d. samples X_1..X_n with finite mean mu and variance sigma^2 (regardless of underlying skewed or discrete shape!), sample mean X_bar approaches Normal N(mu, sigma^2 / n) as sample size n grows (typically n >= 30).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Let X in {-1, 0, +1} uniformly and Y = X^2. Show Cov(X, Y) = 0 despite strict dependence.',
        steps: [
          'Step 1: E[X] = (-1 + 0 + 1) / 3 = 0.',
          'Step 2: Values of X*Y = X^3 are {-1, 0, +1}, so E[XY] = 0.',
          'Step 3: Cov(X, Y) = E[XY] - E[X]E[Y] = 0 - 0 = 0, yet Y is completely determined by X!'
        ]
      },
      {
        problem: 'Example 2: Individual packet latency has mu = 40 ms and sigma = 12 ms. Find distribution of mean latency for n = 36 packets.',
        steps: [
          'Step 1: By CLT, sample mean X_bar ~ N(40, 12^2 / 36).',
          'Step 2: Standard error SE = 12 / sqrt(36) = 12 / 6 = 2 ms.'
        ]
      }
    ],
    summary: [
      'Independent random variables always satisfy Cov(X, Y) = 0, though the converse is false.',
      'Correlation |r| close to 1 shows strong linear fit but never implies causation by itself.',
      'Coefficient of determination R^2 = r^2 measures the fraction of Y variance explained by X.',
      'Every OLS regression line passes exactly through centroid (x_bar, y_bar).',
      'Standard error of the mean shrinks proportionally to 1 / sqrt(n).'
    ],
    questions: [
      '1. Given joint PMF p(0,0)=0.2, p(0,1)=0.3, p(1,0)=0.1, p(1,1)=0.4, test X and Y for independence.',
      '2. Fit least-squares line y = b0 + b1*x to points (1, 2), (2, 4), (3, 5), (4, 9).',
      '3. To halve the standard error of a sample mean, by what factor must sample size n increase?',
      '4. Find P(X_bar > 43) for the latency example (mu = 40, sigma = 12, n = 36).',
      '5. Why does R^2 equal r^2 only in simple linear regression?'
    ]
  },
  {
    subjectCode: 'PSTAT',
    subjectName: 'Probability and Statistics',
    filename: '04-estimation-and-hypothesis-testing.pdf',
    unit: 'Unit 4: Point Estimation, Confidence Intervals, and Hypothesis Testing',
    title: 'Estimation, Confidence Intervals, and Hypothesis Tests',
    syllabusNote: 'Covers confidence intervals, null/alternative hypotheses, z/t-tests, chi-square test, and p-values. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Confidence Intervals (CI)',
        body: 'An estimator theta_hat is unbiased if E[theta_hat] = theta. A 95% confidence interval X_bar +/- z_(0.025) * (sigma / sqrt(n)) bounds the true population mean; when sigma is unknown, substitute sample s and use the heavier-tailed Student t_(n-1) critical value.'
      },
      {
        heading: '2. Null Hypothesis, Type I & Type II Errors',
        body: 'H0 states the baseline status quo ("no effect"); H1 states the research claim. Significance level alpha = P(Type I error = rejecting true H0). Type II error beta = P(failing to reject false H0); Power = 1 - beta.'
      },
      {
        heading: '3. P-Values and Decision Rule',
        body: 'The p-value is the probability, assuming H0 is true, of observing a test statistic at least as extreme as the sample result. If p-value <= alpha, reject H0; otherwise fail to reject H0 (never say "H0 is proven true").'
      },
      {
        heading: '4. Chi-Square Goodness-of-Fit Test',
        body: 'To test whether observed categorical counts O_i match theoretical expected counts E_i, compute chi^2 = sum((O_i - E_i)^2 / E_i) against df = k - 1 (minus any estimated parameters).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Build a 95% CI for average compile time given n = 64, x_bar = 18.0s, known sigma = 4.0s (z_0.025 = 1.96).',
        steps: [
          'Step 1: Standard error SE = 4.0 / sqrt(64) = 4.0 / 8 = 0.5s.',
          'Step 2: Margin of error = 1.96 * 0.5 = 0.98s.',
          'Step 3: 95% CI = (18.0 - 0.98, 18.0 + 0.98) = [17.02s, 18.98s].'
        ]
      },
      {
        problem: 'Example 2: Test H0: mu = 100 vs H1: mu != 100 at alpha = 0.05 given n = 25, x_bar = 105, sigma = 10.',
        steps: [
          'Step 1: Compute z_stat = (105 - 100) / (10 / sqrt(25)) = 5 / 2 = 2.50.',
          'Step 2: Two-tailed critical z = +/- 1.96. Since |2.50| > 1.96 (p ~ 0.0124 <= 0.05), reject H0.'
        ]
      }
    ],
    summary: [
      'Wider confidence (99% vs 95%) increases margin of error; larger sample size shrinks it.',
      'A 95% CI that excludes mu0 corresponds to rejecting H0: mu = mu0 at alpha = 0.05.',
      'Use Student t instead of z whenever population standard deviation sigma is unknown.',
      'Smaller p-value reflects stronger sample evidence against H0, not larger practical effect size.',
      'Chi-square tests require expected counts E_i >= 5 in every category for valid approximation.'
    ],
    questions: [
      '1. Explain the difference between one-tailed and two-tailed tests and when each is valid.',
      '2. Distinguish statistical significance (p < 0.01) from practical significance.',
      '3. Compute a 99% z-interval (z = 2.576) for n = 100, x_bar = 52, sigma = 5.',
      '4. A 6-sided die rolled 60 times lands on faces 1..6 with counts [8, 9, 10, 12, 11, 10]. Compute chi^2.',
      '5. What happens to Type II error beta when significance level alpha is tightened from 0.05 to 0.001?'
    ]
  }
];

generateSemesterPdfs(3, UNITS).catch((err) => {
  console.error('Failed to generate Semester 3 notes:', err);
  process.exit(1);
});
