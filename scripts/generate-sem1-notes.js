const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const NOTES_ROOT = path.resolve(__dirname, '../notes/sem1');
const FOOTER_TEXT = 'Student-prepared study notes. Not an official university publication.';

const UNITS = [
  // ================= MATH =================
  {
    subjectCode: 'MATH',
    subjectName: 'Engineering Mathematics',
    filename: '01-differential-calculus-and-limits.pdf',
    unit: 'Unit 1: Differential Calculus and Limits',
    title: 'Differential Calculus and Limits',
    syllabusNote: 'Topics cover single-variable limits, continuity, and standard derivatives. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Limit of a Function',
        body: 'The limit of f(x) as x approaches a, written lim (x -> a) f(x) = L, describes the value that f(x) gets arbitrarily close to when x approaches a from both the left (x -> a-) and the right (x -> a+). A two-sided limit exists if and only if both one-sided limits exist and are equal to L.'
      },
      {
        heading: '2. Continuity at a Point',
        body: 'A function f(x) is continuous at x = a when three conditions hold: (1) f(a) is defined, (2) lim (x -> a) f(x) exists, and (3) lim (x -> a) f(x) = f(a). Polynomials are continuous everywhere; rational functions are continuous wherever the denominator is nonzero.'
      },
      {
        heading: '3. Derivative as Instantaneous Rate of Change',
        body: 'The derivative f\'(x) measures how rapidly f(x) changes with respect to x and gives the slope of the tangent line at (x, f(x)). By first principles, f\'(x) = lim (h -> 0) [f(x + h) - f(x)] / h. Key rules include the power rule d/dx(x^n) = n*x^(n-1), product rule (uv)\' = u\'v + uv\', quotient rule (u/v)\' = (u\'v - uv\') / v^2, and chain rule d/dx[f(g(x))] = f\'(g(x))*g\'(x).'
      },
      {
        heading: '4. Indeterminate Forms and L\'Hopital\'s Rule',
        body: 'When direct substitution yields 0/0 or infinity/infinity for lim (x -> a) f(x)/g(x), and f and g are differentiable near a with g\'(x) != 0, L\'Hopital\'s Rule states that lim (x -> a) f(x)/g(x) = lim (x -> a) f\'(x)/g\'(x), provided the resulting limit exists or diverges to infinity.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Evaluate lim (x -> 3) (x^2 - 9) / (x - 3).',
        steps: [
          'Step 1: Direct substitution gives (9 - 9)/(3 - 3) = 0/0, an indeterminate form.',
          'Step 2: Factor the numerator as a difference of squares: x^2 - 9 = (x - 3)(x + 3).',
          'Step 3: For x != 3, cancel the common factor (x - 3) to obtain x + 3.',
          'Step 4: Evaluate at x = 3: 3 + 3 = 6. Therefore, the limit is 6.'
        ]
      },
      {
        problem: 'Example 2: Differentiate y = (3x^2 + 1) * sin(2x) with respect to x.',
        steps: [
          'Step 1: Identify u = 3x^2 + 1 and v = sin(2x), and apply the product rule y\' = u\'v + uv\'.',
          'Step 2: Compute u\' = 6x.',
          'Step 3: Compute v\' using the chain rule: d/dx[sin(2x)] = cos(2x) * 2 = 2*cos(2x).',
          'Step 4: Combine terms: dy/dx = 6x*sin(2x) + (3x^2 + 1)*(2*cos(2x)) = 6x*sin(2x) + 2(3x^2 + 1)*cos(2x).'
        ]
      }
    ],
    summary: [
      'A two-sided limit exists only when left-hand and right-hand limits agree.',
      'Continuity at x = a requires f(a) to exist and equal the limit at a.',
      'Differentiability at a point guarantees continuity, though continuity alone does not guarantee differentiability.',
      'Always apply the chain rule when differentiating composite functions.',
      'Use algebraic factoring or L\'Hopital\'s Rule only after confirming a 0/0 or infinity/infinity form.',
      'Critical points where f\'(x) = 0 or f\'(x) is undefined locate candidate local maxima and minima.'
    ],
    questions: [
      '1. Find lim (x -> 0) [sin(5x) / x] and justify your method.',
      '2. Determine the value of k so that f(x) = x^2 + 1 (for x <= 2) and f(x) = k*x + 1 (for x > 2) is continuous at x = 2.',
      '3. Compute dy/dx for y = ln(x^3 + 4x) using the chain rule.',
      '4. Find the equation of the tangent line to y = x^3 - 2x at x = 1.',
      '5. Evaluate lim (x -> infinity) (4x^2 + 3x) / (2x^2 - 7).'
    ]
  },
  {
    subjectCode: 'MATH',
    subjectName: 'Engineering Mathematics',
    filename: '02-partial-differentiation-and-applications.pdf',
    unit: 'Unit 2: Partial Differentiation and Applications',
    title: 'Partial Differentiation and Applications',
    syllabusNote: 'Focuses on multivariable partial derivatives, Euler\'s theorem, and Jacobians. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Partial Derivatives',
        body: 'For a function z = f(x, y) of two independent variables, the first-order partial derivative with respect to x (written df/dx or f_x) treats y as a constant while differentiating with respect to x. Similarly, f_y differentiates with respect to y while holding x fixed.'
      },
      {
        heading: '2. Higher-Order Mixed Partial Derivatives',
        body: 'Second-order partial derivatives include f_xx, f_yy, and mixed derivatives f_xy and f_yx. By Clairaut\'s (Schwarz\'s) theorem, if f_xy and f_yx are both continuous on an open region, then f_xy = f_yx.'
      },
      {
        heading: '3. Total Derivative and Chain Rule',
        body: 'If z = f(x, y) where x = x(t) and y = y(t) are differentiable functions of t, the total derivative is dz/dt = (df/dx)*(dx/dt) + (df/dy)*(dy/dt). For small increments dx and dy, the linear approximation is dz approx f_x*dx + f_y*dy.'
      },
      {
        heading: '4. Homogeneous Functions and Euler\'s Theorem',
        body: 'A function f(x, y) is homogeneous of degree n if f(t*x, t*y) = t^n * f(x, y) for t > 0. Euler\'s theorem states that x*(df/dx) + y*(df/dy) = n * f(x, y). This provides a direct shortcut when checking partial derivative identities.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Find f_x, f_y, and f_xy for f(x, y) = x^3 * y^2 + 5x - 4y.',
        steps: [
          'Step 1: Treat y as constant and differentiate with respect to x: f_x = 3x^2 * y^2 + 5.',
          'Step 2: Treat x as constant and differentiate with respect to y: f_y = 2 * x^3 * y - 4.',
          'Step 3: Differentiate f_x with respect to y: f_xy = d/dy(3x^2 * y^2 + 5) = 6 * x^2 * y.',
          'Step 4: Verify f_yx = d/dx(2 * x^3 * y - 4) = 6 * x^2 * y, confirming f_xy = f_yx.'
        ]
      },
      {
        problem: 'Example 2: Verify Euler\'s Theorem for f(x, y) = x^2 + 3xy + y^2.',
        steps: [
          'Step 1: Check degree: f(tx, ty) = t^2(x^2 + 3xy + y^2) = t^2 * f(x, y), so degree n = 2.',
          'Step 2: Compute f_x = 2x + 3y and f_y = 3x + 2y.',
          'Step 3: Evaluate x*f_x + y*f_y = x(2x + 3y) + y(3x + 2y) = 2x^2 + 6xy + 2y^2.',
          'Step 4: Factor out 2: 2(x^2 + 3xy + y^2) = 2 * f(x, y), matching n * f(x, y).'
        ]
      }
    ],
    summary: [
      'When finding f_x, treat every variable other than x as a fixed constant.',
      'Continuous mixed partial derivatives commute: f_xy = f_yx.',
      'Total differentials approximate error propagation: dz approx f_x*dx + f_y*dy.',
      'Check homogeneity by substituting (tx, ty) and factoring out t^n.',
      'Euler\'s theorem simplifies x*f_x + y*f_y directly to n*f without tedious expansion.',
      'Stationary points of f(x, y) occur where both f_x = 0 and f_y = 0.'
    ],
    questions: [
      '1. Given u(x, y) = e^(2x) * cos(3y), compute u_x, u_y, u_xx, and u_yy.',
      '2. Show that u(x, y) = x^2 - y^2 satisfies Laplace\'s equation u_xx + u_yy = 0.',
      '3. If z = x^2 * y and x = t^2, y = 3t, find dz/dt using the multivariable chain rule.',
      '4. Determine the degree of homogeneity of g(x, y) = (x^3 + y^3) / (x + y) and apply Euler\'s theorem.',
      '5. Estimate the percentage change in area A = l * w of a rectangle if l increases by 2% and w decreases by 1%.'
    ]
  },
  {
    subjectCode: 'MATH',
    subjectName: 'Engineering Mathematics',
    filename: '03-integral-calculus-and-applications.pdf',
    unit: 'Unit 3: Integral Calculus and Applications',
    title: 'Integral Calculus and Applications',
    syllabusNote: 'Includes substitution, integration by parts, and definite integrals. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Antiderivatives and Definite Integrals',
        body: 'An antiderivative F(x) satisfies F\'(x) = f(x), and the indefinite integral is written integral f(x) dx = F(x) + C. By the Fundamental Theorem of Calculus, the definite integral from a to b is integral_a^b f(x) dx = F(b) - F(a), which represents the net signed area under y = f(x).'
      },
      {
        heading: '2. Integration by Substitution',
        body: 'When an integrand has the form f(g(x)) * g\'(x), substitute u = g(x) so du = g\'(x) dx. For definite integrals, convert the limits x = a and x = b directly to u = g(a) and u = g(b) so you do not need to substitute back.'
      },
      {
        heading: '3. Integration by Parts',
        body: 'Derived from the product rule, integration by parts states: integral u dv = u*v - integral v du. A common ordering heuristic for choosing u (using LIATE) prioritizes Logarithmic, Inverse trigonometric, Algebraic, Trigonometric, and Exponential functions.'
      },
      {
        heading: '4. Area Between Curves',
        body: 'If f(x) >= g(x) across [a, b], the area enclosed between y = f(x) and y = g(x) is integral_a^b [f(x) - g(x)] dx. Always sketch or solve f(x) = g(x) first to find intersection bounds.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Evaluate integral_0^2 3x * sqrt(x^2 + 1) dx.',
        steps: [
          'Step 1: Let u = x^2 + 1, which gives du = 2x dx, or x dx = (1/2) du.',
          'Step 2: Change limits: when x = 0, u = 1; when x = 2, u = 2^2 + 1 = 5.',
          'Step 3: Rewrite integral: (3/2) * integral_1^5 u^(1/2) du.',
          'Step 4: Integrate: (3/2) * [ (2/3) * u^(3/2) ] from 1 to 5 = 5^(3/2) - 1^(3/2) = 5*sqrt(5) - 1.'
        ]
      },
      {
        problem: 'Example 2: Compute integral x * e^(2x) dx using integration by parts.',
        steps: [
          'Step 1: Choose u = x (algebraic) and dv = e^(2x) dx (exponential).',
          'Step 2: Differentiate and integrate: du = dx and v = (1/2) * e^(2x).',
          'Step 3: Apply formula u*v - integral v du: (x/2)*e^(2x) - (1/2) * integral e^(2x) dx.',
          'Step 4: Final answer: (x/2)*e^(2x) - (1/4)*e^(2x) + C.'
        ]
      }
    ],
    summary: [
      'Always include the constant of integration +C for indefinite integrals.',
      'Definite integrals give net signed area; split at x-intercepts when computing total unsigned area.',
      'Changing limits during u-substitution avoids back-substitution errors.',
      'Use integration by parts when integrating products like x*e^x, x*sin(x), or ln(x).',
      'Even functions satisfy integral_(-a)^a f(x) dx = 2 * integral_0^a f(x) dx.',
      'Odd functions over symmetric bounds [-a, a] always integrate to 0.'
    ],
    questions: [
      '1. Evaluate integral x * cos(x) dx using integration by parts.',
      '2. Compute integral_1^e [ln(x) / x] dx using substitution.',
      '3. Find the area bounded between y = x^2 and y = 2x in the first quadrant.',
      '4. Evaluate integral_0^pi sin^2(x) dx using the half-angle identity.',
      '5. Find integral 1 / (x^2 - 4) dx using partial fractions.'
    ]
  },
  {
    subjectCode: 'MATH',
    subjectName: 'Engineering Mathematics',
    filename: '04-matrices-and-linear-systems.pdf',
    unit: 'Unit 4: Matrices and Linear Systems of Equations',
    title: 'Matrices and Linear Systems of Equations',
    syllabusNote: 'Covers matrix rank, Gaussian elimination, and eigenvalues. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Matrix Representation of Linear Systems',
        body: 'A system of m linear equations in n unknowns can be written in compact matrix form A*X = B, where A is the m x n coefficient matrix, X is the n x 1 column vector of variables, and B is the m x 1 right-hand side vector. The augmented matrix is [A | B].'
      },
      {
        heading: '2. Elementary Row Operations and Rank',
        body: 'Row operations preserve the solution set: swapping two rows, multiplying a row by a nonzero scalar, or adding a scalar multiple of one row to another. Reducing [A | B] to Row Echelon Form (REF) reveals the rank r(A), which equals the number of nonzero rows. By the Rouche-Capelli theorem, A*X = B is consistent if and only if rank(A) = rank([A | B]).'
      },
      {
        heading: '3. Unique vs Infinite Solutions',
        body: 'For a consistent system with n unknowns: if rank(A) = n, there is a unique solution; if rank(A) < n, there are infinitely many solutions with (n - rank(A)) free parameters.'
      },
      {
        heading: '4. Eigenvalues and Eigenvectors',
        body: 'For an n x n square matrix A, a nonzero vector v is an eigenvector with eigenvalue lambda if A*v = lambda*v. Eigenvalues solve the characteristic equation det(A - lambda*I) = 0, and eigenvectors lie in the null space of (A - lambda*I).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Solve x + 2y = 5 and 3x + 4y = 11 using Gaussian elimination.',
        steps: [
          'Step 1: Form augmented matrix [ 1  2 | 5 ; 3  4 | 11 ].',
          'Step 2: Apply R2 <- R2 - 3*R1 to eliminate x in row 2: [ 1  2 | 5 ; 0  -2 | -4 ].',
          'Step 3: Divide R2 by -2 to get y = 2.',
          'Step 4: Back-substitute y = 2 into R1: x + 2(2) = 5, giving x = 1. Solution: (x, y) = (1, 2).'
        ]
      },
      {
        problem: 'Example 2: Find the eigenvalues of A = [ 4  1 ; 2  3 ].',
        steps: [
          'Step 1: Set up det(A - lambda*I) = det([ 4 - lambda, 1 ; 2, 3 - lambda ]) = 0.',
          'Step 2: Expand determinant: (4 - lambda)(3 - lambda) - 2 = 0.',
          'Step 3: Simplify: lambda^2 - 7*lambda + 10 = 0, which factors as (lambda - 5)(lambda - 2) = 0.',
          'Step 4: The eigenvalues are lambda_1 = 5 and lambda_2 = 2.'
        ]
      }
    ],
    summary: [
      'Elementary row operations never change the solution set of a linear system.',
      'A system A*X = B has at least one solution iff rank(A) = rank([A | B]).',
      'Homogeneous systems A*X = 0 always have at least the trivial solution X = 0.',
      'For a square matrix, det(A) != 0 guarantees A is invertible and A*X = B has a unique solution.',
      'The sum of eigenvalues of A equals its trace, and their product equals det(A).',
      'Always verify eigenvectors by multiplying A*v and comparing with lambda*v.'
    ],
    questions: [
      '1. Use row reduction to find the rank of A = [ 1  2  3 ; 2  4  6 ; 1  1  1 ].',
      '2. Solve the system x + y + z = 6, 2y + 5z = -4, 2x + 5y - z = 27 via Gaussian elimination.',
      '3. Find the value of k for which the system x + 2y = 3 and 2x + ky = 6 has infinitely many solutions.',
      '4. Compute the eigenvalues and corresponding eigenvectors of B = [ 2  0 ; 0  -3 ].',
      '5. Explain why an n x n matrix with eigenvalue 0 cannot be invertible.'
    ]
  },
  {
    subjectCode: 'MATH',
    subjectName: 'Engineering Mathematics',
    filename: '05-first-order-differential-equations.pdf',
    unit: 'Unit 5: First-Order Ordinary Differential Equations',
    title: 'First-Order Ordinary Differential Equations',
    syllabusNote: 'Covers separable, exact, and first-order linear ODEs. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Order, Degree, and Initial Value Problems',
        body: 'An ordinary differential equation (ODE) relates an unknown function y(x) and its derivatives. A first-order ODE involves dy/dx (order 1). Together with an initial condition y(x_0) = y_0, it forms an Initial Value Problem (IVP) that determines the arbitrary constant C.'
      },
      {
        heading: '2. Variable Separable Equations',
        body: 'An ODE of the form dy/dx = g(x) * h(y) is separable. Rewrite it as (1 / h(y)) dy = g(x) dx (for h(y) != 0) and integrate both sides independently to obtain the general solution.'
      },
      {
        heading: '3. First-Order Linear ODEs and Integrating Factor',
        body: 'Standard form for a linear first-order ODE is dy/dx + P(x)*y = Q(x). Multiply the entire equation by the integrating factor IF = exp(integral P(x) dx). The left side collapses into d/dx [y * IF], allowing direct integration: y * IF = integral Q(x) * IF dx + C.'
      },
      {
        heading: '4. Exact Differential Equations',
        body: 'An equation M(x, y) dx + N(x, y) dy = 0 is exact if dM/dy = dN/dx. Its solution is F(x, y) = C, found by integrating M with respect to x (holding y constant) plus integrating terms in N that do not depend on x.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Solve the IVP dy/dx = 2x * y with y(0) = 3.',
        steps: [
          'Step 1: Separate variables (for y != 0): (1/y) dy = 2x dx.',
          'Step 2: Integrate both sides: ln|y| = x^2 + C_1.',
          'Step 3: Exponentiate: y = C * e^(x^2).',
          'Step 4: Apply initial condition y(0) = 3: 3 = C * e^0, so C = 3. Solution: y = 3 * e^(x^2).'
        ]
      },
      {
        problem: 'Example 2: Solve dy/dx + (2/x)*y = 4x (for x > 0).',
        steps: [
          'Step 1: Identify linear form with P(x) = 2/x and Q(x) = 4x.',
          'Step 2: Compute integrating factor: IF = exp(integral 2/x dx) = exp(2*ln(x)) = x^2.',
          'Step 3: Multiply through by x^2: d/dx(x^2 * y) = 4x^3.',
          'Step 4: Integrate: x^2 * y = x^4 + C, giving y = x^2 + C / x^2.'
        ]
      }
    ],
    summary: [
      'First check whether dy/dx separates cleanly into a function of x times a function of y.',
      'For linear ODEs, rewrite into dy/dx + P(x)*y = Q(x) before finding the integrating factor.',
      'Always check dM/dy = dN/dx to test exactness before attempting F(x, y) = C.',
      'A general first-order ODE solution contains one arbitrary constant C.',
      'Use the initial condition only after completing the integration step.',
      'Exponential growth and decay models follow dy/dt = k*y with solution y(t) = y_0 * e^(kt).'
    ],
    questions: [
      '1. Solve dy/dx = (1 + y^2) / (1 + x^2) using separation of variables.',
      '2. Find the integrating factor and general solution for dy/dx + 3y = e^(-2x).',
      '3. Test whether (2x + y) dx + (x + 6y) dy = 0 is exact, and solve it if so.',
      '4. Solve the IVP dy/dx - y = 2 with y(0) = 1.',
      '5. A cup of coffee cools according to dT/dt = -0.1*(T - 25). Write the general expression for T(t).'
    ]
  },

  // ================= DDCO =================
  {
    subjectCode: 'DDCO',
    subjectName: 'Digital Design and Computer Organization',
    filename: '01-number-systems-and-binary-arithmetic.pdf',
    unit: 'Unit 1: Number Systems and Binary Arithmetic',
    title: 'Number Systems and Binary Arithmetic',
    syllabusNote: 'Covers base conversions, signed representations, and 2\'s complement arithmetic. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Positional Number Systems',
        body: 'In a base-r (radix-r) system, a number d_(n-1)...d_1 d_0 has value sum(d_i * r^i). Digital computers use binary (base 2: bits 0 and 1), while programmers frequently group bits into octal (base 8, 3 bits per digit) and hexadecimal (base 16, 4 bits per digit, 0-9 and A-F).'
      },
      {
        heading: '2. Base Conversions',
        body: 'To convert an integer from decimal to base r, repeatedly divide by r and read remainders from bottom to top. To convert binary to hexadecimal, group bits in sets of 4 starting from the binary point and replace each nibble with its hex digit.'
      },
      {
        heading: '3. Signed Number Representations',
        body: 'To represent negative integers in fixed n-bit hardware: Sign-Magnitude puts the sign in the MSB (two zeros +0 and -0); 1\'s Complement inverts all bits; 2\'s Complement inverts all bits and adds 1. With n bits, 2\'s complement represents integers from -2^(n-1) to +2^(n-1) - 1 uniquely with a single zero.'
      },
      {
        heading: '4. Subtraction via 2\'s Complement and Overflow',
        body: 'Hardware computes A - B as A + (2\'s complement of B), discarding any carry out of the MSB. Signed overflow occurs only when adding two numbers of the same sign yields a result with the opposite sign (equivalently, when carry-into MSB != carry-out of MSB).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Convert decimal 45 to 8-bit binary and hexadecimal.',
        steps: [
          'Step 1: Divide 45 repeatedly by 2: 45/2 = 22 R1, 22/2 = 11 R0, 11/2 = 5 R1, 5/2 = 2 R1, 2/2 = 1 R0, 1/2 = 0 R1.',
          'Step 2: Read remainders bottom-to-top: 101101. Pad to 8 bits: 00101101.',
          'Step 3: Split into 4-bit nibbles: 0010 (2) and 1101 (13 = D).',
          'Step 4: Therefore 45_10 = 00101101_2 = 2D_16.'
        ]
      },
      {
        problem: 'Example 2: Compute 18 - 25 in 8-bit 2\'s complement arithmetic.',
        steps: [
          'Step 1: +18 in 8-bit binary = 00010010; +25 = 00011001.',
          'Step 2: Find -25 by inverting bits of +25 (11100110) and adding 1: 11100111.',
          'Step 3: Add +18 and (-25): 00010010 + 11100111 = 11111001 (MSB is 1, negative).',
          'Step 4: Verify magnitude by taking 2\'s complement of 11111001: 00000110 + 1 = 00000111 = 7, so result is -7.'
        ]
      }
    ],
    summary: [
      'One hexadecimal digit corresponds cleanly to exactly 4 binary bits.',
      'An n-bit unsigned integer spans 0 to 2^n - 1.',
      '2\'s complement has only one representation for zero and allows subtraction via an adder.',
      'Quick 2\'s complement shortcut: copy bits from right to left up to and including the first 1, then flip all remaining bits.',
      'Adding a positive and a negative number in 2\'s complement can never overflow.',
      'Overflow happens only when two positive operands produce a negative sum or two negative operands produce a positive sum.'
    ],
    questions: [
      '1. Convert 10110110_2 to decimal (unsigned) and to hexadecimal.',
      '2. Express -36 in 8-bit Sign-Magnitude, 1\'s Complement, and 2\'s Complement forms.',
      '3. Compute 52 - 19 using 8-bit 2\'s complement addition.',
      '4. In 4-bit 2\'s complement arithmetic, add +6 (0110) and +5 (0101). Does overflow occur? Explain.',
      '5. Convert hexadecimal 3F_16 directly to octal without passing through decimal.'
    ]
  },
  {
    subjectCode: 'DDCO',
    subjectName: 'Digital Design and Computer Organization',
    filename: '02-boolean-algebra-and-logic-gates.pdf',
    unit: 'Unit 2: Boolean Algebra and Logic Gates',
    title: 'Boolean Algebra and Logic Gates',
    syllabusNote: 'Covers logic gates, Boolean theorems, De Morgan\'s laws, and canonical forms. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Basic and Universal Logic Gates',
        body: 'Boolean variables take values 0 (LOW/FALSE) or 1 (HIGH/TRUE). Fundamental gates are AND (A*B), OR (A+B), and NOT (A\'). NAND and NOR are called universal gates because any Boolean expression can be built using only NAND gates or only NOR gates. XOR (A (+) B) outputs 1 when inputs differ.'
      },
      {
        heading: '2. Essential Boolean Laws',
        body: 'Key algebraic identities include Identity (A + 0 = A, A*1 = A), Null (A + 1 = 1, A*0 = 0), Idempotent (A + A = A, A*A = A), Complement (A + A\' = 1, A*A\' = 0), Distributive (A*(B+C) = AB + AC and A + BC = (A+B)(A+C)), and Absorption (A + AB = A).'
      },
      {
        heading: '3. De Morgan\'s Theorems',
        body: 'De Morgan\'s two laws allow converting ANDs to ORs and vice versa: (A + B)\' = A\' * B\' and (A * B)\' = A\' + B\'. In words: break the bar, change the sign.'
      },
      {
        heading: '4. Canonical SOP and POS Forms',
        body: 'A minterm is a product term containing every variable once (true or complemented) corresponding to a 1 in the truth table. Sum of Minterms gives Canonical Sum of Products (SOP). Similarly, Product of Maxterms gives Canonical Product of Sums (POS) corresponding to 0 rows.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Simplify F(A, B, C) = A\'B\'C + A\'BC + AB\'C + ABC algebraically.',
        steps: [
          'Step 1: Factor C out of every term: F = C(A\'B\' + A\'B + AB\' + AB).',
          'Step 2: Group inside parentheses: A\'(B\' + B) + A(B\' + B).',
          'Step 3: Since B\' + B = 1, this becomes A\'(1) + A(1) = A\' + A = 1.',
          'Step 4: Therefore F = C * 1 = C.'
        ]
      },
      {
        problem: 'Example 2: Apply De Morgan\'s Law to complement F = (A*B\' + C)\'.',
        steps: [
          'Step 1: Complement both sides: F\' = ((A*B\' + C)\')\'.',
          'Step 2: Double negation cancels: F\' = A*B\' + C.',
          'Step 3: To push the outer bar inward on the original expression F = (A*B\' + C)\': F = (A*B\')\' * C\' = (A\' + B) * C\'.'
        ]
      }
    ],
    summary: [
      'NAND and NOR are universal gates and form the basis of real CMOS hardware implementations.',
      'De Morgan\'s rule: complement individual literals and swap AND with OR.',
      'Absorption law A + AB = A removes redundant terms rapidly.',
      'Canonical SOP sums minterms where output F = 1; Canonical POS multiplies maxterms where F = 0.',
      'XOR is 1 when an odd number of inputs are 1 (parity detector).',
      'Always verify simplified expressions against the original truth table.'
    ],
    questions: [
      '1. Prove algebraically that A + A\'B = A + B.',
      '2. Realize the NOT, AND, and OR gates using only 2-input NAND gates.',
      '3. Convert F(A, B, C) = A + B\'C into Canonical Sum of Minterms form.',
      '4. Use De Morgan\'s theorem to find the complement of G = (X + Y\') * (Z\' + W).',
      '5. Draw the truth table for a 2-input XNOR gate and write its SOP expression.'
    ]
  },
  {
    subjectCode: 'DDCO',
    subjectName: 'Digital Design and Computer Organization',
    filename: '03-karnaugh-maps-and-simplification.pdf',
    unit: 'Unit 3: Karnaugh Maps and Circuit Simplification',
    title: 'Karnaugh Maps and Circuit Simplification',
    syllabusNote: 'Covers 2, 3, and 4-variable K-maps and don\'t-care conditions. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Purpose and Gray Code Ordering',
        body: 'A Karnaugh map (K-map) arranges truth-table cells visually so adjacent cells differ in exactly one variable (Gray code sequence: 00, 01, 11, 10). Cells on opposite outer edges also wrap around adjacently.'
      },
      {
        heading: '2. Grouping Rules for SOP',
        body: 'To obtain a minimal Sum of Products (SOP) expression, cover all 1-cells using rectangular groups whose sizes are powers of two (1, 2, 4, 8, 16). Each larger group eliminates more variables: a pair removes 1 variable, a quad removes 2, and an octet removes 3. Make groups as large as possible and use the fewest groups.'
      },
      {
        heading: '3. Prime Implicants and Essential Prime Implicants',
        body: 'A prime implicant is a group of 1s that cannot be enlarged further. An essential prime implicant covers at least one 1-cell that no other prime implicant covers; every essential prime implicant must appear in the minimal cover.'
      },
      {
        heading: '4. Don\'t-Care Conditions (X)',
        body: 'For input combinations that never occur (such as invalid BCD codes 1010 through 1111), outputs are marked X (don\'t care). Include an X inside a group only if doing so makes the group larger and simplifies the final expression; leave unused Xs out.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Minimize F(A, B, C) = sum m(0, 2, 4, 6) using a 3-variable K-map.',
        steps: [
          'Step 1: Place 1s in cells 0 (000), 2 (010), 4 (100), and 6 (110).',
          'Step 2: Notice all four 1s occupy the rightmost column (BC = 00) and left column wrap-around where C = 0.',
          'Step 3: Combine all four cells into a single quad where A varies (0, 1) and B varies (0, 1), while C stays 0.',
          'Step 4: Minimal SOP expression: F = C\'.'
        ]
      },
      {
        problem: 'Example 2: Minimize F(A, B, C, D) = sum m(1, 3, 5, 7) + d(9, 11, 13, 15).',
        steps: [
          'Step 1: Cells 1, 3, 5, 7 all have A = 0 and D = 1 (forming a quad A\'D).',
          'Step 2: Don\'t-cares 9, 11, 13, 15 all have A = 1 and D = 1.',
          'Step 3: Using the don\'t-cares merges the quad into an 8-cell octet (all 8 cells where D = 1).',
          'Step 4: A, B, and C all change within the octet, leaving F = D.'
        ]
      }
    ],
    summary: [
      'Always label K-map axes in Gray code order (00, 01, 11, 10), never standard binary.',
      'Only group powers of 2 (1, 2, 4, 8, 16) in rectangular shapes.',
      'Opposite edges and corners of a K-map wrap around and are adjacent.',
      'Identify essential prime implicants first to avoid redundant groups.',
      'Include don\'t-cares (X) only when they allow a strictly larger power-of-2 group.',
      'To find minimal POS directly from a K-map, group the 0-cells instead of 1-cells.'
    ],
    questions: [
      '1. Minimize F(A, B, C) = sum m(1, 2, 3, 5, 7) using a 3-variable K-map.',
      '2. Minimize F(A, B, C, D) = sum m(0, 2, 8, 10, 5, 7, 13, 15) using corner wrap-around.',
      '3. Find both minimal SOP and minimal POS for F(W, X, Y, Z) = sum m(0, 1, 2, 4, 5, 6, 8, 9, 12, 13, 14).',
      '4. Minimize F(A, B, C, D) = sum m(4, 5, 6, 7) + d(12, 13, 14, 15).',
      '5. Why are K-map rows and columns ordered 00, 01, 11, 10 instead of 00, 01, 10, 11?'
    ]
  },
  {
    subjectCode: 'DDCO',
    subjectName: 'Digital Design and Computer Organization',
    filename: '04-combinational-logic-circuits.pdf',
    unit: 'Unit 4: Combinational Logic Circuits',
    title: 'Combinational Logic Circuits',
    syllabusNote: 'Covers adders, multiplexers, decoders, and encoders. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Combinational Circuits Overview',
        body: 'In a combinational logic circuit, outputs at any instant depend solely on the current combination of inputs (no memory or clock). Design follows four steps: problem specification, truth table construction, K-map simplification, and gate-level implementation.'
      },
      {
        heading: '2. Half Adder and Full Adder',
        body: 'A Half Adder adds two bits A and B, producing Sum = A (+) B and Carry = A*B. Because it has no Carry-in input, multi-bit addition uses a Full Adder with inputs A, B, and Cin: Sum = A (+) B (+) Cin and Cout = A*B + Cin*(A (+) B). Chaining n full adders creates an n-bit ripple-carry adder.'
      },
      {
        heading: '3. Multiplexers (MUX)',
        body: 'A 2^n-to-1 Multiplexer routes one of 2^n data lines to a single output using n select lines. Any boolean function of n+1 variables can be implemented using a 2^n-to-1 MUX by connecting n variables to the select lines and feeding 0, 1, the remaining variable, or its complement into the data inputs.'
      },
      {
        heading: '4. Decoders and Encoders',
        body: 'An n-to-2^n Decoder converts an n-bit binary input into a unique active output line among 2^n lines (generating all minterms). An Encoder performs the reverse mapping from 2^n lines to n bits; a Priority Encoder resolves multiple simultaneous active inputs by outputting the index of the highest-priority input.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute Full Adder outputs when A = 1, B = 1, and Cin = 0.',
        steps: [
          'Step 1: Compute Sum = A (+) B (+) Cin = 1 (+) 1 (+) 0 = 0 (+) 0 = 0.',
          'Step 2: Compute Cout = (A*B) + Cin*(A (+) B) = (1*1) + 0*(0) = 1.',
          'Step 3: In binary, 1 + 1 + 0 = 10_2 (Sum = 0, Cout = 1).'
        ]
      },
      {
        problem: 'Example 2: Implement F(A, B, C) = sum m(1, 3, 4, 7) using a 4:1 MUX with select lines A and B.',
        steps: [
          'Step 1: Group minterms by AB: AB=00 covers m0,m1; AB=01 covers m2,m3; AB=10 covers m4,m5; AB=11 covers m6,m7.',
          'Step 2: For AB=00, m1 is present (C=1) and m0 is absent (C=0), so I0 = C.',
          'Step 3: For AB=01, m3 is present -> I1 = C. For AB=10, m4 is present -> I2 = C\'. For AB=11, m7 is present -> I3 = C.',
          'Step 4: Connect A, B to S1, S0 and wire I0=C, I1=C, I2=C\', I3=C.'
        ]
      }
    ],
    summary: [
      'Combinational circuits have zero memory; output depends strictly on present inputs.',
      'A Full Adder can be constructed from two Half Adders and one OR gate.',
      'Multiplexers act as digital data selectors and universal function generators.',
      'A 3-to-8 decoder generates all 8 minterms of 3 variables; OR-ing selected outputs implements any 3-variable function.',
      'Priority encoders resolve simultaneous input assertions deterministically.',
      'Propagation delay accumulates along the carry chain in ripple-carry adders.'
    ],
    questions: [
      '1. Draw the truth table and logic diagram of a Half Adder and a Full Adder.',
      '2. Show how to build a 4:1 multiplexer using only 2:1 multiplexers.',
      '3. Implement F(A, B, C) = sum m(0, 2, 5, 7) using a 3-to-8 decoder and an OR gate.',
      '4. Explain how a 4-bit ripple-carry adder can perform subtraction using XOR gates and Cin = 1.',
      '5. Why is a priority encoder needed instead of a basic encoder in interrupt controllers?'
    ]
  },
  {
    subjectCode: 'DDCO',
    subjectName: 'Digital Design and Computer Organization',
    filename: '05-sequential-circuits-and-flip-flops.pdf',
    unit: 'Unit 5: Sequential Circuits and Flip-Flops',
    title: 'Sequential Circuits and Flip-Flops',
    syllabusNote: 'Covers SR, D, JK, T flip-flops, and basic registers/counters. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Combinational vs Sequential Circuits',
        body: 'Unlike combinational circuits, sequential circuits include storage elements so outputs depend on both present inputs and stored past state. Synchronous sequential circuits coordinate state updates with a shared clock signal.'
      },
      {
        heading: '2. Latches vs Flip-Flops',
        body: 'A latch is level-sensitive (transparent whenever its enable signal is active). A flip-flop is edge-triggered, capturing input values only on a rising (0 -> 1) or falling (1 -> 0) clock edge, making timing predictable in synchronous processors.'
      },
      {
        heading: '3. Common Flip-Flop Types (Characteristic Equations)',
        body: 'D Flip-Flop (Data/Delay): Q(next) = D. SR Flip-Flop: S sets Q=1, R resets Q=0, S=R=1 is forbidden. JK Flip-Flop resolves S=R=1 by toggling Q(next) = J*Q\' + K\'*Q. T Flip-Flop (Toggle): Q(next) = T (+) Q (holds when T=0, toggles when T=1).'
      },
      {
        heading: '4. Registers and Counters',
        body: 'Grouping n D flip-flops sharing a common clock creates an n-bit register capable of storing an n-bit word or shifting data bit-by-bit (shift register). Connecting flip-flops to step through a fixed binary sequence (e.g., 000 to 111) creates a binary counter.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Given current state Q = 1 for a JK flip-flop, find Q(next) for (J=0, K=1) and (J=1, K=1).',
        steps: [
          'Step 1: Recall JK characteristic equation Q(next) = J*Q\' + K\'*Q.',
          'Step 2: For J=0, K=1, Q=1: Q(next) = 0*0 + 0*1 = 0 (Reset).',
          'Step 3: For J=1, K=1, Q=1: Q(next) = 1*0 + 0*1 = 0 (Toggled from 1 to 0).'
        ]
      },
      {
        problem: 'Example 2: How many flip-flops are required to build a mod-16 binary counter?',
        steps: [
          'Step 1: A mod-16 counter cycles through 16 distinct states (0 through 15).',
          'Step 2: With n flip-flops, 2^n states can be represented.',
          'Step 3: Solve 2^n >= 16 -> n = 4 flip-flops.'
        ]
      }
    ],
    summary: [
      'Sequential logic combines combinational gates with memory elements.',
      'Edge-triggered flip-flops prevent race conditions common in level-triggered latches.',
      'D flip-flops simply copy D to Q on each clock edge, ideal for CPU registers.',
      'JK flip-flops eliminate the invalid S=R=1 state by toggling Q when J=K=1.',
      'Wiring J and K together turns a JK flip-flop into a T (toggle) flip-flop.',
      'An n-bit counter has at most 2^n states before wrapping around.'
    ],
    questions: [
      '1. Distinguish clearly between a level-sensitive D latch and a positive-edge-triggered D flip-flop.',
      '2. Write the truth table and characteristic equation for a T flip-flop.',
      '3. Show how to convert a JK flip-flop into a D flip-flop using one inverter.',
      '4. What happens in an SR latch if both S and R are 1 and then return simultaneously to 0?',
      '5. How many flip-flops are needed for a mod-10 (decade) counter, and how many states are unused?'
    ]
  },

  // ================= OOP =================
  {
    subjectCode: 'OOP',
    subjectName: 'Object Oriented Programming',
    filename: '01-programming-basics-and-control-flow.pdf',
    unit: 'Unit 1: Structured Programming Basics and Control Flow',
    title: 'Structured Programming Basics and Control Flow',
    syllabusNote: 'Covers variables, types, branching, and loops using language-neutral pseudocode/C++/Java style. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Variables, Data Types, and Expressions',
        body: 'A variable names a typed memory location that stores data such as integers (int), floating-point numbers (double), booleans (bool), characters (char), or text (string). Strongly typed languages require declaring each variable\'s type so the compiler catches type mismatches early.'
      },
      {
        heading: '2. Conditional Branching (if / else / switch)',
        body: 'Conditional statements control which code block executes based on boolean predicates. Use if / else-if / else for range checks or complex conditions (e.g., score >= 90), and switch when branching on discrete exact values of a single integer or enum variable.'
      },
      {
        heading: '3. Iteration (for, while, do-while)',
        body: 'Loops repeat a block while a continuation condition holds. Use a for loop when the iteration count is known beforehand (such as scanning array indices 0 to n-1). Use a while loop when repetition depends on a sentinel or convergence condition, and do-while when the loop body must execute at least once.'
      },
      {
        heading: '4. Functions and Modular Decomposition',
        body: 'Functions encapsulate a single well-defined task, take typed parameters, and return a result (or void). Breaking large programs into small, focused functions reduces code duplication and simplifies unit testing.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace a loop that computes the sum of even integers from 2 to 10.',
        steps: [
          'Step 1: Initialize int sum = 0.',
          'Step 2: Loop for (int i = 2; i <= 10; i += 2): iterations take i = 2, 4, 6, 8, 10.',
          'Step 3: Successive values of sum: 0+2=2, 2+4=6, 6+6=12, 12+8=20, 20+10=30.',
          'Step 4: Loop terminates when i reaches 12 (> 10). Output is 30.'
        ]
      },
      {
        problem: 'Example 2: Identify the bug in: if (x = 5) { print("Five"); }.',
        steps: [
          'Step 1: Single "=" is assignment, not equality comparison ("==").',
          'Step 2: In C-like languages, x = 5 overwrites x with 5 and evaluates to nonzero (true).',
          'Step 3: Fix by writing if (x == 5) so x is compared without mutating it.'
        ]
      }
    ],
    summary: [
      'Choose descriptive variable names and initialize variables before reading them.',
      'Remember the difference between assignment (=) and equality testing (==).',
      'Always ensure loop variables progress toward termination to prevent infinite loops.',
      'Prefer <= or < carefully on array indices: valid indices for size N are 0 through N-1.',
      'Use break and continue sparingly so loop exit paths remain easy to trace.',
      'Keep each function focused on one clear responsibility.'
    ],
    questions: [
      '1. Write a loop that prints the multiplication table of a given integer n from 1 to 10.',
      '2. Explain the difference between a while loop and a do-while loop with a practical input-validation example.',
      '3. Trace the output of: int a = 5; int b = a++; int c = ++a;.',
      '4. Write a function isPrime(int n) that returns true if n is prime and false otherwise.',
      '5. Why does integer division 7 / 2 produce 3 in languages like C++ and Java, and how do you obtain 3.5?'
    ]
  },
  {
    subjectCode: 'OOP',
    subjectName: 'Object Oriented Programming',
    filename: '02-classes-objects-and-encapsulation.pdf',
    unit: 'Unit 2: Classes, Objects, and Encapsulation',
    title: 'Classes, Objects, and Encapsulation',
    syllabusNote: 'Introduces OOP modeling, access modifiers, and invariants. Check against your syllabus.',
    concepts: [
      {
        heading: '1. From Procedural to Object-Oriented Thinking',
        body: 'Procedural programming treats data and functions separately. Object-Oriented Programming (OOP) bundles data (fields/attributes) and operations (methods) that act on that data into cohesive units called objects, designed from blueprints called classes.'
      },
      {
        heading: '2. Class vs Object',
        body: 'A class defines a blueprint specifying what attributes and methods each instance has (e.g., BankAccount with balance and deposit()). An object is a concrete instance allocated in memory with its own state (e.g., aliceAccount with balance 5000).'
      },
      {
        heading: '3. Encapsulation and Information Hiding',
        body: 'Encapsulation pairs state and behavior inside a class and restricts direct external access to internal fields. Marking fields private prevents outside code from corrupting invariants (such as setting an account balance to -1000 directly). Controlled public methods (getters/setters or domain actions like withdraw()) validate every change.'
      },
      {
        heading: '4. Access Specifiers',
        body: 'Most OOP languages use three main visibility levels: private (accessible only inside the defining class), protected (accessible in the class and subclasses), and public (accessible from any caller).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Design an encapsulated Rectangle class that prevents negative dimensions.',
        steps: [
          'Step 1: Declare width and height as private double fields.',
          'Step 2: Provide a public setter setDimensions(w, h) that checks if (w > 0 && h > 0) before updating.',
          'Step 3: Provide a public method area() returning width * height.',
          'Step 4: External code cannot bypass validation because width and height are private.'
        ]
      },
      {
        problem: 'Example 2: Explain why two Student objects can have different names yet share the same class.',
        steps: [
          'Step 1: The Student class defines the structure (name, rollNumber) once.',
          'Step 2: Instantiating s1 = new Student() and s2 = new Student() allocates two separate objects.',
          'Step 3: Updating s1.setName("Asha") modifies only s1\'s fields while s2 remains independent.'
        ]
      }
    ],
    summary: [
      'A class is a compile-time blueprint; an object is a runtime instance with state.',
      'Encapsulation hides internal representation behind a clean public interface.',
      'Default to private for fields and expose only well-validated public methods.',
      'Getters read controlled state; domain methods like deposit() enforce business rules better than raw setters.',
      'Changing a private field\'s internal format does not break external callers if the public method signature stays unchanged.'
    ],
    questions: [
      '1. Differentiate between a class and an object using a real-world engineering example.',
      '2. Why is making all fields public considered poor OOP design?',
      '3. Design a Temperature class storing Celsius privately, with methods to read both Celsius and Fahrenheit.',
      '4. Compare private, protected, and public access modifiers.',
      '5. What is a class invariant? Give an example for a Date class (day, month, year).'
    ]
  },
  {
    subjectCode: 'OOP',
    subjectName: 'Object Oriented Programming',
    filename: '03-constructors-methods-and-overloading.pdf',
    unit: 'Unit 3: Constructors, Methods, and Overloading',
    title: 'Constructors, Methods, and Overloading',
    syllabusNote: 'Covers object initialization, static members, and compile-time overloading. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Constructors and Object Initialization',
        body: 'A constructor is a special member function sharing the exact name of its class (with no return type) that runs automatically whenever a new object is created. Its job is to initialize all fields into a valid state right at creation.'
      },
      {
        heading: '2. Default vs Parameterized Constructors',
        body: 'A no-argument (default) constructor initializes fields to sensible defaults (e.g., balance = 0). A parameterized constructor accepts initial values as arguments. If you define any custom constructor, most compilers stop generating the automatic default constructor unless you explicitly write one.'
      },
      {
        heading: '3. Method Overloading (Compile-Time Polymorphism)',
        body: 'Overloading lets a class define multiple methods (or constructors) with the same name as long as their parameter lists differ in number, type, or order of types. Changing only the return type is not enough for overloading because the compiler resolves calls based on arguments.'
      },
      {
        heading: '4. The "this" Reference and Static Members',
        body: 'Inside an instance method, "this" refers to the current invoking object, useful when parameter names shadow field names (e.g., this.name = name). Static fields and methods belong to the class itself rather than any single object (e.g., counting total objects created).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace constructor overloading for a Point(x, y) class.',
        steps: [
          'Step 1: Point() initializes x = 0, y = 0 (origin).',
          'Step 2: Point(double x, double y) initializes this.x = x, this.y = y.',
          'Step 3: Calling new Point() invokes the 0-arg constructor; calling new Point(3, 4) invokes the 2-arg constructor.'
        ]
      },
      {
        problem: 'Example 2: Which overloaded method is invalid? (a) add(int, int) vs add(double, double); (b) add(int, int) returning int vs add(int, int) returning double.',
        steps: [
          'Step 1: Pair (a) differs in parameter types (int vs double), so it is valid overloading.',
          'Step 2: Pair (b) has identical parameter list (int, int) and differs only in return type.',
          'Step 3: Therefore pair (b) causes a compile-time duplicate method error.'
        ]
      }
    ],
    summary: [
      'Constructors have the same name as the class and no return type.',
      'Define both default and parameterized constructors when callers need flexible initialization.',
      'Method overloading depends on parameter count or parameter types, never return type alone.',
      'Use the "this" keyword to disambiguate field names from constructor/method parameters.',
      'Static fields share one value across all instances of a class.',
      'Static methods cannot access non-static instance fields directly without an object reference.'
    ],
    questions: [
      '1. What happens when a class defines a parameterized constructor without a no-argument constructor, and someone writes new MyClass()?',
      '2. Write three overloaded print() methods for printing an integer, a string, and an integer array.',
      '3. Why is the return type not considered part of the signature for method overloading?',
      '4. Explain how a static counter field can track how many instances of a Book class have been constructed.',
      '5. Show how "this" resolves variable shadowing in a constructor.'
    ]
  },
  {
    subjectCode: 'OOP',
    subjectName: 'Object Oriented Programming',
    filename: '04-inheritance-and-polymorphism.pdf',
    unit: 'Unit 4: Inheritance and Polymorphism Fundamentals',
    title: 'Inheritance and Polymorphism Fundamentals',
    syllabusNote: 'Introduces IS-A hierarchies, method overriding, and dynamic dispatch. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Inheritance ("IS-A" Relationship)',
        body: 'Inheritance enables a new class (subclass / derived class) to acquire fields and non-private methods from an existing class (superclass / base class). For example, CheckingAccount extends Account, modeling an IS-A relationship while reusing shared balance logic.'
      },
      {
        heading: '2. Constructor Chaining and super / base Calls',
        body: 'When creating a subclass object, the superclass constructor must execute first to initialize inherited state. Subclasses invoke parent constructors via super(...) (in Java) or member initializer lists (in C++).'
      },
      {
        heading: '3. Method Overriding (Runtime Polymorphism)',
        body: 'Method overriding allows a subclass to provide a specialized implementation of a method already declared in its superclass, using the exact same name and parameter signature. Unlike overloading (resolved at compile time), overriding enables dynamic dispatch at runtime based on the actual object type.'
      },
      {
        heading: '4. Abstract Classes and Interfaces',
        body: 'An abstract class defines common state and at least one abstract (unimplemented) method that concrete subclasses must override. Interfaces specify a pure behavioral contract (e.g., Drawable or Comparable) that unrelated classes can implement.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace runtime polymorphism on a Shape array holding Circle and Square objects.',
        steps: [
          'Step 1: Base class Shape defines virtual/overridable double area().',
          'Step 2: Circle overrides area() to return pi * r * r; Square overrides area() to return side * side.',
          'Step 3: Looping over Shape[] shapes and calling s.area() invokes Circle\'s formula on Circle objects and Square\'s formula on Square objects automatically at runtime.'
        ]
      },
      {
        problem: 'Example 2: Should Stack inherit from ArrayList (IS-A), or contain an ArrayList (HAS-A)?',
        steps: [
          'Step 1: If Stack extends ArrayList, callers inherit add(index, element) and remove(index), breaking LIFO rules.',
          'Step 2: A Stack HAS-A list internally rather than BEING a random-access list.',
          'Step 3: Prefer composition (private List inside Stack) over inheritance whenever IS-A does not strictly hold.'
        ]
      }
    ],
    summary: [
      'Use inheritance only when a genuine IS-A relationship exists; otherwise prefer composition (HAS-A).',
      'Method overloading happens within one class (compile-time); method overriding spans parent/child classes (runtime).',
      'Superclass constructors run before subclass body initialization.',
      'Polymorphism allows one general loop over base references to behave differently per concrete subclass.',
      'Abstract classes cannot be instantiated directly; they serve as shared templates for subclasses.',
      'Interfaces decouple behavior contracts from concrete implementation hierarchies.'
    ],
    questions: [
      '1. Compare method overloading and method overriding across binding time, class scope, and signatures.',
      '2. Explain the "IS-A" vs "HAS-A" distinction with one valid example of each.',
      '3. Trace the constructor execution order when instantiating class C where C extends B and B extends A.',
      '4. Why might a programmer declare a Shape base class abstract instead of concrete?',
      '5. Write a small hierarchy with Employee (base) and FullTimeEmployee / PartTimeEmployee (subclasses) overriding calculatePay().'
    ]
  }
];

