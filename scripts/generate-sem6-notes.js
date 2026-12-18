const { generateSemesterPdfs } = require('./pdf-note-builder');

const UNITS = [
  // ================= AI =================
  {
    subjectCode: 'AI',
    subjectName: 'Artificial Intelligence',
    filename: '01-intelligent-agents-and-uninformed-search.pdf',
    unit: 'Unit 1: PEAS Agents, State-Space Search, BFS, DFS, UCS, and Iterative Deepening',
    title: 'Intelligent Agents and Uninformed Search',
    syllabusNote: 'Covers rational agents, PEAS environments, and uninformed search completeness/optimality. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Rational Agents and PEAS Specification',
        body: 'An agent perceives its environment through sensors and acts via actuators to maximize expected performance measure. Environments vary along observable (full vs partial), deterministic vs stochastic, static vs dynamic, and discrete vs continuous axes, framed via Performance, Environment, Actuators, Sensors (PEAS).'
      },
      {
        heading: '2. State-Space Search Formulation',
        body: 'Problem formulation defines Initial State, Actions, Transition Model RESULT(s, a), Goal Test, and Path Cost g(n). Graph search adds an Explored set to avoid revisiting cyclic states repeatedly.'
      },
      {
        heading: '3. BFS, Uniform-Cost Search (UCS), and DFS',
        body: 'Breadth-First Search (FIFO queue) finds fewest-step paths cleanly in O(b^d) space and time. UCS (min-priority queue sorted by g(n)) generalizes shortest path to positive variable step costs. Depth-First Search (LIFO stack) uses only O(b*m) space though it may trap in deep suboptimal branches.'
      },
      {
        heading: '4. Iterative Deepening Search (IDS)',
        body: 'IDS repeatedly runs depth-limited DFS with cutoff l = 0, 1, 2, ... up to solution depth d. Surprisingly, IDS uses linear O(b*d) memory like DFS while guaranteeing completeness and optimality on unit step costs with only a modest constant factor overhead over BFS.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Specify PEAS for an automated university study-material classifier.',
        steps: [
          'Step 1: Performance = tagging accuracy, student retrieval satisfaction, zero false approvals.',
          'Step 2: Environment = uploaded documents, curriculum taxonomy, student queries.',
          'Step 3: Actuators = subject tags, approval queue routing, search rank signals. Sensors = extracted PDF text, file metadata.'
        ]
      },
      {
        problem: 'Example 2: Trace UCS from Start S to Goal G: S->A(1), S->B(5), A->C(2), C->G(1), B->G(1).',
        steps: [
          'Step 1: Expand S -> frontier {A:1, B:5}. Pop minimum A(1).',
          'Step 2: Expand A -> push C(1+2=3). Frontier {C:3, B:5}. Pop C(3).',
          'Step 3: Expand C -> push G(3+1=4). Frontier {G:4, B:5}. Pop G(4) -> Optimal cost 4 via S->A->C->G (beats direct B(5)).'
        ]
      }
    ],
    summary: [
      'BFS is optimal ONLY when all edge costs are identical.',
      'UCS is optimal whenever every action cost exceeds a positive lower bound eps > 0.',
      'Bidirectional search cuts exponential branching from b^d down to roughly 2 * b^(d/2).',
      'IDS combines O(b*d) memory efficiency with BFS optimality and completeness.',
      'Partial observability requires belief-state tracking across possible states.'
    ],
    questions: [
      '1. Prove why IDS recomputation only adds roughly b / (b - 1) factor when b = 10.',
      '2. Distinguish Tree Search from Graph Search on loopy grids like 8-puzzle.',
      '3. Formulate Water Jug (4L, 3L -> target 2L) cleanly as states, operators, and costs.',
      '4. Under what edge-cost condition can DFS find a shallow solution faster than BFS?',
      '5. Classify a chess board vs self-driving highway along all five environment dimensions.'
    ]
  },
  {
    subjectCode: 'AI',
    subjectName: 'Artificial Intelligence',
    filename: '02-heuristic-search-and-game-playing.pdf',
    unit: 'Unit 2: A* Search, Admissible Heuristics, Local Search, and Minimax / Alpha-Beta',
    title: 'Informed Search, Local Search, and Adversarial Games',
    syllabusNote: 'Covers A*, admissibility vs consistency, Hill Climbing, Minimax, and Alpha-Beta pruning. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Greedy Best-First vs A* Search',
        body: 'Greedy Best-First orders nodes solely by heuristic h(n) (fast, non-optimal). A* orders nodes by f(n) = g(n) + h(n), combining actual path cost g(n) and estimated remaining goal cost h(n).'
      },
      {
        heading: '2. Admissibility and Consistency (Monotonicity)',
        body: 'A heuristic h(n) is admissible if it NEVER overestimates true remaining goal cost h*(n) (for tree A* optimality). It is consistent if h(n) <= c(n, a, n\') + h(n\') (triangle inequality, guaranteeing graph A* expands each state once optimally).'
      },
      {
        heading: '3. Local Search: Hill Climbing and Simulated Annealing',
        body: 'When path history is irrelevant (e.g., N-Queens optimization), Hill Climbing follows steepest immediate improvement, risking local maxima and plateaus. Simulated Annealing occasionally accepts downhill moves with probability e^(deltaE / T) as temperature T cools gradually.'
      },
      {
        heading: '4. Minimax and Alpha-Beta Pruning',
        body: 'Two-player zero-sum games alternate MAX (maximizing payoff) and MIN (minimizing payoff). Alpha-Beta pruning tracks best guaranteed MAX score alpha and MIN cap beta, safely skipping subtrees where beta <= alpha, cutting effective branching factor from b down toward sqrt(b) under good move ordering.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Verify admissibility of Manhattan distance vs Euclidean distance on a 4-neighbor grid.',
        steps: [
          'Step 1: Since grid motion only moves orthogonally (no diagonals), shortest grid path length equals |dx| + |dy| = Manhattan distance.',
          'Step 2: Both Manhattan (exact lower bound) and straight-line Euclidean (<= Manhattan) never overestimate, so both are admissible; Manhattan dominates Euclidean (tighter, fewer nodes expanded).'
        ]
      },
      {
        problem: 'Example 2: Trace Alpha-Beta cutoff on a 2-ply game tree where MAX already secured alpha = 6 from left child, and right MIN node sees its first leaf = 4.',
        steps: [
          'Step 1: Right MIN node value is now AT MOST beta = 4.',
          'Step 2: MAX parent already guarantees alpha = 6 > beta = 4, so MAX will NEVER pick the right MIN subtree.',
          'Step 3: Remaining right-MIN children are pruned safely without altering the optimal Minimax root move.'
        ]
      }
    ],
    summary: [
      'Zero heuristic h(n) = 0 reduces A* strictly to Uniform-Cost Search.',
      'Higher consistent heuristics dominate weaker ones by expanding fewer states without losing optimality.',
      'Admissibility is derived systematically by solving a relaxed problem (fewer movement constraints).',
      'Genetic algorithms evolve candidate populations using selection, crossover, and mutation.',
      'Monte Carlo Tree Search (MCTS) balances exploration and exploitation cleanly in huge Go/chess branching spaces.'
    ],
    questions: [
      '1. Prove why consistent heuristics ensure f(n) is non-decreasing along any path.',
      '2. Show a tiny 3-node counterexample where an inadmissible heuristic causes A* to pick a suboptimal goal.',
      '3. Apply Alpha-Beta pruning left-to-right on leaf values [3, 12, 8, 2, 4, 6, 14, 5, 2] under MAX->MIN->leaf.',
      '4. Explain how Constraint Satisfaction (AC-3 arc consistency + MRV heuristic) solves Sudoku cleanly.',
      '5. How does Expectimax extend Minimax to stochastic dice games?'
    ]
  },
  {
    subjectCode: 'AI',
    subjectName: 'Artificial Intelligence',
    filename: '03-knowledge-logic-and-planning.pdf',
    unit: 'Unit 3: Knowledge Representation, Resolution Inference, FOL, and Classical Planning',
    title: 'Knowledge Representation, Logic, and Planning',
    syllabusNote: 'Covers propositional inference, CNF resolution, First-Order Logic unification, and STRIPS planning. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Knowledge Bases and Entailment',
        body: 'An inference agent maintains Knowledge Base KB of facts and rules. KB |= alpha (entailment) holds when every world satisfying KB also satisfies query alpha. Resolution proves entailment by refutation: negate alpha, convert (KB AND !alpha) to CNF clauses, and derive the empty clause [].'
      },
      {
        heading: '2. First-Order Logic (FOL) and Unification',
        body: 'FOL extends propositional symbols to Objects, Relations/Predicates (Teaches(prof, course)), Functions, and Quantifiers. Unification finds a most-general substitution theta making two atomic expressions identical (e.g., Knows(John, x) matches Knows(y, Mary) with {y/John, x/Mary}).'
      },
      {
        heading: '3. Forward Chaining vs Backward Chaining',
        body: 'On Horn-clause rules (at most one positive literal), Forward Chaining sweeps known facts upward to deduce all conclusions (data-driven); Backward Chaining starts from the target query goal and recurses on matching rule preconditions (goal-driven).'
      },
      {
        heading: '4. Classical STRIPS / PDDL Planning',
        body: 'Actions define Preconditions, Add List, and Delete List. Planning searches forward from Start state or backward from Goal sub-conditions using relaxed heuristics (ignoring delete lists!) cleanly.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Prove R from KB = { P, P -> Q, Q -> R } using CNF Resolution.',
        steps: [
          'Step 1: Convert rules to CNF clauses: (1) P, (2) !P OR Q, (3) !Q OR R.',
          'Step 2: Add negated goal: (4) !R.',
          'Step 3: Resolve (1) and (2) -> Q. Resolve Q and (3) -> R. Resolve R and (4) -> [] (contradiction -> R entailed!).'
        ]
      },
      {
        problem: 'Example 2: Unify Likes(x, IceCream(y)) and Likes(Sam, z).',
        steps: [
          'Step 1: Match argument 1: substitute x / Sam.',
          'Step 2: Match argument 2: substitute z / IceCream(y). Final MGU = {x/Sam, z/IceCream(y)}.'
        ]
      }
    ],
    summary: [
      'A single CNF clause with zero literals represents logical falsehood (contradiction).',
      'Always rename bound variables apart before applying resolution across two FOL clauses.',
      'Occurs check prevents infinite circular substitutions like unifying x with f(x).',
      'Horn clauses decide entailment in linear time proportional to KB size.',
      'Semantic networks and ontologies capture is-a class hierarchies cleanly.'
    ],
    questions: [
      '1. Convert "Every CS student who studies passes Discrete Math" into First-Order Logic.',
      '2. Show why resolution rule ((A OR B) AND (!B OR C)) => (A OR C) is sound.',
      '3. Define STRIPS Preconditions, Add, and Delete lists for moving block X from A onto B.',
      '4. Trace Backward Chaining to prove Goal Z from Horn KB {A, B, A&B->C, C->Z}.',
      '5. What is Skolemization when eliminating existential quantifiers during FOL CNF conversion?'
    ]
  },
  {
    subjectCode: 'AI',
    subjectName: 'Artificial Intelligence',
    filename: '04-probabilistic-ai-bayes-nets-and-mdps.pdf',
    unit: 'Unit 4: Bayesian Networks, D-Separation, Markov Decision Processes, and RL Intro',
    title: 'Uncertain Reasoning, Bayes Nets, and MDPs',
    syllabusNote: 'Covers Bayesian Network factorization, conditional independence, Bellman equation, and Value Iteration. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Bayesian Networks (DAG Factorization)',
        body: 'Full joint tables over n boolean variables need O(2^n) entries. A Bayesian Network stores a Directed Acyclic Graph encoding causal independence so P(X1..Xn) = product_i P(X_i | Parents(X_i)), shrinking parameters exponentially.'
      },
      {
        heading: '2. Conditional Independence Patterns (Chains, Forks, Colliders)',
        body: 'In a chain (A -> B -> C) or fork (A <- B -> C), observing B blocks flow making A independent of C given B. Conversely, in a collider / V-structure (A -> B <- C), A and C start independent, yet observing common effect B ("explaining away") COUPLES them!'
      },
      {
        heading: '3. Markov Decision Processes (MDPs)',
        body: 'An MDP (S, A, T(s\'|s,a), R(s,a), gamma) models sequential decisions under stochastic outcomes. A stationary policy pi(s) picks actions maximizing expected discounted cumulative reward sum_t gamma^t * R_t (0 <= gamma < 1).'
      },
      {
        heading: '4. Bellman Optimality and Value Iteration',
        body: 'Bellman optimality links optimal state value V*(s) = max_a sum_{s\'} T(s\'|s,a) * [R(s,a,s\') + gamma * V*(s\')]. Value Iteration applies Bellman updates iteratively until values converge.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Parameter count of chain Burglary -> Alarm -> JohnCalls vs full 3-var joint table.',
        steps: [
          'Step 1: Full joint over 3 Booleans requires 2^3 - 1 = 7 independent numbers.',
          'Step 2: Bayes Net needs P(B)=1, P(A|B)=2, P(J|A)=2 -> 5 parameters (savings grow massive for 50 variables).'
        ]
      },
      {
        problem: 'Example 2: Perform one Bellman backup for state S with gamma = 0.9, action Go giving +10 guaranteed reward moving to terminal 0 vs Stay giving +2 moving back to S (V=0 initially).',
        steps: [
          'Step 1: Q(S, Go) = 10 + 0.9 * 0 = 10.',
          'Step 2: Q(S, Stay) = 2 + 0.9 * 0 = 2. Update V_1(S) = max(10, 2) = 10.'
        ]
      }
    ],
    summary: [
      'Every node in a Bayes Net is conditionally independent of non-descendants given its parents.',
      'Observing a collider creates dependence ("explaining away": seeing wet grass makes rain and sprinkler compete).',
      'Discount factor gamma < 1 ensures infinite-horizon sums converge cleanly and prefers sooner rewards.',
      'Policy Iteration alternates Policy Evaluation (linear solve) and Greedy Policy Improvement.',
      'Q-Learning learns optimal Q*(s, a) model-free directly from experience tuples (s, a, r, s\').'
    ],
    questions: [
      '1. Given Burglary/Earthquake -> Alarm -> {JohnCalls, MaryCalls}, compute P(B | J, M) by enumeration.',
      '2. Explain the role of Gibbs Sampling / MCMC in huge Bayesian Networks where exact inference is NP-hard.',
      '3. Contrast exploration vs exploitation (epsilon-greedy) in Reinforcement Learning.',
      '4. Write one Q-learning update rule step with learning rate alpha = 0.1 and gamma = 0.9.',
      '5. How does Policy Iteration differ in convergence behavior from Value Iteration?'
    ]
  },

  // ================= ML =================
  {
    subjectCode: 'ML',
    subjectName: 'Machine Learning',
    filename: '01-supervised-regression-and-regularization.pdf',
    unit: 'Unit 1: Linear Regression, Gradient Descent, Ridge/Lasso, and Logistic Regression',
    title: 'Supervised Regression and Regularization',
    syllabusNote: 'Covers OLS cost function, gradient descent, L1/L2 penalties, and logistic sigmoid likelihood. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Linear Regression and Mean Squared Error',
        body: 'Linear regression fits y_hat = w^T x + b by minimizing Mean Squared Error J(w) = (1 / 2m) * sum (y_hat^(i) - y^(i))^2. Feature scaling (standardizing x to zero mean and unit variance) keeps loss contours circular so gradient descent converges rapidly.'
      },
      {
        heading: '2. Batch, Stochastic (SGD), and Mini-Batch Gradient Descent',
        body: 'Weights update opposite the loss gradient: w := w - alpha * grad_J(w). Full-batch computes exact gradients slowly on huge datasets; SGD updates per single sample noisily; mini-batch (size 32-256) balances vectorized GPU speed and smooth variance.'
      },
      {
        heading: '3. Overfitting and Regularization (Ridge L2 vs Lasso L1)',
        body: 'High-degree models memorize training noise cleanly yet fail on unseen test points. Adding penalty lambda * ||w||_2^2 (Ridge L2) shrinks all weights smoothly toward zero; adding lambda * ||w||_1 (Lasso L1) produces SPARSE exact-zero weights, performing automatic feature selection.'
      },
      {
        heading: '4. Logistic Regression for Binary Classification',
        body: 'Wraps linear score z = w^T x + b inside sigmoid sigma(z) = 1 / (1 + e^(-z)) predicting class probability p in (0, 1). Trained via convex Binary Cross-Entropy (Log Loss), NEVER MSE!',
        code: 'import numpy as np\ndef grad_step(X, y, w, lr=0.05):\n    preds = 1 / (1 + np.exp(-(X @ w)))\n    grad = (X.T @ (preds - y)) / len(y)\n    return w - lr * grad'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute one gradient descent update on J(w) = (w*x - y)^2 / 2 for point (x=2, y=6), initial w=1, lr alpha=0.1.',
        steps: [
          'Step 1: Predicted y_hat = 1 * 2 = 2; error (y_hat - y) = 2 - 6 = -4.',
          'Step 2: Gradient dJ/dw = (y_hat - y) * x = -4 * 2 = -8.',
          'Step 3: Update w_new = 1 - 0.1 * (-8) = 1.8 (moving cleanly toward exact w = 3).'
        ]
      },
      {
        problem: 'Example 2: Predict binary probability for z = 0 and z = 2.0 in Logistic Regression.',
        steps: [
          'Step 1: At decision boundary z = 0: sigma(0) = 1 / (1 + 1) = 0.5.',
          'Step 2: At z = 2.0: sigma(2) = 1 / (1 + e^(-2)) ~ 1 / 1.1353 ~ 0.881.'
        ]
      }
    ],
    summary: [
      'Normalize input features BEFORE training gradient-descent linear, logistic, or SVM models.',
      'Closed-form Normal Equation w = (X^T X)^(-1) X^T y solves small-feature OLS in one step without tuning alpha.',
      'L2 penalty shrinks correlated weights proportionally; L1 zeros redundant features completely.',
      'Cross-entropy penalizes confident wrong predictions heavily while keeping gradient magnitude proportional to (p - y).',
      'Always exclude bias parameter b from L1/L2 weight decay penalties.'
    ],
    questions: [
      '1. Derive the gradient update step for linear regression MSE and verify it matches logistic gradient algebraically.',
      '2. Why can too large a learning rate alpha cause training loss to diverge or explode?',
      '3. Explain geometrically why L1 diamond constraint corners yield sparse models while L2 circles do not.',
      '4. Extend binary logistic regression to K-class Softmax Regression and write its cross-entropy loss.',
      '5. Why does adding polynomial features (x^2, x1*x2) increase variance unless paired with regularization?'
    ]
  },
  {
    subjectCode: 'ML',
    subjectName: 'Machine Learning',
    filename: '02-classification-trees-svm-knn.pdf',
    unit: 'Unit 2: Decision Trees (ID3/CART), Naive Bayes, KNN, and Support Vector Machines',
    title: 'Classification: Trees, Naive Bayes, KNN, and SVMs',
    syllabusNote: 'Covers Entropy/Gini splits, Naive Bayes Laplace smoothing, KNN distance weighting, and max-margin SVMs. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Decision Trees: Information Gain and Gini Impurity',
        body: 'Greedy top-down tree learners split on the attribute reducing impurity fastest. Entropy H(S) = -sum p_i log2(p_i) drives ID3/C4.5 Information Gain; CART minimizes Gini Impurity 1 - sum p_i^2. Prune max_depth or min_samples_leaf to prevent fragile deep memorization.'
      },
      {
        heading: '2. Naive Bayes Classifier and Laplace Smoothing',
        body: 'Assumes features are conditionally independent given class label: P(y | x) proportional to P(y) * prod_j P(x_j | y). To prevent a single unseen word zeroing the whole product, Laplace add-one smoothing adds +1 to every numerator count and +V to denominator.'
      },
      {
        heading: '3. k-Nearest Neighbors (KNN)',
        body: 'Lazy non-parametric learner storing training samples cleanly and classifying queries by majority vote (or inverse-distance weights) among K closest neighbors. Small K overfits noisy outliers; large K over-smooths class boundaries; high dimensions suffer curse of dimensionality.'
      },
      {
        heading: '4. Support Vector Machines (SVM) and Kernel Trick',
        body: 'SVMs maximize the geometric margin (2 / ||w||) separating classes, anchored solely by boundary Support Vectors. Soft-margin C balances wide margin against slack misclassifications; Kernels (RBF, Polynomial) compute dot products implicitly in lifted high-dimensional spaces.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute Entropy and Gini of a balanced node with 4 Positive, 4 Negative vs pure node (8, 0).',
        steps: [
          'Step 1: Balanced (0.5, 0.5): Entropy = -0.5*(-1) - 0.5*(-1) = 1.0 bit; Gini = 1 - (0.25 + 0.25) = 0.5.',
          'Step 2: Pure (1.0, 0.0): Entropy = 0.0; Gini = 1 - 1 = 0.0 (maximum purity!).'
        ]
      },
      {
        problem: 'Example 2: Calculate hard-margin SVM boundary width for hyperplane w = [3, 4], b = -5.',
        steps: [
          'Step 1: Norm ||w|| = sqrt(3^2 + 4^2) = 5.',
          'Step 2: Total margin separating +1 and -1 gutters = 2 / ||w|| = 2 / 5 = 0.4 units.'
        ]
      }
    ],
    summary: [
      'Decision trees need NO feature scaling and naturally handle nonlinear splits and mixed numeric/categorical columns.',
      'Compute Naive Bayes log-probabilities (sum log P) in code to avoid floating-point underflow.',
      'Feature scaling is CRITICAL for KNN Euclidean distance and RBF SVMs.',
      'Large SVM C penalizes margin errors heavily (risks overfitting); small C permits wider noisy margin.',
      'Unlike KNN, SVMs discard non-support-vector points after training, predicting quickly from support vectors alone.'
    ],
    questions: [
      '1. Given parent class split [9+, 5-] split into branches [6+, 2-] and [3+, 3-], calculate Information Gain.',
      '2. Classify a test email using Multinomial Naive Bayes with Laplace alpha = 1 smoothing.',
      '3. Why is Decision Tree learning invariant to monotonic feature transforms like log(x) or 10*x?',
      '4. Explain the RBF Gaussian kernel K(x, z) = exp(-gamma ||x - z||^2) intuition.',
      '5. How does KD-Tree indexing fail when feature dimensionality d grows above ~30 in KNN?'
    ]
  },
  {
    subjectCode: 'ML',
    subjectName: 'Machine Learning',
    filename: '03-evaluation-ensembles-and-bias-variance.pdf',
    unit: 'Unit 3: Bias-Variance Tradeoff, Cross-Validation, ROC/PR Curves, and Ensembles',
    title: 'Model Evaluation, Bias-Variance, and Ensembles',
    syllabusNote: 'Covers bias-variance decomposition, k-fold CV, Precision/Recall/F1, Random Forests, and Gradient Boosting. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Bias-Variance Tradeoff',
        body: 'Expected test error splits into Bias^2 (systematic underfitting from oversimplified assumptions), Variance (sensitivity to random training sample fluctuations), and irreducible Bayes noise. Validation curves diagnose underfitting (high train & val error) vs overfitting (low train, high val error).'
      },
      {
        heading: '2. Confusion Matrix Metrics and Cross-Validation',
        body: 'On imbalanced tasks (e.g., 1% fraud), 99% raw accuracy is useless! Track Precision = TP / (TP + FP), Recall = TP / (TP + FN), F1 harmonic mean, and ROC-AUC / PR-AUC. Run K-Fold CV (fit scalers INSIDE each fold!) to estimate generalization without touching the final test holdout.'
      },
      {
        heading: '3. Bagging and Random Forests',
        body: 'Bagging trains M parallel models on bootstrap samples and averages votes, slashing VARIANCE cleanly. Random Forests add random feature subsampling at each split so correlated dominant predictors do not force every tree identical.'
      },
      {
        heading: '4. Boosting: AdaBoost and Gradient Boosting',
        body: 'Boosting trains weak shallow trees SEQUENTIALLY: AdaBoost reweights misclassified points; Gradient Boosting fits each new tree directly to remaining negative pseudo-residuals, systematically reducing BIAS.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute Precision, Recall, and F1 for TP = 40, FP = 10, FN = 20, TN = 930.',
        steps: [
          'Step 1: Precision = 40 / (40 + 10) = 40 / 50 = 0.80.',
          'Step 2: Recall = 40 / (40 + 20) = 40 / 60 ~ 0.667.',
          'Step 3: F1 = 2 * (0.80 * 0.667) / (0.80 + 0.667) = 1.067 / 1.467 ~ 0.727.'
        ]
      },
      {
        problem: 'Example 2: Spot data leakage if StandardScaler is fit BEFORE 5-fold CV split.',
        steps: [
          'Step 1: Computing global mean and SD across ALL rows lets validation-fold distribution peek into training folds.',
          'Step 2: Wrap scaler inside Pipeline(StandardScaler(), LogisticRegression()) so CV fits mean/SD ONLY on training folds.'
        ]
      }
    ],
    summary: [
      'Never evaluate hyperparameters on the final held-out test split; reserve test purely for one final measurement.',
      'Stratified K-Fold preserves exact class proportions inside every fold on imbalanced labels.',
      'Bagging (Random Forest) reduces variance without hurting bias; Boosting shrinks bias cleanly.',
      'PR-AUC highlights false positives much sharper than ROC-AUC on heavily skewed negative classes.',
      'Out-of-Bag (OOB) error gives Random Forests a built-in validation estimate (~36.8% unused samples per tree).'
    ],
    questions: [
      '1. Sketch typical Training Error vs Validation Error U-curves as tree depth increases from 1 to 25.',
      '2. Explain why arithmetic mean of Precision and Recall misleads compared to harmonic mean F1.',
      '3. Compare Bagging vs Boosting across training parallelizability and outlier sensitivity.',
      '4. How does shrinkage (learning rate < 0.1) in Gradient Boosting improve test generalization?',
      '5. Give two real examples of temporal data leakage when predicting future server failures.'
    ]
  },
  {
    subjectCode: 'ML',
    subjectName: 'Machine Learning',
    filename: '04-unsupervised-clustering-and-pca.pdf',
    unit: 'Unit 4: K-Means, Hierarchical Clustering, DBSCAN, and PCA Dimensionality Reduction',
    title: 'Unsupervised Learning: Clustering and PCA',
    syllabusNote: 'Covers K-Means Lloyd algorithm, Elbow/Silhouette scores, DBSCAN density clustering, and PCA eigenvectors. Check against your syllabus.',
    concepts: [
      {
        heading: '1. K-Means Clustering and Initialization',
        body: 'K-Means alternates (1) assigning each point to its nearest centroid and (2) moving each centroid to cluster mean until within-cluster inertia stabilizes. K-Means++ spreads initial centroids probabilistically to avoid poor local minima; choose K via Elbow curve and Silhouette Score.'
      },
      {
        heading: '2. Hierarchical Clustering and DBSCAN',
        body: 'Agglomerative clustering builds a bottom-up dendrogram merging closest clusters (single, complete, average, or Ward linkage). DBSCAN groups dense neighborhoods within radius eps having >= MinPts, discovering arbitrary non-spherical crescents while flagging isolated outliers as noise.'
      },
      {
        heading: '3. Principal Component Analysis (PCA)',
        body: 'PCA centers features to zero mean and finds orthogonal unit axes (eigenvectors of covariance matrix Sigma, computed stably via SVD) capturing maximum projected variance sequentially (eigenvalues lambda_1 >= lambda_2 >= ...).'
      },
      {
        heading: '4. Anomaly Detection and Embeddings',
        body: 'Retaining k components whose explained variance ratio sum(lambda_1..k) / sum(all lambda) >= 95% compresses redundant correlated columns, speeds downstream learners, and denoises inputs.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Run 1 iteration of K-Means (K=2) on 1D points {2, 4, 10, 12, 20} initialized at c1 = 3, c2 = 11.',
        steps: [
          'Step 1: Assignments: {2, 4} sit closer to c1=3; {10, 12, 20} sit closer to c2=11.',
          'Step 2: Recompute centroids: c1_new = (2 + 4)/2 = 3.0; c2_new = (10 + 12 + 20)/3 = 14.0.',
          'Step 3: Next step assigns {10} closer to 14 (dist 4 vs dist 7 from 3) -> converges!'
        ]
      },
      {
        problem: 'Example 2: Variance captured by top 2 PCs if eigenvalues of covariance matrix are [5.2, 2.8, 1.2, 0.8].',
        steps: [
          'Step 1: Total variance trace = 5.2 + 2.8 + 1.2 + 0.8 = 10.0.',
          'Step 2: Retained variance ratio = (5.2 + 2.8) / 10.0 = 8.0 / 10.0 = 80% in 2D!'
        ]
      }
    ],
    summary: [
      'Always standardize features before PCA so high-magnitude units (salary vs age) do not dominate variance falsely.',
      'K-Means assumes roughly spherical, equal-variance clusters and fails on moons or concentric rings.',
      'DBSCAN needs no pre-specified cluster count K and handles noise outliers naturally.',
      'Silhouette score lies in [-1, +1]: near +1 indicates cohesive, well-separated clusters.',
      'Wait before jumping to non-linear t-SNE/UMAP: PCA preserves exact global linear distances cleanly for ML features.'
    ],
    questions: [
      '1. Why can K-Means never decrease and eventually always terminate in finite steps?',
      '2. Explain the single-linkage "chaining" artifact vs complete/Ward linkage in dendrograms.',
      '3. Differentiate core, border, and noise points in DBSCAN.',
      '4. Prove why maximizing projected variance w^T Sigma w (||w||=1) yields the top eigenvector of Sigma.',
      '5. How does reconstruction error ||x - x_reconstructed|| from PCA detect anomalous network traffic?'
    ]
  },

  // ================= CC =================
  {
    subjectCode: 'CC',
    subjectName: 'Cloud Computing',
    filename: '01-cloud-models-and-virtualization.pdf',
    unit: 'Unit 1: NIST Cloud Characteristics, IaaS/PaaS/SaaS, and Hypervisor Virtualization',
    title: 'Cloud Models and System Virtualization',
    syllabusNote: 'Covers NIST definitions, deployment models, Type 1/2 hypervisors, and virtualization techniques. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Five Essential Cloud Characteristics',
        body: 'NIST defines cloud computing by On-Demand Self-Service, Broad Network Access, Multi-Tenant Resource Pooling, Rapid Elasticity (scaling out/in cleanly), and Measured Service (pay-per-use metering).'
      },
      {
        heading: '2. Service Models: IaaS, PaaS, SaaS',
        body: 'On-Premises leaves the organization managing hardware through apps. IaaS (EC2/GCE) rents virtual compute/disk/VPC leaving OS+runtime to tenants. PaaS (App Engine/Render) abstracts OS patching so teams deploy app code directly. SaaS delivers finished browser apps to end users.'
      },
      {
        heading: '3. Deployment Topologies',
        body: 'Public Cloud serves multi-tenant organizations over shared infrastructure; Private Cloud dedicates infrastructure on-prem/hosted for strict regulation; Hybrid bridges private sensitive databases cleanly with elastic public cloud burst capacity.'
      },
      {
        heading: '4. CPU, Memory, and I/O Virtualization',
        body: 'Type 1 bare-metal hypervisors (KVM, Xen, ESXi) run directly atop hardware; Type 2 hosted hypervisors sit inside a desktop OS. Hardware extensions (Intel VT-x / AMD-V) trap privileged VM instructions cleanly via root vs non-root CPU modes without slow software binary translation.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Map a student hackathon hosting (a) raw Linux VMs, (b) managed Node buildpack runtime, and (c) managed Google Docs.',
        steps: [
          'Step 1: Raw Linux VMs where you configure Nginx/OS firewall = IaaS.',
          'Step 2: Managed Node runtime where you push Git repo and platform scales dynos = PaaS.',
          'Step 3: Browser document editor with zero server administration = SaaS.'
        ]
      },
      {
        problem: 'Example 2: Compare Two-Dimensional Page Walks (EPT/NPT) vs Shadow Page Tables.',
        steps: [
          'Step 1: Guest OS maps Guest Virtual -> Guest Physical; Hypervisor maps Guest Physical -> Host Physical.',
          'Step 2: Hardware Extended Page Tables (EPT) avoid expensive hypervisor VMEXIT traps on guest page-table edits.'
        ]
      }
    ],
    summary: [
      'Cloud trades fixed upfront CapEx hardware for elastic usage-based OpEx spend.',
      'Shared Responsibility Model: Cloud provider secures physical datacenters; YOU secure IAM, OS/app code, and bucket privacy!',
      'Live VM migration transfers dirty RAM pages iteratively to move workloads across hosts with sub-second pause.',
      'Overcommitting guest RAM relies safely on ballooning drivers and page deduplication.',
      'Containers eliminate redundant guest OS kernels entirely, achieving denser consolidation than heavy VMs.'
    ],
    questions: [
      '1. Draw the Shared Responsibility boundary across On-Premises, IaaS, PaaS, and SaaS.',
      '2. Explain trap-and-emulate virtualization and why classic x86 needed VT-x hardware support.',
      '3. Contrast vertical scaling (scale up CPU/RAM) vs horizontal scaling (stateless web replicas).',
      '4. List three scenarios favoring Hybrid Cloud over pure Public Cloud.',
      '5. How does paravirtualization (virtio drivers) speed up VM disk and NIC I/O?'
    ]
  },
  {
    subjectCode: 'CC',
    subjectName: 'Cloud Computing',
    filename: '02-cloud-storage-networking-and-serverless.pdf',
    unit: 'Unit 2: Block vs File vs Object Storage, VPC Networking, Load Balancers, and FaaS',
    title: 'Cloud Storage, VPC Networking, and Serverless',
    syllabusNote: 'Covers EBS vs EFS vs S3, VPC subnets/NAT, L4/L7 load balancing, and FaaS cold starts. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Block vs File vs Object Storage',
        body: 'Block Storage (EBS) attaches fast raw SSD volumes to single compute VMs (low latency for SQL databases). Managed File Storage (NFS/EFS) mounts shared POSIX directories across multiple VMs. Object Storage (S3/GCS) stores immutable blobs accessed over HTTP keys with 11-nines cross-zone durability.'
      },
      {
        heading: '2. Virtual Private Clouds (VPC) and Subnets',
        body: 'A VPC isolates private IP CIDR space inside public cloud fabric, segmented into Public Subnets (routing default 0.0.0.0/0 traffic via an Internet Gateway) and Private Subnets (isolating backend databases with outbound patches via NAT Gateway).'
      },
      {
        heading: '3. L4 vs L7 Load Balancing and Auto-Scaling',
        body: 'Health-checked load balancers spread HTTP requests across stateless instances (L7 inspects URLs/TLS termination; L4 forwards raw TCP packets faster). Auto-Scaling Groups add/drain instances dynamically using CPU/latency/queue-depth metrics.'
      },
      {
        heading: '4. Serverless Computing (FaaS)',
        body: 'Function-as-a-Service (AWS Lambda / Cloud Functions) executes event-triggered handlers (image thumbnailing, webhook processing) scaling down to zero cost when idle, though cold starts occur when fresh containers boot after inactivity.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Choose storage tiers for LearnHub: (a) SQLite/PostgreSQL disk, (b) 500 MB study PDFs, (c) temporary local cache.',
        steps: [
          'Step 1: Database engine needs low-latency random IOPS -> Block Storage (SSD volume).',
          'Step 2: Large durable immutable PDFs/videos -> Object Storage (S3/GCS signed URLs or private bucket).',
          'Step 3: Ephemeral local scratch -> Instance SSD / tmpfs.'
        ]
      },
      {
        problem: 'Example 2: Calculate availability of two redundant components in parallel, each with 99.0% individual uptime.',
        steps: [
          'Step 1: Failure happens ONLY if both fail simultaneously: P(both down) = 0.01 * 0.01 = 0.0001.',
          'Step 2: Parallel availability = 1 - 0.0001 = 99.99% (four nines!).'
        ]
      }
    ],
    summary: [
      'Regions isolate geographically across power/disaster zones; Availability Zones connect closely via redundant low-latency fiber.',
      'Keep application servers stateless (externalize sessions to Redis/DB) so any replica can terminate safely.',
      'Object storage lifecycle policies transition cold archive files cheaply to Glacier/Archive tiers.',
      'FaaS suits spiky asynchronous event workloads better than sustained predictable 24/7 compute.',
      'Always isolate databases inside Private Subnets blocked from direct public Internet ingress.'
    ],
    questions: [
      '1. Contrast Security Groups (stateful instance firewall) vs Network ACLs (stateless subnet firewall).',
      '2. Trace what happens during a Serverless cold start vs warm container reuse.',
      '3. Why is Multi-AZ database replication not a substitute for immutable point-in-time backups?',
      '4. Explain pre-signed Object Storage URLs and how they offload file bandwidth from app servers.',
      '5. Calculate active-active vs active-passive failover recovery targets (RTO and RPO).'
    ]
  },
  {
    subjectCode: 'CC',
    subjectName: 'Cloud Computing',
    filename: '03-containers-and-kubernetes-orchestration.pdf',
    unit: 'Unit 3: Container Orchestration, Pods, Services, Deployments, and Scheduling',
    title: 'Container Orchestration and Kubernetes Basics',
    syllabusNote: 'Covers control plane vs worker nodes, Pods, ReplicaSets, rolling updates, and ConfigMaps. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Control Plane vs Worker Nodes',
        body: 'Declarative orchestrators (Kubernetes) maintain desired state stored in etcd. Control Plane schedules Pods via Scheduler, serves declarative YAML via API Server, and drives reconciliation loops in Controller Manager; Worker Nodes run kubelet agents, kube-proxy networking, and container runtimes.'
      },
      {
        heading: '2. Pods, ReplicaSets, and Deployments',
        body: 'A Pod groups tightly coupled containers sharing localhost network namespace and volumes. Deployments manage ReplicaSets cleanly supporting zero-downtime Rolling Updates, canary rollouts, and instant rollbacks.'
      },
      {
        heading: '3. Services, Ingress, and DNS Discovery',
        body: 'Because Pods receive ephemeral dynamic IPs on reschedule, a Service exposes a stable virtual ClusterIP and internal DNS name load-balancing across live Pod label selectors cleanly. Ingress controllers route external HTTP/HTTPS host/path traffic into backend Services.'
      },
      {
        heading: '4. Health Probes and Resource Requests/Limits',
        body: 'Readiness probes pause Service traffic until a container finishes booting; Liveness probes restart wedged deadlocked processes. Requests reserve guaranteed CPU/RAM for scheduling; Limits cap runaway memory leaks.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace a zero-downtime Rolling Update from image v1 to v2 with 3 replicas.',
        steps: [
          'Step 1: Deployment spins up 1 new v2 Pod alongside existing 3 v1 Pods.',
          'Step 2: Once the new v2 Pod passes Readiness Probe, Service swaps traffic cleanly and terminates 1 old v1 Pod, repeating cleanly until all 3 run v2.'
        ]
      },
      {
        problem: 'Example 2: Distinguish Liveness Probe vs Readiness Probe failures.',
        steps: [
          'Step 1: Failed Readiness removes the Pod IP temporarily from Service endpoints (ideal during warm-up or heavy DB pool reload).',
          'Step 2: Failed Liveness triggers kubelet to kill and restart the container cleanly.'
        ]
      }
    ],
    summary: [
      'Declarative state reconciliation continuously heals crashed nodes without manual SSH scripts.',
      'Separate configuration (ConfigMaps) and credentials (Secrets) cleanly out of immutable container images.',
      'Horizontal Pod Autoscaler scales Pod replica counts dynamically from CPU or queue metrics.',
      'StatefulSets give databases stable Pod ordinal identities and persistent volume claims.',
      'Never bake hardcoded production .env files directly inside public container layers.'
    ],
    questions: [
      '1. List responsibilities of API Server, etcd, Scheduler, kubelet, and kube-proxy.',
      '2. Explain why multiple containers rarely sit in one Pod except tight sidecars (log forwarders/proxies).',
      '3. Contrast ClusterIP, NodePort, LoadBalancer, and Ingress exposure models.',
      '4. What happens if memory Usage exceeds container Limits (OOMKilled) vs CPU limits (throttled)?',
      '5. Write a concise Deployment YAML mental sketch keeping 2 replicas alive behind Readiness check /health.'
    ]
  },
  {
    subjectCode: 'CC',
    subjectName: 'Cloud Computing',
    filename: '04-cloud-security-iam-and-reliability.pdf',
    unit: 'Unit 4: IAM Least Privilege, KMS Encryption, SLA Math, FinOps, and Observability',
    title: 'Cloud Security, IAM, and Site Reliability',
    syllabusNote: 'Covers IAM policies, KMS envelope encryption, observability pillars, and high-availability design. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Identity and Access Management (IAM) and Least Privilege',
        body: 'Every human user and workload Role receives strictly minimal permissions required ("Action: s3:GetObject on notes-bucket/*" rather than "*"). Short-lived temporary instance Role tokens eliminate embedding static long-lived API keys in source code.'
      },
      {
        heading: '2. Data Encryption and KMS Envelope Encryption',
        body: 'Data at rest uses AES-256 managed via Hardware Security Modules / KMS; data in transit mandates TLS 1.2+. Envelope encryption generates a fast per-file Data Encryption Key (DEK), encrypts huge blobs locally, and stores the wrapped DEK encrypted under a master KMS Key Encryption Key (KEK).'
      },
      {
        heading: '3. Three Pillars of Observability',
        body: 'Metrics (time-series CPU, RPS, p99 error rates), Structured Logs (searchable JSON request events), and Distributed Traces (tracking latency across microservice hops via trace IDs) isolate cloud failures rapidly.'
      },
      {
        heading: '4. Multi-Tenant Isolation and FinOps Cost Control',
        body: 'Cloud accounts guard against noisy neighbors via cgroups/network quotas and guard against billing shocks using budget alerts, autoscaling caps, reserved/spot instance mixes, and pruning orphaned unattached disks.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace IAM evaluation order when a User has Allow s3:* from Group A AND Explicit Deny s3:DeleteBucket from Org SCP.',
        steps: [
          'Step 1: Cloud IAM defaults to Implicit Deny.',
          'Step 2: Explicit Deny ALWAYS overrides any Allow across all attached policies -> DeleteBucket is strictly blocked!'
        ]
      },
      {
        problem: 'Example 2: Calculate maximum permitted downtime per 30-day month under a 99.95% SLA.',
        steps: [
          'Step 1: Total minutes in 30 days = 30 * 24 * 60 = 43,200 minutes.',
          'Step 2: Allowed unavailability = 0.0005 * 43,200 = 21.6 minutes total!'
        ]
      }
    ],
    summary: [
      'Explicit Deny beats Explicit Allow beats Implicit Deny in every modern IAM engine.',
      'Rotate root account credentials behind hardware MFA and never use root for daily engineering.',
      'Track p95 and p99 tail latency rather than averages alone, which mask slow failures.',
      'Circuit breakers, bulkheads, and graceful degradation prevent regional cascading outages.',
      'Tag every cloud resource (env, owner, project) so FinOps cost attribution stays transparent.'
    ],
    questions: [
      '1. Why does envelope encryption avoid shipping multi-GB files across the network to KMS?',
      '2. Explain SLIs (Service Level Indicators), SLOs (Objectives), SLAs (Agreements), and Error Budgets.',
      '3. Describe how Chaos Engineering tests cloud fault tolerance safely.',
      '4. List three misconfigurations behind common public cloud data leaks.',
      '5. Compare On-Demand, Reserved/Savings Plans, and Spot/Preemptible instances for batch ML jobs.'
    ]
  },

  // ================= INFOSEC =================
  {
    subjectCode: 'INFOSEC',
    subjectName: 'Information Security',
    filename: '01-cia-triad-and-symmetric-cryptography.pdf',
    unit: 'Unit 1: Security Principles, CIA Triad, Classical Ciphers, DES, and AES',
    title: 'Security Foundations and Symmetric Cryptography',
    syllabusNote: 'Covers CIA/AAA principles, confusion/diffusion, AES structure, and block cipher modes (CBC/CTR/GCM). Check against your syllabus.',
    concepts: [
      {
        heading: '1. CIA Triad and AAA Security Services',
        body: 'Confidentiality keeps secrets unreadable to unauthorized parties; Integrity detects unauthorized tampering; Availability keeps systems responsive under failures or DoS. AAA layers Authentication (who are you), Authorization (what can you access), and Accountability/Auditing (immutable logs).'
      },
      {
        heading: '2. Shannon Confusion, Diffusion, and Kerckhoff Principle',
        body: 'Security relies strictly on secrecy of the KEY, never secrecy of the algorithm (Kerckhoff Principle). Substitution (S-boxes) provides confusion obscuring key-ciphertext patterns; Permutation/mixing (P-boxes, ShiftRows, MixColumns) provides diffusion spreading single bit flips across half the output bits (avalanche effect).'
      },
      {
        heading: '3. DES vs AES (Rijndael)',
        body: 'Legacy 56-bit DES is broken easily by brute force. Modern AES encrypts 128-bit blocks using 128/192/256-bit keys across 10/12/14 substitution-permutation rounds (SubBytes, ShiftRows, MixColumns, AddRoundKey).'
      },
      {
        heading: '4. Block Cipher Modes: ECB vs CBC vs CTR vs GCM',
        body: 'ECB encrypts identical plaintext blocks identically, leaking visual patterns (NEVER use ECB!). CBC XORs each block with previous ciphertext using a fresh random IV. CTR turns AES into a parallel stream cipher; AES-GCM (Authenticated Encryption, AEAD) adds built-in authentication tag GHASH stopping tampering cleanly.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Why does encrypting a bitmap image in AES-ECB leak the silhouette cleanly?',
        steps: [
          'Step 1: Every uniform background pixel block shares the exact same plaintext bits.',
          'Step 2: ECB maps identical plaintext + identical key deterministically to identical ciphertext blocks, leaving shapes visible!'
        ]
      },
      {
        problem: 'Example 2: What happens if AES-CTR reuses the SAME (Key, Nonce) pair on two messages P1 and P2?',
        steps: [
          'Step 1: C1 = P1 XOR Keystream, C2 = P2 XOR Keystream.',
          'Step 2: An attacker computes C1 XOR C2 = P1 XOR P2, cancelling the keystream completely and leaking plaintexts!'
        ]
      }
    ],
    summary: [
      'Always use authenticated encryption modes (AES-GCM or ChaCha20-Poly1305) providing both secrecy and integrity.',
      'Never roll custom block cipher algorithms; peer-reviewed public standards survive real cryptanalysis.',
      'Unique nonces/IVs are mandatory in CTR/GCM and unpredictable random IVs are mandatory in CBC.',
      '3DES patched DES key length briefly but 64-bit block collisions limit legacy deployments (Sweet32).',
      'Side-channel attacks leak keys via timing differences, cache hits, or power spikes; use constant-time comparisons.'
    ],
    questions: [
      '1. Distinguish Passive attacks (eavesdropping/traffic analysis) from Active attacks (replay/tampering/DoS).',
      '2. Explain the four transformations inside a standard AES round.',
      '3. Compare CBC bit-flipping malleability when no HMAC/AEAD integrity check accompanies encryption.',
      '4. Why can AES-CTR and AES-GCM parallelize encryption/decryption smoothly while CBC encryption cannot?',
      '5. How does padding oracle attack break unauthenticated AES-CBC servers?'
    ]
  },
  {
    subjectCode: 'INFOSEC',
    subjectName: 'Information Security',
    filename: '02-asymmetric-crypto-and-key-exchange.pdf',
    unit: 'Unit 2: Number Theory, RSA, Diffie-Hellman, ECC, and Digital Signatures',
    title: 'Public-Key Cryptography and Key Exchange',
    syllabusNote: 'Covers modular arithmetic, Euler phi, RSA encryption/signing, Diffie-Hellman, and ECC advantages. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Public-Key Paradigm (Confidentiality vs Signatures)',
        body: 'Each participant holds Public Key (shared openly) and Private Key (kept secret). Anyone can encrypt confidential messages using Bob Public Key so only Bob Private Key decrypts; conversely, Alice signs hashes using Alice Private Key so anyone verifies origin and non-repudiation via Alice Public Key.'
      },
      {
        heading: '2. RSA Algorithm',
        body: 'Pick large distinct primes p, q; set n = p*q and totient phi(n) = (p-1)*(q-1). Choose public exponent e coprime to phi(n) (often 65537) and compute d = e^(-1) mod phi(n). Encrypt: C = M^e mod n; Decrypt: M = C^d mod n (hard due to integer factorization).'
      },
      {
        heading: '3. Diffie-Hellman (DH) Key Exchange and MitM',
        body: 'Alice and Bob agree publicly on prime p and generator g. Alice picks secret a sending A = g^a mod p; Bob picks secret b sending B = g^b mod p. Both derive shared secret K = g^(ab) mod p. Unauthenticated DH is vulnerable to active Man-in-the-Middle attacks unless paired with certificates/signatures!'
      },
      {
        heading: '4. Elliptic Curve Cryptography (ECC) and Forward Secrecy',
        body: 'ECC achieves 128-bit symmetric security with tiny 256-bit keys compared to bulky 3072-bit RSA keys, speeding TLS handshakes cleanly. Ephemeral ECDHE rotates session keys per connection providing Perfect Forward Secrecy even if long-term server private keys leak later.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace small toy RSA with p = 5, q = 11, e = 3; encrypt M = 4 and decrypt.',
        steps: [
          'Step 1: n = 5 * 11 = 55; phi(n) = 4 * 10 = 40. Check gcd(3, 40) = 1.',
          'Step 2: Find d such that 3*d === 1 (mod 40): 3 * 27 = 81 === 1 -> d = 27.',
          'Step 3: Encrypt M = 4: C = 4^3 mod 55 = 64 mod 55 = 9.',
          'Step 4: Decrypt C = 9: 9^27 mod 55 = 4 (verifiable via square-and-multiply!).'
        ]
      },
      {
        problem: 'Example 2: Run DH exchange with p = 23, g = 5, Alice secret a = 6, Bob secret b = 15.',
        steps: [
          'Step 1: Alice computes A = 5^6 mod 23 = 15625 mod 23 = 8.',
          'Step 2: Bob computes B = 5^15 mod 23 = 19.',
          'Step 3: Shared secret: Alice gets 19^6 mod 23 = 2; Bob gets 8^15 mod 23 = 2.'
        ]
      }
    ],
    summary: [
      'Real RSA MUST use randomized OAEP padding (never raw textbook M^e mod n) to resist chosen-plaintext attacks.',
      'Hybrid encryption uses RSA/ECDHE solely to protect short symmetric keys, then encrypts files with AES-GCM.',
      'Digital signatures sign hash(message) rather than huge multi-MB payloads directly.',
      'Perfect Forward Secrecy protects past captured TLS traffic against future private-key compromise.',
      'Quantum Shor algorithm threatens RSA/ECC long-term, motivating Post-Quantum lattice standards (ML-KEM/ML-DSA).'
    ],
    questions: [
      '1. Given p = 7, q = 13, e = 5, find private exponent d via Extended Euclidean Algorithm.',
      '2. Explain why textbook RSA is deterministic and homomorphic (E(m1)*E(m2) = E(m1*m2)) and why OAEP fixes it.',
      '3. Draw a Man-in-the-Middle attack intercepting unauthenticated Diffie-Hellman.',
      '4. Compare 256-bit ECDSA vs 3072-bit RSA key sizes, signing speed, and verification speed.',
      '5. Why does digital signature provide Non-Repudiation whereas shared-key HMAC does not?'
    ]
  },
  {
    subjectCode: 'INFOSEC',
    subjectName: 'Information Security',
    filename: '03-hashing-pki-and-authentication.pdf',
    unit: 'Unit 3: Cryptographic Hashes (SHA-256), HMAC, Password Hashing, and X.509 PKI',
    title: 'Hash Functions, Authentication, and PKI',
    syllabusNote: 'Covers preimage/collision resistance, HMAC, bcrypt/Argon2, X.509 certificate chains, and MFA. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Properties of Cryptographic Hash Functions (SHA-256 / SHA-3)',
        body: 'A secure hash h = H(m) must satisfy: (1) Preimage Resistance (one-way: hard to invert h back to m); (2) Second-Preimage Resistance (given m1, hard to find m2 with H(m1)=H(m2)); (3) Collision Resistance (hard to find ANY pair m1 != m2 colliding; requires 256-bit outputs against 2^(n/2) Birthday attacks).'
      },
      {
        heading: '2. Message Authentication Codes (HMAC) and Timing Safety',
        body: 'Plain H(K || m) suffers length-extension attacks under SHA-256! HMAC nests keys cleanly as H((K xor opad) || H((K xor ipad) || m)), guaranteeing integrity + authenticity between key-holders. Compare MAC tags using constant-time equality!'
      },
      {
        heading: '3. Password Storage: Salted Work-Factor KDFs',
        body: 'NEVER store raw passwords or fast plain SHA-256 hashes (GPUs test billions per second!). Store per-user random Salts (stopping rainbow tables) wrapped inside slow, configurable cost functions (bcrypt, scrypt, Argon2id).'
      },
      {
        heading: '4. X.509 Certificates, CAs, and Multi-Factor Authentication',
        body: 'Certificate Authorities (CAs) digitally sign X.509 certificates binding domain names cleanly to public keys; browsers verify signature chains back to pre-installed Root CAs and check revocation via OCSP stapling. Strong auth pairs Something You Know + Something You Have (TOTP/FIDO2 passkey).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute Birthday collision bound for MD5 (128-bit) vs SHA-256 (256-bit).',
        steps: [
          'Step 1: By Birthday Paradox, collision work scales as ~2^(n/2) evaluations.',
          'Step 2: MD5 drops to 2^64 (completely broken practically!), whereas SHA-256 maintains 2^128 collision resistance.'
        ]
      },
      {
        problem: 'Example 2: How does an X.509 certificate trust chain verify api.example.edu?',
        steps: [
          'Step 1: Server sends leaf cert (signed by Intermediate CA) + Intermediate cert (signed by Root CA).',
          'Step 2: Client verifies Leaf signature using Intermediate pubkey, checks Intermediate using built-in OS Root CA pubkey, checks expiry dates and hostname SAN match.'
        ]
      }
    ],
    summary: [
      'MD5 and SHA-1 are broken for collision security; standardize on SHA-256 / SHA-3.',
      'Salts need not be secret; each password merely needs a unique salt preventing precomputed tables.',
      'Constant-time HMAC verification prevents byte-by-byte timing leaks.',
      'Password reset tokens and email links should store ONLY their SHA-256 hash in the DB with short expiry.',
      'Phishing-resistant FIDO2/WebAuthn binds credentials directly to the origin domain.'
    ],
    questions: [
      '1. Distinguish Second-Preimage Resistance from Collision Resistance using the Birthday Paradox.',
      '2. Explain what a Length-Extension Attack is against naive H(secret || msg) and how HMAC stops it.',
      '3. Why does memory-hardness in Argon2id beat GPU cracking rigs better than plain PBKDF2?',
      '4. Trace OCSP stapling and explain why traditional CRL downloads stalled browsers.',
      '5. How does TOTP (RFC 6238) compute 6-digit codes cleanly offline using shared secret + Unix time?'
    ]
  },
  {
    subjectCode: 'INFOSEC',
    subjectName: 'Information Security',
    filename: '04-access-control-firewalls-and-ids.pdf',
    unit: 'Unit 4: Access Control (DAC/MAC/RBAC), Firewalls, VPNs, and Intrusion Detection',
    title: 'Access Control, Network Firewalls, and IDS',
    syllabusNote: 'Covers DAC/MAC/RBAC, Bell-LaPadula/Biba, stateful firewalls, IPsec VPNs, and NIDS/HIDS. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Access Control Models: DAC, MAC, RBAC, ABAC',
        body: 'Discretionary (DAC) lets resource owners grant permissions freely (Unix chmod). Mandatory (MAC) enforces system-wide security clearances (Top Secret/Secret). Role-Based (RBAC: student/teacher/admin) maps permissions cleanly to job roles. Attribute-Based (ABAC) evaluates dynamic time, IP, and department policies.'
      },
      {
        heading: '2. Confidentiality vs Integrity Policies (BLP vs Biba)',
        body: 'Bell-LaPadula preserves confidentiality ("No Read Up, No Write Down": prevents Secret users leaking downward). Biba preserves data integrity ("No Read Down, No Write Up": prevents untrusted files corrupting trusted kernel states).'
      },
      {
        heading: '3. Firewalls: Packet Filtering, Stateful, and WAF',
        body: 'Stateless packet filters inspect isolated 5-tuple headers (IP/Port/Proto). Stateful firewalls track connection state tables (permitting return ACK replies cleanly while blocking unsolicited inbound SYNs). Web Application Firewalls (WAF) inspect Layer-7 HTTP payloads.'
      },
      {
        heading: '4. IDS / IPS and Defense in Depth',
        body: 'Signature-based IDS matches known exploit byte/log patterns quickly with low false positives (misses zero-days); Anomaly-based IDS flags statistical behavior deviations (spots novel worms with higher false alerts). IPS sits inline actively dropping malicious flows.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Enforce Bell-LaPadula clearance checks for Alice (Secret) reading TopSecret file F1 or writing Unclassified file F2.',
        steps: [
          'Step 1: Reading F1 violates "Simple Security Property (No Read Up)" -> DENIED.',
          'Step 2: Writing F2 violates "*-Property (No Write Down)" so Alice cannot copy Secret data down -> DENIED.'
        ]
      },
      {
        problem: 'Example 2: Compare Network-based IDS (NIDS) vs Host-based IDS (HIDS) when all traffic uses TLS HTTPS.',
        steps: [
          'Step 1: Encrypted HTTPS payloads blind passive network NIDS sensors unless inspected at TLS termination proxy.',
          'Step 2: HIDS agents running inside servers detect suspicious syscall sequences, modified /etc binaries, and failed login logs post-decryption.'
        ]
      }
    ],
    summary: [
      'RBAC drastically shrinks admin maintenance overhead vs per-user ACL spreadsheets.',
      'Zero-Trust architecture verifies identity, device posture, and least privilege inside LANs just like outside.',
      'DMZ (Demilitarized Zone) isolates public web servers safely away from internal database subnets.',
      'Default-deny firewall rules ("permit specific ports, drop all else") limit exposed attack surface.',
      'Regularly test backups, incident response runbooks, and dependency CVEs (fail-closed, never fail-open).'
    ],
    questions: [
      '1. Contrast RBAC vs ABAC for multi-semester academic portal permissions.',
      '2. Explain IPsec Transport Mode vs Tunnel Mode for site-to-site corporate VPNs.',
      '3. Why does a DMZ prevent compromised public web servers from pivoting straight to internal HR databases?',
      '4. Compare False Positives vs False Negatives in IDS tuning and alert fatigue.',
      '5. Describe how Principle of Least Privilege applies to database app accounts and upload folders.'
    ]
  },

  // ================= PE2 =================
  {
    subjectCode: 'PE2',
    subjectName: 'Professional Elective 2',
    filename: '01-natural-language-processing-basics.pdf',
    unit: 'Unit 1: Elective Scope Note, Tokenization, TF-IDF, Word Embeddings, and Transformers',
    title: 'Elective Foundations: Natural Language Processing',
    syllabusNote: 'NOTE: Elective content depends on your chosen department course (covers widely selected Sem 6 electives: NLP, Computer Vision, IoT/Edge, and Observability). Check against your syllabus.',
    concepts: [
      {
        heading: '1. Elective Selection Scope Notice',
        body: 'Professional Elective 2 offerings depend on the chosen track (often NLP, Computer Vision, IoT/Edge Computing, or Software Reliability/Data Visualization). These four self-contained units summarize core foundations across those common electives.'
      },
      {
        heading: '2. Text Normalization, Tokenization, and Bag-of-Words / TF-IDF',
        body: 'Pipelines segment text via subword tokenizers (BPE/WordPiece) preventing out-of-vocabulary failures. TF-IDF weights term importance locally (term frequency in doc) scaled down logarithmically by common words across corpus (inverse document frequency).'
      },
      {
        heading: '3. Dense Word Embeddings (Word2Vec / GloVe)',
        body: 'Sparse one-hot vectors hold zero semantic similarity. Skip-gram and CBOW train compact 100-300D dense vectors placing contextually related words nearby in cosine-similarity space.'
      },
      {
        heading: '4. Attention and Transformer Intuition',
        body: 'Self-attention computes pairwise Query-Key dot-product relevance across ALL sequence tokens simultaneously in O(L^2), avoiding slow sequential RNN bottlenecks cleanly.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute TF-IDF for word "hash" appearing 3 times in a 100-word note, present in 10 of 1000 notes.',
        steps: [
          'Step 1: TF = 3 / 100 = 0.03.',
          'Step 2: IDF = log10(1000 / 10) = log10(100) = 2.0.',
          'Step 3: TF-IDF = 0.03 * 2.0 = 0.06.'
        ]
      },
      {
        problem: 'Example 2: Compute Cosine Similarity between normalized word vectors u=[0.8, 0.6] and v=[0.6, 0.8].',
        steps: [
          'Step 1: Both lengths ||u|| = ||v|| = sqrt(0.64 + 0.36) = 1.0.',
          'Step 2: Dot product = 0.8*0.6 + 0.6*0.8 = 0.96 -> very close semantic alignment!'
        ]
      }
    ],
    summary: [
      'Confirm your official Sem 6 Elective 2 course title before prioritizing specific elective modules.',
      'Subword tokenization (BPE) balances tiny vocabularies cleanly against unknown words.',
      'TF-IDF remains a fast, interpretable baseline for academic search engines.',
      'Self-attention injects positional encodings so word order stays preserved despite parallel computation.',
      'Evaluate retrieval systems using Precision@K, MRR, and BLEU/ROUGE cautiously with human review.'
    ],
    questions: [
      '1. Why do stop-word lists ("the", "is") help classical TF-IDF yet sometimes hurt phrase sentiment tasks?',
      '2. Explain Cosine Similarity vs Euclidean Distance for document vector search.',
      '3. Contrast stemming (Porter) vs dictionary lemmatization.',
      '4. How do Query, Key, and Value matrices interact inside Scaled Dot-Product Attention?',
      '5. Design a simple TF-IDF query scorer for LearnHub material titles and descriptions.'
    ]
  },
  {
    subjectCode: 'PE2',
    subjectName: 'Professional Elective 2',
    filename: '02-computer-vision-filtering-and-features.pdf',
    unit: 'Unit 2: Image Representation, Spatial Convolution, Edge Detection, and SIFT/ORB',
    title: 'Elective Foundations: Computer Vision Basics',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers core Classical Computer Vision fundamentals. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Digital Images and Color Spaces',
        body: 'Grayscale images form 2D intensity grids I(y, x) in [0..255]; RGB adds 3 channels; HSV decouples Hue/Saturation cleanly from Brightness, simplifying color segmentation under shifting room lighting.'
      },
      {
        heading: '2. Spatial Filtering and 2D Convolution',
        body: 'Sliding an odd k x k kernel across pixels computes weighted neighborhood sums: Box/Gaussian kernels blur noise smoothly (Gaussian weights preserve edges better than box filters); Median filtering wipes isolated salt-and-pepper noise without blurring crisp edges.'
      },
      {
        heading: '3. Gradients and Canny Edge Detection',
        body: 'Sobel horizontal/vertical kernels approximate image derivatives (G_x, G_y). Canny edge detection stacks Gaussian smoothing -> Sobel magnitude & direction -> Non-Maximum Suppression (thin edges to 1 pixel) -> Hysteresis double-thresholding.'
      },
      {
        heading: '4. Local Invariant Keypoints (Harris Corners, ORB)',
        body: 'Flat regions lack features and edges slide ambiguously ("aperture problem"); corners shift starkly in ALL directions, making Harris corners and fast ORB binary descriptors reliable for panorama stitching and tracking.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute 1D/2D Sobel horizontal response on a vertical edge transitioning left=10 to right=110.',
        steps: [
          'Step 1: G_x = [-1 0 +1; -2 0 +2; -1 0 +1] applied across step (10, 10, 110).',
          'Step 2: Sum = (-1*10 + 1*110) + (-2*10 + 2*110) + (-1*10 + 1*110) = 100 + 200 + 100 = 400 (strong vertical edge!).'
        ]
      },
      {
        problem: 'Example 2: Calculate padded output spatial dimensions for 128x128 image convolved with 5x5 kernel, stride 1, valid (no) padding.',
        steps: [
          'Step 1: Output width = ((W - K + 2*P) / S) + 1.',
          'Step 2: ((128 - 5 + 0) / 1) + 1 = 124 x 124 output.'
        ]
      }
    ],
    summary: [
      'Histogram equalization stretches narrow dynamic-range contrast in dark medical/document scans.',
      'Separable 2D Gaussian kernels split k x k work into 2*k 1D passes (huge speedup!).',
      'Canny double hysteresis keeps faint edge pixels only when connected continuously to strong edges.',
      'Homography 3x3 projective matrices align planar scenes across camera viewpoints via RANSAC outlier rejection.',
      'Morphological Erosion removes white speckles; Dilation closes tiny breaks in binary masks.'
    ],
    questions: [
      '1. Why does Median filtering remove salt-and-pepper noise cleanly while linear averaging smears it?',
      '2. Explain Non-Maximum Suppression inside Canny edge detection.',
      '3. Trace Morphological Opening (Erode then Dilate) vs Closing on noisy scanned text.',
      '4. How does RANSAC reject false keypoint matches when aligning two photographs?',
      '5. Why do CNNs replace hand-crafted Sobel/HOG filters with learned kernel weights?'
    ]
  },
  {
    subjectCode: 'PE2',
    subjectName: 'Professional Elective 2',
    filename: '03-iot-embedded-and-edge-systems.pdf',
    unit: 'Unit 3: Sensors/Actuators, I2C/SPI/UART Buses, MQTT, and Edge Constraints',
    title: 'Elective Foundations: IoT and Edge Systems',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers core IoT hardware protocols, MQTT, and power budgets. Check against your syllabus.',
    concepts: [
      {
        heading: '1. IoT Architecture and Edge Constraints',
        body: 'IoT nodes pair microcontrollers (limited KB RAM, deep-sleep battery budgets) with sensors/actuators, gateways, and cloud analytics. Edge processing filters/aggregates raw telemetry locally so scarce wireless radios stay asleep as long as possible.'
      },
      {
        heading: '2. Serial Buses: UART vs SPI vs I2C',
        body: 'UART runs asynchronous TX/RX point-to-point without a shared clock (simple debug logs). SPI uses 4 wires (MOSI, MISO, SCLK, CS) full-duplex at multi-MHz speeds for displays/SD cards. I2C uses just 2 open-drain wires (SDA, SCL) addressing up to 127 sensors cleanly on one shared bus.'
      },
      {
        heading: '3. Lightweight Protocols: MQTT and CoAP',
        body: 'HTTP headers waste power on tiny battery sensors. MQTT runs publish/subscribe topics over lightweight TCP with QoS 0 (at most once), QoS 1 (at least once), and QoS 2 (exactly once) plus Last Will messages on sudden disconnects. CoAP mirrors REST cleanly over UDP.'
      },
      {
        heading: '4. PWM, ADC, Interrupts, and OTA Security',
        body: 'ADCs quantize continuous sensor voltages; PWM varies duty cycle to dim LEDs or steer motors efficiently. Secure IoT enforces signed firmware Over-The-Air (OTA) updates and per-device TLS certificates rather than shared default passwords.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute 12-bit ADC resolution step on a 3.3V microcontroller reading raw count 2048.',
        steps: [
          'Step 1: Levels = 2^12 = 4096 steps (0..4095).',
          'Step 2: Voltage ~ (2048 / 4095) * 3.3V ~ 1.65V.'
        ]
      },
      {
        problem: 'Example 2: Calculate battery life for a 2000 mAh node drawing 20 mA active (1% duty cycle) and 0.05 mA deep sleep (99% duty cycle).',
        steps: [
          'Step 1: Average current = 0.01 * 20 + 0.99 * 0.05 = 0.20 + 0.0495 ~ 0.25 mA.',
          'Step 2: Estimated life ~ 2000 mAh / 0.25 mA = 8000 hours (~333 days!).'
        ]
      }
    ],
    summary: [
      'Deep-sleep duty cycling dominates battery longevity far more than shaving active CPU clock cycles.',
      'I2C needs external pull-up resistors on SDA/SCL; SPI uses separate Chip Select lines per slave.',
      'Use hardware pin/timer interrupts instead of busy-loop polling to keep MCUs asleep.',
      'MQTT Retained messages deliver the last sensor reading instantly to newly joined dashboards.',
      'Default factory credentials and unsigned OTA updates expose IoT fleets to botnets.'
    ],
    questions: [
      '1. Compare UART, I2C, and SPI across wire count, clock sync, speed, and multi-slave wiring.',
      '2. Explain MQTT QoS 0, 1, and 2 packet handshakes and battery tradeoff.',
      '3. Why is CoAP over UDP advantageous over MQTT on lossy sleep-heavy LPWAN links?',
      '4. Draw a switch-debouncing hardware/software solution for a physical button interrupt.',
      '5. How does Edge computing protect sensitive home camera privacy before cloud upload?'
    ]
  },
  {
    subjectCode: 'PE2',
    subjectName: 'Professional Elective 2',
    filename: '04-software-metrics-ui-and-data-viz.pdf',
    unit: 'Unit 4: Usability Heuristics, Human-Computer Interaction, and Data Visualization',
    title: 'Elective Foundations: HCI and Data Visualization',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers common UX/HCI and data visualization elective topics. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Nielsen Usability Heuristics',
        body: 'Interfaces stay intuitive when they provide Visibility of System Status (progress bars, loading states), Match Real-World Mental Models, Prevent Errors BEFORE submission, Keep Design Consistent, and support Undo/Recovery cleanly.'
      },
      {
        heading: '2. Cognitive Load, Fitts Law, and Hick Law',
        body: 'Fitts Law states pointing time grows with target distance and shrinks with larger target size (keep primary mobile CTAs >= 44px!). Hick Law observes decision latency rises logarithmically with unorganized options (group menus cleanly!).'
      },
      {
        heading: '3. Visual Encoding Accuracy (Cleveland-McGill Hierarchy)',
        body: 'Human eyes judge Position along a common scale (scatter/bar charts) most accurately, Length next, Angle/Area poorly (avoid crowded 3D pie charts!), and Color Shade qualitatively. Always start bar chart axes strictly at zero!'
      },
      {
        heading: '4. Inclusive Design and Responsive Typography',
        body: 'Pair color cues with explicit text/shapes for color-vision deficiency (~8% male population), respect keyboard Tab order, and verify contrast ratios across light/dark surfaces.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Choose the right chart for (a) student quiz score distribution, (b) materials count across 8 semesters, (c) latency vs concurrent users.',
        steps: [
          'Step 1: Score distribution -> Histogram or Box Plot.',
          'Step 2: Discrete semester counts -> Horizontal or Vertical Bar Chart starting at 0.',
          'Step 3: Two continuous measurements -> Scatter Plot (with trend/quantile summary).'
        ]
      },
      {
        problem: 'Example 2: Improve a truncated Y-axis bar chart showing 97% vs 99% looking 3x larger.',
        steps: [
          'Step 1: Starting bar baseline at 96% exaggerates a 2% difference visually by 300%.',
          'Step 2: Reset bar axis baseline to 0% (or switch to a clearly labeled dot plot if magnifying tiny deltas).'
        ]
      }
    ],
    summary: [
      'Never rely solely on red/green color alone to distinguish pass/fail; include explicit labels/icons.',
      'Fitts Law justifies large touch targets and pinning key navigation controls steadily.',
      'Bar charts must start at zero so bar length stays strictly proportional to value.',
      'Think-aloud usability tests with 5 representative students expose major navigation confusion quickly.',
      'Cut non-data chartjunk (3D bevels, heavy gridlines) so quantitative patterns stay clear.'
    ],
    questions: [
      '1. Audit a campus portal form against five of Nielsen 10 Usability Heuristics.',
      '2. Why are grouped bar charts almost always clearer than multi-slice pie charts?',
      '3. Apply Fitts Law to explain why full-width mobile submit buttons reduce tap errors.',
      '4. Contrast summative evaluation (measuring task completion time) vs formative prototype testing.',
      '5. Select a colorblind-safe palette strategy for a 4-category analytics chart.'
    ]
  }
];

generateSemesterPdfs(6, UNITS).catch((err) => {
  console.error('Failed to generate Semester 6 notes:', err);
  process.exit(1);
});