function createPdf(unit) {
  return new Promise((resolve, reject) => {
    const dir = path.join(NOTES_ROOT, unit.subjectCode);
    fs.mkdirSync(dir, { recursive: true });
    const outPath = path.join(dir, unit.filename);

    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 56, bottom: 64, left: 54, right: 54 },
      bufferPages: true
    });

    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    // Header banner
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#616F84')
      .text(`${unit.subjectCode} - ${unit.subjectName} | Semester 1`, { align: 'left' });
    doc.moveDown(0.3);
    doc.font('Helvetica-Bold').fontSize(20).fillColor('#2B2623')
      .text(unit.title);
    doc.font('Helvetica').fontSize(11).fillColor('#685C54')
      .text(unit.unit);
    doc.moveDown(0.4);
    doc.font('Helvetica-Oblique').fontSize(9.5).fillColor('#685C54')
      .text(unit.syllabusNote);

    doc.moveDown(0.6);
    doc.moveTo(54, doc.y).lineTo(541, doc.y).strokeColor('#DCD1C7').lineWidth(1).stroke();
    doc.moveDown(0.8);

    // Key Definitions and Concepts
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text('Key Definitions and Concepts');
    doc.moveDown(0.4);

    for (const c of unit.concepts) {
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#2B2623').text(c.heading);
      doc.moveDown(0.15);
      doc.font('Helvetica').fontSize(10.5).fillColor('#2B2623').text(c.body, { lineGap: 3 });
      doc.moveDown(0.5);
    }

    // Worked Examples
    doc.moveDown(0.3);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text('Worked Examples');
    doc.moveDown(0.4);

    for (const ex of unit.examples) {
      doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#2B2623').text(ex.problem);
      doc.moveDown(0.2);
      for (const step of ex.steps) {
        doc.font('Helvetica').fontSize(10).fillColor('#2B2623').text(step, { indent: 12, lineGap: 2 });
      }
      doc.moveDown(0.5);
    }

    // Revision Summary
    doc.moveDown(0.3);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text('Revision Summary');
    doc.moveDown(0.4);

    for (const bullet of unit.summary) {
      doc.font('Helvetica').fontSize(10.5).fillColor('#2B2623').text(`* ${bullet}`, { indent: 10, lineGap: 2 });
    }

    // Practice Questions
    doc.moveDown(0.6);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text('Practice Questions');
    doc.moveDown(0.4);

    for (const q of unit.questions) {
      doc.font('Helvetica').fontSize(10.5).fillColor('#2B2623').text(q, { lineGap: 3 });
      doc.moveDown(0.2);
    }

    // Add footer to every page
    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      const bottomY = doc.page.height - 40;
      doc.moveTo(54, bottomY - 8).lineTo(541, bottomY - 8).strokeColor('#DCD1C7').lineWidth(0.5).stroke();
      doc.font('Helvetica').fontSize(8.5).fillColor('#685C54')
        .text(FOOTER_TEXT, 54, bottomY, { width: 380, align: 'left', lineBreak: false });
      doc.text(`Page ${i + 1} of ${pages.count}`, 440, bottomY, { width: 100, align: 'right', lineBreak: false });
    }

    doc.end();
    stream.on('finish', () => resolve(outPath));
    stream.on('error', reject);
  });
}

async function generateAll() {
  console.log(`Generating ${UNITS.length} Semester 1 PDF study notes into ${NOTES_ROOT}...`);
  for (const unit of UNITS) {
    const out = await createPdf(unit);
    console.log(`  Created ${path.relative(process.cwd(), out)}`);
  }
  console.log('Done generating Semester 1 study notes.');
}

generateAll().catch((err) => {
  console.error('Failed to generate notes:', err);
  process.exit(1);
});
