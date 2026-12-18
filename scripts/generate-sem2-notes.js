const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const NOTES_ROOT = path.resolve(__dirname, '../notes/sem2');
const FOOTER_TEXT = 'Student-prepared study notes. Not an official university publication.';

const UNITS = [
  // ================= MATH2 =================
  {
    subjectCode: 'MATH2',
    subjectName: 'Engineering Mathematics II',
    filename: '01-second-order-linear-odes.pdf',
    unit: 'Unit 1: Second-Order Linear Differential Equations',
    title: 'Second-Order Linear Differential Equations',
    syllabusNote: 'Covers constant-coefficient homogeneous and non-homogeneous ODEs. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Standard Form and Principle of Superposition',
        body: 'A second-order linear ODE with constant coefficients has the form a*y\'\' + b*y\' + c*y = g(x) with a != 0. When g(x) = 0, the equation is homogeneous. If y_1(x) and y_2(x) are two linearly independent solutions of the homogeneous equation, then y_c(x) = C_1*y_1(x) + C_2*y_2(x) is the complementary function.'
      },
      {
        heading: '2. Auxiliary (Characteristic) Equation',
        body: 'Substituting y = e^(m*x) into a*y\'\' + b*y\' + c*y = 0 yields a*m^2 + b*m + c = 0. Three root cases determine y_c: (1) Distinct real roots m_1 != m_2 give C_1*e^(m_1*x) + C_2*e^(m_2*x); (2) Repeated real root m gives (C_1 + C_2*x)*e^(m*x); (3) Complex conjugate roots alpha +/- i*beta give e^(alpha*x) * (C_1*cos(beta*x) + C_2*sin(beta*x)).'
      },
      {
        heading: '3. Non-Homogeneous ODEs and Particular Integral',
        body: 'For a*y\'\' + b*y\' + c*y = g(x), the general solution is y = y_c + y_p, where y_p is any single function satisfying the non-homogeneous equation. Under the method of undetermined coefficients, guess a trial form matching g(x) (polynomial, exponential, sine/cosine), and multiply by x (or x^2) if the trial term overlaps with y_c.'
      },
      {
        heading: '4. Engineering Resonance and Damping',
        body: 'Mechanical springs and RLC circuits obey m*x\'\' + c*x\' + k*x = F(t). The sign of c^2 - 4*m*k distinguishes overdamped, critically damped, and underdamped oscillations.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Solve y\'\' - 5y\' + 6y = 0.',
        steps: [
          'Step 1: Write the auxiliary equation: m^2 - 5m + 6 = 0.',
          'Step 2: Factor as (m - 2)(m - 3) = 0, giving distinct real roots m_1 = 2 and m_2 = 3.',
          'Step 3: Write the general solution: y(x) = C_1*e^(2x) + C_2*e^(3x).'
        ]
      },
      {
        problem: 'Example 2: Solve y\'\' + 4y = 8*e^(2x).',
        steps: [
          'Step 1: Solve homogeneous part m^2 + 4 = 0 -> m = +/- 2i, so y_c = C_1*cos(2x) + C_2*sin(2x).',
          'Step 2: Try particular integral y_p = A*e^(2x) (does not overlap with y_c).',
          'Step 3: Differentiate twice: y_p\'\' = 4A*e^(2x). Substitute into ODE: 4A*e^(2x) + 4A*e^(2x) = 8*e^(2x).',
          'Step 4: Solve 8A = 8 -> A = 1. General solution: y(x) = C_1*cos(2x) + C_2*sin(2x) + e^(2x).'
        ]
      }
    ],
    summary: [
      'A second-order ODE always has two arbitrary constants C_1 and C_2 in its general solution.',
      'Check the discriminant b^2 - 4ac to classify characteristic roots as real distinct, repeated, or complex.',
      'Complex roots alpha +/- i*beta yield damped or pure sinusoidal oscillations.',
      'For non-homogeneous equations, compute y_c first so you can detect overlap before choosing y_p.',
      'Multiply your trial y_p by x if any term already appears in y_c.',
      'Apply initial values y(0) and y\'(0) only to the full y = y_c + y_p, never to y_c alone.'
    ],
    questions: [
      '1. Find the general solution of y\'\' + 6y\' + 9y = 0.',
      '2. Solve the IVP y\'\' + y = 0 with y(0) = 2 and y\'(0) = -3.',
      '3. Find a particular integral y_p for y\'\' - y\' - 2y = 6*x + 1.',
      '4. Solve y\'\' - 4y\' + 4y = e^(2x) carefully handling root multiplicity.',
      '5. Classify whether x\'\' + 4x\' + 13x = 0 is underdamped, critically damped, or overdamped.'
    ]
  },
  {
    subjectCode: 'MATH2',
    subjectName: 'Engineering Mathematics II',
    filename: '02-laplace-transforms-and-inverses.pdf',
    unit: 'Unit 2: Laplace Transforms and Inverse Transforms',
    title: 'Laplace Transforms and Inverse Transforms',
    syllabusNote: 'Covers standard transforms, shifting properties, and solving IVPs. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Definition of the Laplace Transform',
        body: 'For a piecewise-continuous function f(t) defined for t >= 0, its Laplace transform is L{f(t)} = F(s) = integral_0^infinity e^(-s*t) * f(t) dt, converting time-domain differential equations into algebraic equations in the complex frequency variable s.'
      },
      {
        heading: '2. Standard Transform Pairs',
        body: 'Common transforms: L{1} = 1/s (s > 0); L{t^n} = n! / s^(n+1); L{e^(a*t)} = 1 / (s - a); L{sin(w*t)} = w / (s^2 + w^2); L{cos(w*t)} = s / (s^2 + w^2). Linearity holds: L{a*f + b*g} = a*L{f} + b*L{g}.'
      },
      {
        heading: '3. First Shifting Theorem and Derivatives',
        body: 'First Shifting Theorem: if L{f(t)} = F(s), then L{e^(a*t)*f(t)} = F(s - a). Derivative transforms allow solving IVPs automatically: L{y\'(t)} = s*Y(s) - y(0), and L{y\'\'(t)} = s^2*Y(s) - s*y(0) - y\'(0).'
      },
      {
        heading: '4. Inverse Laplace Transform via Partial Fractions',
        body: 'To recover f(t) = L^(-1){F(s)}, factor the denominator of F(s), split F(s) into partial fractions, complete the square if quadratic factors are irreducible, and match each term against standard transform pairs.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Find L{e^(3t) * cos(2t) + 5*t^2}.',
        steps: [
          'Step 1: Apply linearity: L{e^(3t)*cos(2t)} + 5*L{t^2}.',
          'Step 2: Recall L{cos(2t)} = s / (s^2 + 4). By the first shifting theorem (a = 3), replace s with (s - 3): (s - 3) / ((s - 3)^2 + 4).',
          'Step 3: Compute 5*L{t^2} = 5 * (2! / s^3) = 10 / s^3.',
          'Step 4: Combine: F(s) = (s - 3) / ((s - 3)^2 + 4) + 10 / s^3.'
        ]
      },
      {
        problem: 'Example 2: Find L^(-1){ (2s + 5) / (s^2 + 3s + 2) }.',
        steps: [
          'Step 1: Factor denominator: s^2 + 3s + 2 = (s + 1)(s + 2).',
          'Step 2: Decompose into partial fractions: (2s + 5)/((s+1)(s+2)) = A/(s+1) + B/(s+2).',
          'Step 3: Set s = -1: (-2 + 5) = A(1) -> A = 3. Set s = -2: (-4 + 5) = B(-1) -> B = -1.',
          'Step 4: Invert term-by-term: 3*L^(-1){1/(s+1)} - L^(-1){1/(s+2)} = 3*e^(-t) - e^(-2t).'
        ]
      }
    ],
    summary: [
      'Laplace transforms turn calculus (differentiation) into algebra (multiplication by s).',
      'Initial conditions y(0) and y\'(0) are built directly into the transform of derivatives.',
      'Multiplying f(t) by e^(at) shifts s to (s - a) in F(s).',
      'Always factor denominators completely or complete the square before taking L^(-1).',
      'For L^(-1){1/(s^2 + w^2)}, adjust the constant numerator to match w before matching sin(w*t).',
      'Check final IVP answers by verifying t = 0 values.'
    ],
    questions: [
      '1. Compute L{3*sin(4t) - 2*e^(-5t) + 7}.',
      '2. Use the first shifting theorem to find L{t^3 * e^(-2t)}.',
      '3. Find L^(-1){ (s + 3) / (s^2 + 4s + 13) } by completing the square.',
      '4. Solve y\' + 2y = 4*e^(-t) with y(0) = 1 using Laplace transforms.',
      '5. Explain why Laplace transforms are preferred over classical methods for piecewise/step inputs.'
    ]
  },
  {
    subjectCode: 'MATH2',
    subjectName: 'Engineering Mathematics II',
    filename: '03-vector-calculus-and-gradients.pdf',
    unit: 'Unit 3: Vector Calculus, Gradient, Divergence, and Curl',
    title: 'Vector Calculus, Gradient, Divergence, and Curl',
    syllabusNote: 'Covers scalar/vector fields, del operator, divergence, and curl. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Scalar vs Vector Fields and the Del Operator',
        body: 'A scalar field phi(x, y, z) assigns a single number to every point in 3D space (e.g., temperature). A vector field F(x, y, z) = F_1*i + F_2*j + F_3*k assigns a vector (e.g., velocity). The vector differential operator del is nabla = i*(d/dx) + j*(d/dy) + k*(d/dz).'
      },
      {
        heading: '2. Gradient and Directional Derivative',
        body: 'The gradient grad(phi) = nabla(phi) = (dphi/dx)*i + (dphi/dy)*j + (dphi/dz)*k points in the direction of steepest ascent of phi and is normal to level surfaces phi = constant. The directional derivative along unit vector u is D_u(phi) = nabla(phi) . u.'
      },
      {
        heading: '3. Divergence and Solenoidal Fields',
        body: 'Divergence is the dot product div(F) = nabla . F = dF_1/dx + dF_2/dy + dF_3/dz (a scalar). Physically it measures net outward flux per unit volume. A field with nabla . F = 0 everywhere is called solenoidal (incompressible).'
      },
      {
        heading: '4. Curl and Irrotational Fields',
        body: 'Curl is the cross product curl(F) = nabla x F (a vector) measuring local rotation. If nabla x F = 0 everywhere, F is irrotational (conservative) and can be written as F = nabla(phi) for a scalar potential phi.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Find the unit normal vector to the surface x^2 + y^2 + z = 9 at P(1, 2, 4).',
        steps: [
          'Step 1: Define phi(x, y, z) = x^2 + y^2 + z.',
          'Step 2: Compute nabla(phi) = 2x*i + 2y*j + 1*k.',
          'Step 3: Evaluate at (1, 2, 4): nabla(phi) = 2i + 4j + k.',
          'Step 4: Magnitude is sqrt(2^2 + 4^2 + 1^2) = sqrt(21). Unit normal n = (2i + 4j + k) / sqrt(21).'
        ]
      },
      {
        problem: 'Example 2: Find div(F) and curl(F) for F = x^2*y*i + y*z*j + x*z^2*k at (1, 1, 1).',
        steps: [
          'Step 1: div(F) = d(x^2*y)/dx + d(yz)/dy + d(xz^2)/dz = 2xy + z + 2xz. At (1,1,1): 2 + 1 + 2 = 5.',
          'Step 2: curl(F) components: (dF_3/dy - dF_2/dz)*i + (dF_1/dz - dF_3/dx)*j + (dF_2/dx - dF_1/dy)*k.',
          'Step 3: Compute derivatives: (0 - y)*i + (0 - z^2)*j + (0 - x^2)*k = -y*i - z^2*j - x^2*k.',
          'Step 4: At (1, 1, 1): curl(F) = -i - j - k.'
        ]
      }
    ],
    summary: [
      'Gradient acts on a scalar field and returns a vector normal to level surfaces.',
      'Always normalize the direction vector u to length 1 before computing directional derivative nabla(phi) . u.',
      'Divergence acts on a vector field and produces a scalar.',
      'Curl acts on a vector field and produces a vector.',
      'Two fundamental vector identities: curl(grad(phi)) = 0 and div(curl(F)) = 0.',
      'Check if curl(F) = 0 to test whether a force field is conservative.'
    ],
    questions: [
      '1. Find the directional derivative of f(x, y, z) = x*y*z at (1, -1, 2) in the direction of v = 2i - j + 2k.',
      '2. Determine the constant a so that F = (x + 3y)*i + (y - 2z)*j + (x + a*z)*k is solenoidal.',
      '3. Compute curl(F) for F = y*i - x*j + z*k and explain whether F is irrotational.',
      '4. Find a scalar potential phi such that F = (2xy)*i + (x^2 + 3y^2)*j = nabla(phi).',
      '5. Verify div(curl(F)) = 0 for any smooth vector field F = (F_1, F_2, F_3).'
    ]
  },
  {
    subjectCode: 'MATH2',
    subjectName: 'Engineering Mathematics II',
    filename: '04-multiple-integrals-and-applications.pdf',
    unit: 'Unit 4: Double and Triple Integrals',
    title: 'Double and Triple Integrals',
    syllabusNote: 'Covers iterated integration, reversing order of integration, and polar coordinates. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Double Integrals Over Rectangular and General Regions',
        body: 'The double integral double_integral_R f(x, y) dA computes the signed volume beneath z = f(x, y) over region R in the xy-plane. By Fubini\'s theorem, we evaluate it as an iterated integral: outer limits must be constants, while inner limits may depend on the outer variable.'
      },
      {
        heading: '2. Changing the Order of Integration',
        body: 'Some iterated integrals (such as integral_0^1 integral_x^1 e^(y^2) dy dx) have no elementary inner antiderivative. Sketching the region R and rewriting limits as dx dy (horizontal strips instead of vertical strips) often makes evaluation elementary.'
      },
      {
        heading: '3. Polar Coordinates for Circular Regions',
        body: 'When R is a disk, sector, or annulus, substitute x = r*cos(theta), y = r*sin(theta), and x^2 + y^2 = r^2. Do not forget the Jacobian area element dA = r * dr * dtheta (the extra factor r is essential).'
      },
      {
        heading: '4. Triple Integrals and Volume',
        body: 'Setting f(x, y, z) = 1 inside triple_integral_E dV computes the 3D volume of solid E, while integrating density rho(x, y, z) yields total mass.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Evaluate integral_0^2 integral_0^x (x + 2y) dy dx.',
        steps: [
          'Step 1: Integrate inner integral with respect to y (x constant): [x*y + y^2] from y = 0 to y = x.',
          'Step 2: Substitute limits: (x^2 + x^2) - 0 = 2*x^2.',
          'Step 3: Integrate outer integral: integral_0^2 2*x^2 dx = [ (2/3)*x^3 ] from 0 to 2 = 16/3.'
        ]
      },
      {
        problem: 'Example 2: Evaluate double_integral_D (x^2 + y^2) dA over disk x^2 + y^2 <= 4.',
        steps: [
          'Step 1: Convert to polar coordinates: x^2 + y^2 = r^2, dA = r dr dtheta.',
          'Step 2: Region bounds: 0 <= r <= 2 and 0 <= theta <= 2*pi.',
          'Step 3: Set up integral: integral_0^(2*pi) integral_0^2 r^2 * (r dr) dtheta = integral_0^(2*pi) [r^4 / 4]_0^2 dtheta.',
          'Step 4: Evaluate: integral_0^(2*pi) 4 dtheta = 8*pi.'
        ]
      }
    ],
    summary: [
      'Always sketch the 2D region R before swapping integration order or switching to polar coordinates.',
      'Outer integral limits must always be pure constants; inner limits may depend on the outer variable.',
      'In polar coordinates, dA becomes r dr dtheta (never omit the r factor).',
      'Setting the integrand to 1 gives area (2D) or volume (3D).',
      'Use symmetry when an integrand is odd over a symmetric domain to spot zero integrals early.'
    ],
    questions: [
      '1. Evaluate integral_0^1 integral_0^2 (3*x^2*y) dx dy.',
      '2. Change the order of integration and evaluate integral_0^1 integral_y^1 sin(x^2) dx dy (Wait: adjust integrand to x*e^(x^2) or similar if elementary: evaluate integral_0^1 integral_y^1 e^(x^2) dx dy).',
      '3. Use polar coordinates to find the area inside circle r = 2*cos(theta).',
      '4. Compute the volume in the first octant bounded by x + y + z = 3 using a triple integral.',
      '5. Explain why the Jacobian factor r appears when transforming dA = dx dy into polar coordinates.'
    ]
  },

  // ================= PHYS =================
  {
    subjectCode: 'PHYS',
    subjectName: 'Engineering Physics',
    filename: '01-quantum-mechanics-and-matter-waves.pdf',
    unit: 'Unit 1: Quantum Mechanics and Matter Waves',
    title: 'Quantum Mechanics and Matter Waves',
    syllabusNote: 'Covers de Broglie hypothesis, uncertainty principle, and 1D particle in a box. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Wave-Particle Duality and de Broglie Wavelength',
        body: 'In 1924, Louis de Broglie proposed that moving particles possess wave-like properties with wavelength lambda = h / p = h / (m*v), where h = 6.626 x 10^(-34) J*s is Planck\'s constant. For an electron accelerated through potential V volts, kinetic energy is e*V, giving lambda = h / sqrt(2*m*e*V).'
      },
      {
        heading: '2. Heisenberg\'s Uncertainty Principle',
        body: 'It is fundamentally impossible to measure both position and momentum of a particle simultaneously with arbitrary accuracy: delta_x * delta_p >= h / (4*pi) = h_bar / 2. Tighter spatial confinement increases momentum spread, explaining why electrons cannot remain inside an atomic nucleus.'
      },
      {
        heading: '3. Wavefunction and Born Probability Interpretation',
        body: 'The state of a quantum particle is described by wavefunction psi(x, t). While psi itself can be complex, |psi(x, t)|^2 gives the probability density of finding the particle near x. Total probability across all space must normalize to 1.'
      },
      {
        heading: '4. Particle in a 1D Infinite Potential Well',
        body: 'Confining a mass m inside 0 < x < L with infinite walls forces psi(0) = psi(L) = 0. Solving the time-independent Schrodinger equation yields quantized energy levels E_n = (n^2 * h^2) / (8 * m * L^2) for n = 1, 2, 3, ..., and eigenfunctions psi_n(x) = sqrt(2/L) * sin(n*pi*x / L).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Calculate the de Broglie wavelength of an electron accelerated across V = 100 V.',
        steps: [
          'Step 1: Use lambda = h / sqrt(2*m*e*V), or the standard shortcut lambda approx 1.227 / sqrt(V) nm.',
          'Step 2: Substitute V = 100: sqrt(100) = 10.',
          'Step 3: Compute lambda = 1.227 / 10 = 0.1227 nm (1.227 Angstrom), comparable to atomic crystal spacing.'
        ]
      },
      {
        problem: 'Example 2: Find the ground-state energy E_1 of an electron in a 1D box of width L = 0.2 nm.',
        steps: [
          'Step 1: E_1 = h^2 / (8 * m * L^2) with h = 6.626e-34 J*s, m = 9.11e-31 kg, L = 2e-10 m.',
          'Step 2: Numerator h^2 approx 4.39e-67 J^2*s^2; denominator 8 * 9.11e-31 * 4e-20 = 2.915e-49.',
          'Step 3: E_1 approx 1.506e-18 J. Divide by 1.602e-19 J/eV -> E_1 approx 9.40 eV.'
        ]
      }
    ],
    summary: [
      'Macroscopic objects have negligibly tiny de Broglie wavelengths because m is huge compared to h.',
      'Accelerating voltage V shrinks electron wavelength as 1 / sqrt(V).',
      'Heisenberg\'s uncertainty principle is an intrinsic property of wave packets, not an instrument flaw.',
      '|psi|^2 must be integrable, single-valued, and continuous everywhere.',
      'Quantum confinement discretizes energy levels proportionally to n^2 / L^2.',
      'Even at n = 1, a trapped quantum particle has nonzero zero-point energy E_1 > 0.'
    ],
    questions: [
      '1. Why are wave effects noticeable for electrons in crystals but unobservable for a thrown cricket ball?',
      '2. Estimate the minimum uncertainty in velocity of an electron confined within an atom of size 10^(-10) m.',
      '3. Write the normalized wavefunctions for n = 1 and n = 2 of a particle in a 1D box of length L.',
      '4. How does E_2 compare to E_1 for a particle in an infinite potential well?',
      '5. Compute the de Broglie wavelength of a proton moving at 1.0 x 10^6 m/s.'
    ]
  },
  {
    subjectCode: 'PHYS',
    subjectName: 'Engineering Physics',
    filename: '02-band-theory-and-semiconductors.pdf',
    unit: 'Unit 2: Band Theory and Semiconductor Physics',
    title: 'Band Theory and Semiconductor Physics',
    syllabusNote: 'Covers energy bands, Fermi level, intrinsic/extrinsic semiconductors, and Hall effect. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Energy Bands in Solids',
        body: 'In isolated atoms, electrons occupy discrete sharp levels. When billions of atoms pack into a crystal lattice, overlapping outer orbitals split into continuous allowed Energy Bands (Valence Band and Conduction Band) separated by a forbidden Energy Gap E_g. Conductors have overlapping bands; insulators have wide E_g (> 4 eV); semiconductors have moderate E_g (~0.7 to 1.5 eV, e.g., Si = 1.12 eV).'
      },
      {
        heading: '2. Fermi-Dirac Distribution and Fermi Energy',
        body: 'The probability that an energy state E is occupied at temperature T is f(E) = 1 / (1 + exp((E - E_F) / (k_B * T))). At T = 0 K, all states below the Fermi energy E_F are filled and all states above E_F are empty.'
      },
      {
        heading: '3. Intrinsic vs Extrinsic Semiconductors',
        body: 'Pure (intrinsic) silicon has equal electron and hole concentrations (n = p = n_i) and E_F lies near mid-gap. Adding pentavalent donors (P, As) creates n-type material with electrons as majority carriers and shifts E_F upward toward the conduction band. Adding trivalent acceptors (B, Ga) creates p-type material with holes as majority carriers and shifts E_F downward.'
      },
      {
        heading: '4. Mass Action Law and Hall Effect',
        body: 'In thermal equilibrium, n * p = n_i^2 regardless of doping. Applying a transverse magnetic field B_z to a current-carrying semiconductor produces a transverse Hall voltage V_H, whose sign identifies whether majority carriers are electrons or holes.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Pure silicon at 300 K has n_i = 1.5 x 10^16 m^-3. If doped with 10^22 m^-3 phosphorus atoms, find electron and hole densities.',
        steps: [
          'Step 1: Phosphorus is pentavalent (donor), so N_d = 10^22 m^-3 >> n_i.',
          'Step 2: Majority electron density n approx N_d = 10^22 m^-3.',
          'Step 3: Use mass action law n*p = n_i^2 -> p = (1.5e16)^2 / 10^22 = 2.25e32 / 1e22 = 2.25 x 10^10 m^-3.'
        ]
      },
      {
        problem: 'Example 2: Evaluate Fermi occupancy f(E) when E = E_F at any T > 0 K.',
        steps: [
          'Step 1: Substitute E = E_F into f(E) = 1 / (1 + exp((E - E_F)/(k_B*T))).',
          'Step 2: Exponent becomes 0, and exp(0) = 1.',
          'Step 3: f(E_F) = 1 / (1 + 1) = 0.5 (50% probability).'
        ]
      }
    ],
    summary: [
      'Band gap E_g distinguishes metals (0), semiconductors (~1 eV), and insulators (>4 eV).',
      'Semiconductor conductivity increases with temperature because more carriers cross E_g.',
      'At T > 0 K, the Fermi level E_F is the energy with 50% occupation probability.',
      'Doping even 1 atom per million dramatically raises conductivity and sets n*p = n_i^2.',
      'Hall voltage polarity directly reveals n-type vs p-type carrier sign and concentration.'
    ],
    questions: [
      '1. Why does the electrical conductivity of copper decrease with temperature while silicon conductivity increases?',
      '2. Sketch the position of the Fermi level E_F in intrinsic, n-type, and p-type semiconductors.',
      '3. A silicon sample is doped with 5 x 10^21 boron atoms per m^3. Is it n-type or p-type? Find the minority carrier density if n_i = 1.5 x 10^16 m^-3.',
      '4. State the Hall effect and write the formula for Hall coefficient R_H.',
      '5. What happens to n-type silicon when temperature becomes extremely high?'
    ]
  },
  {
    subjectCode: 'PHYS',
    subjectName: 'Engineering Physics',
    filename: '03-lasers-and-optical-fibers.pdf',
    unit: 'Unit 3: Lasers and Optical Fiber Principles',
    title: 'Lasers and Optical Fiber Principles',
    syllabusNote: 'Covers stimulated emission, population inversion, and total internal reflection in fibers. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Absorption, Spontaneous Emission, and Stimulated Emission',
        body: 'In thermal equilibrium, atoms sit mostly in lower energy state E_1. Absorbing a photon of energy h*nu = E_2 - E_1 excites an atom to E_2. Returning randomly emits an incoherent photon (spontaneous emission). In stimulated emission, an incoming photon triggers an excited atom to emit a second identical photon with matching phase, frequency, and direction (coherent amplification).'
      },
      {
        heading: '2. Requirements for Laser Action',
        body: 'LASER stands for Light Amplification by Stimulated Emission of Radiation. Three essentials are: (1) an active medium with metastable states, (2) pumping to achieve Population Inversion (more atoms in E_2 than E_1, N_2 > N_1), and (3) an optical resonator (one fully reflective mirror, one partially transmissive mirror).'
      },
      {
        heading: '3. Optical Fiber Structure and Total Internal Reflection',
        body: 'An optical fiber guides light inside a high-index glass/plastic Core (n_1) surrounded by a lower-index Cladding (n_2 < n_1). Rays striking the core-cladding boundary at angles exceeding the critical angle theta_c = arcsin(n_2 / n_1) undergo lossless Total Internal Reflection (TIR).'
      },
      {
        heading: '4. Numerical Aperture (NA) and Acceptance Angle',
        body: 'The acceptance angle theta_a is the maximum angle in air at which light enters the fiber core and still undergoes TIR. Numerical Aperture measures light-gathering capability: NA = sin(theta_a) = sqrt(n_1^2 - n_2^2).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: An optical fiber has core index n_1 = 1.48 and cladding index n_2 = 1.45. Find NA and acceptance angle in air.',
        steps: [
          'Step 1: Compute NA = sqrt(n_1^2 - n_2^2) = sqrt(1.48^2 - 1.45^2).',
          'Step 2: 1.48^2 = 2.1904; 1.45^2 = 2.1025; difference = 0.0879.',
          'Step 3: NA = sqrt(0.0879) approx 0.296.',
          'Step 4: Acceptance angle theta_a = arcsin(0.296) approx 17.2 degrees.'
        ]
      },
      {
        problem: 'Example 2: Calculate the energy of a photon emitted by a 632.8 nm He-Ne laser in eV.',
        steps: [
          'Step 1: E = (h * c) / lambda = (6.626e-34 * 3e8) / (632.8e-9) approx 3.141e-19 J.',
          'Step 2: Convert Joules to eV: 3.141e-19 / 1.602e-19 approx 1.96 eV.'
        ]
      }
    ],
    summary: [
      'Laser light is monochromatic, directional, high-intensity, and coherent due to stimulated emission.',
      'Population inversion (N_2 > N_1) cannot occur in a simple 2-level system; at least 3 or 4 levels are required.',
      'Metastable states have relatively long lifetimes (~10^-3 s), allowing atoms to accumulate before stimulated emission.',
      'Optical fibers always require n_core > n_cladding so TIR can occur.',
      'Numerical Aperture NA = sqrt(n_1^2 - n_2^2) determines the fiber\'s cone of light acceptance.',
      'Signal attenuation in fibers is commonly expressed in dB/km.'
    ],
    questions: [
      '1. Distinguish between spontaneous emission and stimulated emission.',
      '2. Explain why a two-level laser cannot achieve continuous population inversion.',
      '3. A step-index fiber has n_1 = 1.50 and n_2 = 1.46. Calculate its critical angle at the core-cladding interface and its Numerical Aperture.',
      '4. List three advantages of optical fiber communication over copper twisted-pair cabling.',
      '5. What role does the optical resonator cavity play in a laser?'
    ]
  },
  {
    subjectCode: 'PHYS',
    subjectName: 'Engineering Physics',
    filename: '04-electromagnetic-waves-and-maxwell.pdf',
    unit: 'Unit 4: Electromagnetic Waves and Maxwell Equations',
    title: 'Electromagnetic Waves and Maxwell Equations',
    syllabusNote: 'Covers displacement current, Maxwell\'s four equations, and EM wave speed. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Displacement Current',
        body: 'Ampere\'s law initially stated nabla x B = mu_0 * J, which failed across a charging capacitor where conduction current J stops in the gap while a time-varying electric field E builds up. James Clerk Maxwell added displacement current density J_d = epsilon_0 * (dE/dt), restoring continuity.'
      },
      {
        heading: '2. Maxwell\'s Four Equations in Free Space',
        body: '(1) Gauss Law for Electricity: nabla . E = rho / epsilon_0. (2) Gauss Law for Magnetism: nabla . B = 0 (no magnetic monopoles). (3) Faraday\'s Law: nabla x E = -dB/dt. (4) Ampere-Maxwell Law: nabla x B = mu_0*J + mu_0*epsilon_0*(dE/dt).'
      },
      {
        heading: '3. Electromagnetic Wave Propagation',
        body: 'In charge-free vacuum (rho = 0, J = 0), combining Faraday\'s and Ampere-Maxwell\'s equations yields the wave equation with propagation speed c = 1 / sqrt(mu_0 * epsilon_0) approx 3.0 x 10^8 m/s, proving that light is an electromagnetic wave.'
      },
      {
        heading: '4. Transverse Nature and Poynting Vector',
        body: 'In a plane EM wave, E, B, and the direction of propagation are mutually perpendicular, with E / B = c. Energy flux per unit area is given by the Poynting vector S = (1 / mu_0) * (E x B).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Verify the speed of light from mu_0 = 4*pi x 10^-7 H/m and epsilon_0 = 8.854 x 10^-12 F/m.',
        steps: [
          'Step 1: Compute mu_0 * epsilon_0 = (1.2566e-6) * (8.854e-12) approx 1.1126e-17 s^2/m^2.',
          'Step 2: Take square root: sqrt(1.1126e-17) approx 3.3356e-9 s/m.',
          'Step 3: Reciprocal c = 1 / 3.3356e-9 approx 2.998 x 10^8 m/s.'
        ]
      },
      {
        problem: 'Example 2: If an EM wave in vacuum has electric field amplitude E_0 = 60 V/m, find magnetic field amplitude B_0.',
        steps: [
          'Step 1: Use E_0 / B_0 = c -> B_0 = E_0 / c.',
          'Step 2: B_0 = 60 / (3.0 x 10^8) = 2.0 x 10^-7 Tesla (0.2 microtesla).'
        ]
      }
    ],
    summary: [
      'Displacement current epsilon_0*(dE/dt) allows time-varying electric fields to generate magnetic fields.',
      'nabla . B = 0 reflects that magnetic field lines always form closed loops with no isolated poles.',
      'A changing B creates E (Faraday), and a changing E creates B (Maxwell), sustaining self-propagating waves.',
      'EM waves are transverse: E is perpendicular to B and both are perpendicular to propagation.',
      'In a medium of permittivity epsilon and permeability mu, wave speed drops to v = 1 / sqrt(mu * epsilon).'
    ],
    questions: [
      '1. Why did Maxwell introduce displacement current into Ampere\'s circuital law?',
      '2. State Maxwell\'s four equations in differential form for free space.',
      '3. Find the electric field amplitude corresponding to B_0 = 5 x 10^-8 T for a plane EM wave in vacuum.',
      '4. What physical law does the Poynting vector S = (1/mu_0)(E x B) represent?',
      '5. How does the speed of an EM wave change when entering glass of refractive index n = 1.5?'
    ]
  },

  // ================= DSA =================
  {
    subjectCode: 'DSA',
    subjectName: 'Data Structures and Algorithms',
    filename: '01-asymptotic-analysis-and-arrays.pdf',
    unit: 'Unit 1: Asymptotic Analysis and Array Operations',
    title: 'Asymptotic Analysis and Array Operations',
    syllabusNote: 'Covers Big-O notation, time/space complexity, and array searching/sorting basics. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Why Asymptotic Complexity Matters',
        body: 'Algorithm performance is measured independently of CPU speed by counting basic operations as input size n grows. Big-O (O(g(n))) gives an asymptotic upper bound (worst-case growth), Omega gives a lower bound, and Theta gives a tight bound. Drop constant factors and lower-order terms: 3n^2 + 5n + 10 is O(n^2).'
      },
      {
        heading: '2. Common Growth Orders',
        body: 'From fastest to slowest as n grows: O(1) constant < O(log n) logarithmic < O(n) linear < O(n log n) linearithmic < O(n^2) quadratic < O(2^n) exponential.'
      },
      {
        heading: '3. Arrays and Memory Layout',
        body: 'An array stores elements of uniform size in contiguous memory, enabling O(1) random access via base_address + i * element_size. Inserting or deleting at index 0 or the middle requires shifting elements, taking O(n) time.'
      },
      {
        heading: '4. Linear Search vs Binary Search',
        body: 'Linear search inspects elements sequentially in O(n) time on any array. Binary search requires a sorted array and halves the search interval each step, running in O(log n) time and O(1) iterative space.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace binary search for target 23 in sorted array [4, 9, 15, 23, 31, 42, 55].',
        steps: [
          'Step 1: low = 0, high = 6 -> mid = floor((0 + 6)/2) = 3. arr[3] = 23.',
          'Step 2: arr[3] equals target 23, so return index 3 in 1 comparison.',
          'Step 3: If searching for 42: mid=3 (23 < 42) sets low=4; next mid=floor((4+6)/2)=5 -> arr[5]=42.'
        ]
      },
      {
        problem: 'Example 2: Determine Big-O time of nested loops: for i=0..n-1 { for j=i..n-1 { sum++; } }.',
        steps: [
          'Step 1: Inner loop runs n times when i=0, n-1 when i=1, ..., 1 when i=n-1.',
          'Step 2: Total executions = n + (n-1) + ... + 1 = n*(n + 1) / 2 = (1/2)n^2 + (1/2)n.',
          'Step 3: Drop constants and lower-order terms -> O(n^2).'
        ]
      }
    ],
    summary: [
      'Big-O describes growth rate as n approaches infinity, ignoring hardware constants.',
      'Arrays give O(1) lookup by index, but O(n) insertion/deletion in the middle.',
      'Binary search achieves O(log n) only when the input array is already sorted.',
      'Compute mid as low + Math.floor((high - low) / 2) to prevent integer overflow.',
      'Space complexity measures extra auxiliary memory allocated beyond the input.'
    ],
    questions: [
      '1. Rank these complexities from fastest to slowest: O(n^2), O(log n), O(n log n), O(1), O(2^n), O(n).',
      '2. Explain why inserting at the end of a dynamic array is amortized O(1) even though resizing takes O(n).',
      '3. Trace binary search for target 19 in [2, 5, 8, 12, 16, 23, 38], listing low, high, and mid at every step.',
      '4. Write an algorithm to reverse an array in-place using O(1) extra space.',
      '5. What is the worst-case time complexity of Bubble Sort and Insertion Sort?'
    ]
  },
  {
    subjectCode: 'DSA',
    subjectName: 'Data Structures and Algorithms',
    filename: '02-stacks-queues-and-applications.pdf',
    unit: 'Unit 2: Stacks, Queues, and Expression Evaluation',
    title: 'Stacks, Queues, and Expression Evaluation',
    syllabusNote: 'Covers LIFO stacks, FIFO queues, circular queues, and postfix evaluation. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Stack (LIFO - Last-In, First-Out)',
        body: 'A stack restricts insertions and deletions to one end called TOP. Core operations are push(x), pop(), and peek(), all running in O(1) time. Attempting to push onto a full fixed array causes Stack Overflow; popping an empty stack causes Underflow. Stacks power function call frames, undo history, and balanced parenthesis checking.'
      },
      {
        heading: '2. Infix, Prefix, and Postfix Expressions',
        body: 'Infix (A + B) requires operator precedence and parentheses. Postfix / Reverse Polish Notation (A B +) places operators after operands and removes ambiguity without needing parentheses. Computers evaluate postfix in a single left-to-right pass using an operand stack.'
      },
      {
        heading: '3. Queue (FIFO - First-In, First-Out)',
        body: 'A queue inserts at REAR (enqueue) and removes from FRONT (dequeue) in O(1) time, modeling print spoolers and OS ready queues.'
      },
      {
        heading: '4. Circular Queue',
        body: 'In a linear array queue, repeated dequeues leave wasted empty slots at the front even when rear hits capacity-1. A Circular Queue wraps indices modulo array size: next = (index + 1) % capacity, reclaiming freed slots cleanly.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Evaluate the postfix expression: 5 3 2 * + 4 -.',
        steps: [
          'Step 1: Push 5, then 3, then 2 onto stack -> [5, 3, 2].',
          'Step 2: Read "*": pop 2 (right) and 3 (left), compute 3 * 2 = 6, push 6 -> [5, 6].',
          'Step 3: Read "+": pop 6 and 5, compute 5 + 6 = 11, push 11 -> [11].',
          'Step 4: Push 4 -> [11, 4]. Read "-": pop 4 and 11, compute 11 - 4 = 7. Final answer: 7.'
        ]
      },
      {
        problem: 'Example 2: Convert infix A + B * C - D to postfix.',
        steps: [
          'Step 1: Multiplication "*" has higher precedence than "+" and "-", so B * C groups first: B C *.',
          'Step 2: Addition and subtraction associate left-to-right: (A + (B C *)) - D.',
          'Step 3: Postfix output: A B C * + D -.'
        ]
      }
    ],
    summary: [
      'Stack = LIFO (push/pop at TOP); Queue = FIFO (enqueue at REAR, dequeue at FRONT).',
      'Always check isEmpty() before popping/dequeuing and isFull() before pushing/enqueuing in array implementations.',
      'Postfix evaluation pops right operand first, then left operand (vital for "-" and "/").',
      'Circular queues eliminate false overflow using modulo wrap-around (rear + 1) % size.',
      'Priority queues dequeue the highest-priority item rather than strict arrival order.'
    ],
    questions: [
      '1. Evaluate the postfix expression: 8 2 / 3 + 4 1 - *.',
      '2. Convert the infix expression (A + B) * (C - D / E) to postfix using an operator stack.',
      '3. Show how a single stack checks whether "{ [ ( ) ] }" has balanced brackets.',
      '4. In a circular queue of capacity 5 with front = 3 and rear = 1, how many elements are currently stored?',
      '5. How can you implement a FIFO queue using two LIFO stacks?'
    ]
  },
  {
    subjectCode: 'DSA',
    subjectName: 'Data Structures and Algorithms',
    filename: '03-singly-and-doubly-linked-lists.pdf',
    unit: 'Unit 3: Singly and Doubly Linked Lists',
    title: 'Singly and Doubly Linked Lists',
    syllabusNote: 'Covers node pointers, insertion/deletion, and array vs linked-list tradeoffs. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Dynamic Nodes vs Contiguous Arrays',
        body: 'A linked list stores elements in non-contiguous heap nodes connected via pointers. Each Singly Linked List node holds data and a next pointer; the last node\'s next is NULL. Linked lists grow dynamically without reallocating arrays, though accessing index k takes O(n) traversal instead of O(1).'
      },
      {
        heading: '2. Singly Linked List Operations',
        body: 'Inserting or deleting at the HEAD takes O(1) time by updating head pointer. Inserting after a known node reference is O(1). Deleting a node without a preceding pointer requires traversing from head in O(n) to find its predecessor.'
      },
      {
        heading: '3. Doubly Linked Lists (DLL)',
        body: 'Each DLL node stores prev, data, and next pointers. Having prev allows backward traversal and O(1) deletion of any given node reference without needing to search from head, at the cost of one extra pointer per node.'
      },
      {
        heading: '4. Circular Linked Lists',
        body: 'In a circular linked list, the tail node\'s next pointer points back to head (avoiding NULL), useful for round-robin CPU scheduling.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace inserting value 25 at the head of list [10 -> 20 -> 30 -> NULL].',
        steps: [
          'Step 1: Allocate newNode with data = 25.',
          'Step 2: Set newNode.next = head (now points to node 10).',
          'Step 3: Update head = newNode.',
          'Step 4: Resulting list: [25 -> 10 -> 20 -> 30 -> NULL] in O(1) time.'
        ]
      },
      {
        problem: 'Example 2: Reverse a singly linked list iteratively in O(n) time and O(1) space.',
        steps: [
          'Step 1: Initialize prev = NULL, curr = head.',
          'Step 2: While curr != NULL: save nextTemp = curr.next, flip curr.next = prev.',
          'Step 3: Advance pointers: prev = curr, curr = nextTemp.',
          'Step 4: When curr reaches NULL, set head = prev.'
        ]
      }
    ],
    summary: [
      'Always save curr.next before overwriting links so the rest of the list is not lost.',
      'Arrays beat linked lists in random indexing (O(1)) and CPU cache locality.',
      'Linked lists beat arrays for O(1) insertion/deletion at the front or at a known iterator position.',
      'Doubly linked lists use extra memory for prev pointers but support bidirectional traversal and O(1) node removal.',
      'Guard edge cases carefully: empty list (head == NULL), single-node list, and tail deletion.'
    ],
    questions: [
      '1. Write pseudocode to insert a node at a given position k in a singly linked list.',
      '2. Why is deleting the last node O(n) in a singly linked list with only a head pointer, but O(1) in a doubly linked list with a tail pointer?',
      '3. Describe Floyd\'s slow-and-fast pointer algorithm to detect a cycle in a linked list.',
      '4. Compare array vs singly linked list across memory overhead, lookup time, and front insertion.',
      '5. Write the steps to remove node P from the middle of a doubly linked list.'
    ]
  },
  {
    subjectCode: 'DSA',
    subjectName: 'Data Structures and Algorithms',
    filename: '04-trees-binary-search-trees-and-heaps.pdf',
    unit: 'Unit 4: Binary Trees, BSTs, and Priority Heaps',
    title: 'Binary Trees, BSTs, and Priority Heaps',
    syllabusNote: 'Covers tree traversals, BST search/insert, and min/max heaps. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Binary Tree Terminology and Traversals',
        body: 'A binary tree is a hierarchical structure where each node has at most two children (left and right). Three depth-first traversals visit nodes recursively: Preorder (Root-Left-Right), Inorder (Left-Root-Right), and Postorder (Left-Right-Root). Level-order traversal uses a FIFO queue (Breadth-First).'
      },
      {
        heading: '2. Binary Search Tree (BST)',
        body: 'A BST maintains the ordering invariant at every node: all keys in the left subtree are strictly smaller than the node\'s key, and all keys in the right subtree are larger. Inorder traversal of a BST always outputs keys in sorted ascending order. Balanced BSTs achieve O(log n) search/insert, while skewed trees degrade to O(n).'
      },
      {
        heading: '3. Deleting from a BST',
        body: 'Three cases: (1) Leaf node: remove directly; (2) One child: bypass node to its child; (3) Two children: replace node\'s key with its inorder successor (smallest key in right subtree) and recursively delete that successor.'
      },
      {
        heading: '4. Binary Heaps',
        body: 'A Binary Heap is a complete binary tree stored compactly in an array (children of index i sit at 2i+1 and 2i+2). In a Max-Heap, every parent >= its children; inserting and extracting max both take O(log n) via heapify.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Insert 50, 30, 70, 20, 40 into an empty BST and list its Inorder and Preorder traversals.',
        steps: [
          'Step 1: Root = 50. 30 < 50 goes left; 70 > 50 goes right.',
          'Step 2: 20 < 50 and < 30 -> left child of 30. 40 < 50 and > 30 -> right child of 30.',
          'Step 3: Inorder (Left-Root-Right): 20, 30, 40, 50, 70 (sorted!).',
          'Step 4: Preorder (Root-Left-Right): 50, 30, 20, 40, 70.'
        ]
      },
      {
        problem: 'Example 2: In a 0-indexed array representation of a heap, find parent and children of index i = 3.',
        steps: [
          'Step 1: Left child index = 2*3 + 1 = 7.',
          'Step 2: Right child index = 2*3 + 2 = 8.',
          'Step 3: Parent index = floor((3 - 1) / 2) = 1.'
        ]
      }
    ],
    summary: [
      'Inorder traversal of any valid BST visits keys in non-decreasing sorted order.',
      'Preorder helps serialize/copy tree structure; Postorder is ideal for deleting nodes bottom-up.',
      'BST search degrades to O(n) if sorted input creates a skewed chain; self-balancing trees prevent this.',
      'A binary heap guarantees O(1) peek at min/max and O(log n) insert and extract.',
      'Because a heap is a complete binary tree, it needs no node pointers when stored in an array.'
    ],
    questions: [
      '1. Construct a BST by inserting keys [45, 25, 65, 15, 35, 55, 75] in order, and write its Postorder traversal.',
      '2. Explain the three cases when deleting a node from a Binary Search Tree.',
      '3. Why is the maximum height of a binary tree with n nodes n - 1, while the minimum height is floor(log2(n))?',
      '4. Insert 18 into the max-heap array [20, 15, 10, 8, 12] and show the resulting array after sift-up.',
      '5. Differentiate between a Binary Search Tree and a Max-Heap.'
    ]
  },

  // ================= BEE =================
  {
    subjectCode: 'BEE',
    subjectName: 'Basic Electrical Engineering',
    filename: '01-dc-circuits-ohms-and-kirchhoff-laws.pdf',
    unit: 'Unit 1: DC Circuits, Ohm Law, and Kirchhoff Laws',
    title: 'DC Circuits, Ohm Law, and Kirchhoff Laws',
    syllabusNote: 'Covers Ohm law, series/parallel resistors, KCL, and KVL. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Voltage, Current, Power, and Ohm\'s Law',
        body: 'Electric current I (Amperes) is the rate of charge flow dQ/dt. Voltage V (Volts) is energy per unit charge driving current between two points. Ohm\'s Law states that for metallic conductors at constant temperature, V = I * R, where R is resistance in Ohms. Instantaneous power absorbed is P = V * I = I^2 * R = V^2 / R (Watts).'
      },
      {
        heading: '2. Series and Parallel Resistor Combinations',
        body: 'Resistors in series carry identical current and add directly: R_eq = R_1 + R_2 + ... + R_n (Voltage Divider rule: V_k = V * R_k / R_eq). Resistors in parallel share identical voltage and add via reciprocals: 1 / R_eq = 1/R_1 + 1/R_2 + ... + 1/R_n.'
      },
      {
        heading: '3. Kirchhoff\'s Current Law (KCL)',
        body: 'Based on conservation of charge, KCL states that the algebraic sum of currents entering any circuit node equals zero (sum I_in = sum I_out).'
      },
      {
        heading: '4. Kirchhoff\'s Voltage Law (KVL)',
        body: 'Based on conservation of energy, KVL states that the algebraic sum of all potential rises and drops around any closed loop equals zero.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Find equivalent resistance and total current when a 12 V battery drives 4 Ohm and 6 Ohm resistors in parallel.',
        steps: [
          'Step 1: Compute R_eq = (R_1 * R_2) / (R_1 + R_2) = (4 * 6) / (4 + 6) = 24 / 10 = 2.4 Ohm.',
          'Step 2: Apply Ohm\'s law: I_total = V / R_eq = 12 / 2.4 = 5 A.',
          'Step 3: Check branch currents via KCL: I_4 = 12/4 = 3 A, I_6 = 12/6 = 2 A; 3 + 2 = 5 A.'
        ]
      },
      {
        problem: 'Example 2: A 24 V source feeds 3 Ohm and 9 Ohm resistors in series. Find voltage across the 9 Ohm resistor.',
        steps: [
          'Step 1: Total series resistance R_eq = 3 + 9 = 12 Ohm.',
          'Step 2: Apply voltage divider: V_9 = 24 * (9 / 12) = 18 V.'
        ]
      }
    ],
    summary: [
      'Ohm\'s law V = I*R applies only to linear, temperature-constant resistive elements.',
      'Series elements share the same current; parallel elements share the same voltage.',
      'KCL enforces charge conservation at nodes; KVL enforces energy conservation around closed loops.',
      'For two parallel resistors, R_eq is always strictly smaller than the smaller resistor.',
      'Power dissipated in a resistor is always positive: P = I^2 * R.'
    ],
    questions: [
      '1. State KCL and KVL and identify the physical conservation law behind each.',
      '2. Three resistors 10 Ohm, 20 Ohm, and 30 Ohm are connected in parallel across a 60 V DC supply. Find total resistance and supply current.',
      '3. Design a resistive voltage divider from a 10 V supply that produces 4 V across a load resistor.',
      '4. Use KVL to find the current in a single loop with a 15 V source, a 5 V opposing source, and 2 Ohm + 3 Ohm series resistors.',
      '5. How much electrical energy (in kWh) does a 1000 W heater consume in 3 hours?'
    ]
  },
  {
    subjectCode: 'BEE',
    subjectName: 'Basic Electrical Engineering',
    filename: '02-ac-fundamentals-and-phasors.pdf',
    unit: 'Unit 2: Single-Phase AC Circuits and Phasors',
    title: 'Single-Phase AC Circuits and Phasors',
    syllabusNote: 'Covers RMS/average values, reactance, impedance, and power factor. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Sinusoidal Waveforms, Frequency, and RMS Value',
        body: 'Alternating current varies sinusoidally: v(t) = V_m * sin(omega * t), where V_m is peak amplitude, omega = 2*pi*f is angular frequency (rad/s), and period T = 1/f. The Root Mean Square (RMS) value delivers the same average heating power as an equivalent DC level: V_rms = V_m / sqrt(2) approx 0.707 * V_m.'
      },
      {
        heading: '2. Resistance, Inductive Reactance, and Capacitive Reactance',
        body: 'In a pure resistor, voltage and current are in phase. In a pure inductor L, current lags voltage by 90 degrees and inductive reactance is X_L = omega * L = 2*pi*f*L. In a pure capacitor C, current leads voltage by 90 degrees and capacitive reactance is X_C = 1 / (omega * C).'
      },
      {
        heading: '3. Complex Impedance (Z) in Series RLC Circuits',
        body: 'Phasor analysis combines resistance and reactance into complex impedance Z = R + j*(X_L - X_C), with magnitude |Z| = sqrt(R^2 + (X_L - X_C)^2) and phase angle phi = arctan((X_L - X_C) / R).'
      },
      {
        heading: '4. Real, Reactive, and Apparent Power',
        body: 'Apparent power S = V_rms * I_rms (VA); Active/Real power P = V_rms * I_rms * cos(phi) (Watts); Reactive power Q = V_rms * I_rms * sin(phi) (VAR). Power factor is cos(phi) = P / S.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: A sinusoidal voltage v(t) = 325.27 * sin(314.16 * t) V is measured. Find V_rms and frequency f.',
        steps: [
          'Step 1: Peak voltage V_m = 325.27 V -> V_rms = 325.27 / sqrt(2) approx 230 V.',
          'Step 2: Angular frequency omega = 314.16 rad/s -> f = omega / (2*pi) = 314.16 / 6.2832 = 50 Hz.'
        ]
      },
      {
        problem: 'Example 2: A series RL load has R = 8 Ohm and X_L = 6 Ohm across 100 V RMS. Find current and power factor.',
        steps: [
          'Step 1: Impedance |Z| = sqrt(8^2 + 6^2) = sqrt(64 + 36) = 10 Ohm.',
          'Step 2: Current I_rms = V_rms / |Z| = 100 / 10 = 10 A.',
          'Step 3: Power factor cos(phi) = R / |Z| = 8 / 10 = 0.8 lagging (inductive).'
        ]
      }
    ],
    summary: [
      'Standard household AC ratings (e.g., 230 V) are RMS values, not peak amplitudes.',
      'ELI the ICE man: voltage E leads current I in an inductor (L); current I leads E in a capacitor (C).',
      'Series resonance occurs when X_L = X_C, making impedance purely resistive (|Z| = R) and power factor = 1.',
      'Only resistance R dissipates real average power P; ideal L and C store and return energy each half-cycle.',
      'Low power factor increases line current for the same real power, wasting distribution copper losses.'
    ],
    questions: [
      '1. Define RMS value and derive why V_rms = V_m / sqrt(2) for a pure sine wave.',
      '2. Calculate X_L of a 0.1 H inductor and X_C of a 100 microfarad capacitor at 50 Hz.',
      '3. A series RLC circuit has R = 12 Ohm, X_L = 15 Ohm, X_C = 10 Ohm across 130 V RMS. Find I_rms and real power P.',
      '4. What is the power factor of a purely resistive load vs a purely inductive load?',
      '5. How can utilities improve a lagging inductive power factor at an industrial facility?'
    ]
  },
  {
    subjectCode: 'BEE',
    subjectName: 'Basic Electrical Engineering',
    filename: '03-transformers-working-and-efficiency.pdf',
    unit: 'Unit 3: Single-Phase Transformers and Efficiency',
    title: 'Single-Phase Transformers and Efficiency',
    syllabusNote: 'Covers mutual induction, turns ratio, core/copper losses, and efficiency. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Operating Principle (Mutual Induction)',
        body: 'A transformer is a static electromagnetic device that transfers AC power between two magnetically coupled coils (Primary N_1 turns and Secondary N_2 turns) wound on a laminated silicon-steel core, stepping voltage up or down at constant frequency via Faraday\'s law of mutual induction.'
      },
      {
        heading: '2. EMF Equation and Transformation Ratio',
        body: 'RMS induced EMF follows E = 4.44 * f * N * Phi_m, where Phi_m is peak core flux. In an ideal transformer, V_1 / V_2 = N_1 / N_2 = I_2 / I_1 (input VA equals output VA: V_1*I_1 = V_2*I_2).'
      },
      {
        heading: '3. Transformer Losses',
        body: 'Real transformers have two main loss categories: (1) Core (Iron) Losses P_i (hysteresis + eddy current losses, constant at fixed voltage and frequency; reduced via laminated silicon steel); (2) Copper Losses P_cu = I^2 * R_eq (vary with the square of load current).'
      },
      {
        heading: '4. Efficiency and Maximum Efficiency Condition',
        body: 'Efficiency eta = Output Power / (Output Power + P_i + P_cu). Maximum efficiency occurs at the load fraction where variable copper loss equals constant iron loss (P_cu = P_i).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: An ideal transformer has 1000 primary turns and 200 secondary turns across 240 V AC. Find secondary voltage and primary current when secondary supplies 10 A.',
        steps: [
          'Step 1: V_2 = V_1 * (N_2 / N_1) = 240 * (200 / 1000) = 48 V (step-down).',
          'Step 2: Equate VA: V_1 * I_1 = V_2 * I_2 -> 240 * I_1 = 48 * 10 = 480.',
          'Step 3: I_1 = 480 / 240 = 2 A.'
        ]
      },
      {
        problem: 'Example 2: A 10 kVA transformer has iron loss P_i = 100 W and full-load copper loss P_cu = 150 W. Find efficiency at full load and 0.8 power factor.',
        steps: [
          'Step 1: Output power P_out = 10,000 * 0.8 = 8,000 W.',
          'Step 2: Total losses = 100 + 150 = 250 W.',
          'Step 3: Efficiency eta = 8000 / (8000 + 250) = 8000 / 8250 approx 0.9697 = 96.97%.'
        ]
      }
    ],
    summary: [
      'Transformers only work with changing flux (AC), never steady DC (which can burn out the primary winding).',
      'Laminating the core breaks eddy-current paths and lowers iron loss.',
      'Step-up transformers raise voltage while proportionally reducing current to conserve power.',
      'Iron loss stays constant from no-load to full-load; copper loss scales as (load fraction)^2.',
      'Maximum efficiency occurs when Copper Loss equals Iron Loss.',
      'Transformer ratings are given in kVA rather than kW because losses depend on V and I independently of load power factor.'
    ],
    questions: [
      '1. Explain why a transformer cannot step up or step down steady DC voltage.',
      '2. Why are transformer cores made of thin insulated laminations rather than a solid iron block?',
      '3. A 2200 V / 220 V ideal transformer has 50 secondary turns. How many primary turns does it have?',
      '4. Distinguish between iron loss and copper loss in a transformer.',
      '5. If full-load copper loss is 400 W and iron loss is 100 W, at what fraction of full load does maximum efficiency occur?'
    ]
  },
  {
    subjectCode: 'BEE',
    subjectName: 'Basic Electrical Engineering',
    filename: '04-electrical-safety-and-earthing.pdf',
    unit: 'Unit 4: Domestic Wiring, Protective Devices, and Earthing',
    title: 'Domestic Wiring, Protective Devices, and Earthing',
    syllabusNote: 'Covers fuses, MCBs, RCCBs, and electrical earthing principles. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Live, Neutral, and Earth Conductors',
        body: 'Single-phase domestic mains supply three conductors: Live/Phase (carries alternating potential relative to ground), Neutral (returns load current to the transformer star point near 0 V), and Earth/Ground (safety conductor bonded to metallic appliance chassis).'
      },
      {
        heading: '2. Overcurrent Protection: Fuses and MCBs',
        body: 'Fuses use a thin calibrated wire element that melts when excessive current flows during a short circuit or overload, breaking the circuit permanently until replaced. Miniature Circuit Breakers (MCBs) trip mechanically via thermal (slow overload) and magnetic (instant short-circuit) mechanisms and can be safely reset.'
      },
      {
        heading: '3. Earth Leakage Protection (RCCB / ELCB)',
        body: 'An MCB trips only on large overcurrents (~10-32 A), which will not save a person receiving a 50 mA shock to ground. A Residual Current Circuit Breaker (RCCB) continuously compares Live current and Neutral return current; if they differ by >= 30 mA (indicating leakage to earth), it trips within milliseconds.'
      },
      {
        heading: '4. Necessity of Earthing',
        body: 'Earthing connects non-current-carrying metal enclosures via a low-resistance path directly to the earth electrode. If a loose live wire touches a washing machine chassis, fault current rushes cleanly down the earth wire and trips the breaker immediately instead of electrocuting the user.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Select an MCB rating for a 230 V, 1800 W water heater.',
        steps: [
          'Step 1: Calculate normal operating current: I = P / V = 1800 / 230 approx 7.83 A.',
          'Step 2: Choose the next standard MCB rating slightly above normal current (allowing small margin): 10 A or 16 A MCB.',
          'Step 3: Never install a 32 A MCB on thin 10 A-rated wire, or wires may overheat before tripping.'
        ]
      },
      {
        problem: 'Example 2: Trace how an RCCB detects an insulation fault of 40 mA leaking through a person touching a faulty frame.',
        steps: [
          'Step 1: Live wire carries I_L = 5.00 A into the appliance; 40 mA leaks to ground.',
          'Step 2: Neutral wire returns only I_N = 4.96 A.',
          'Step 3: Current imbalance |I_L - I_N| = 40 mA exceeds the 30 mA RCCB threshold, tripping supply instantly.'
        ]
      }
    ],
    summary: [
      'Switches and fuses/MCBs must always be wired in the Live (phase) conductor, never solely the Neutral.',
      'MCBs protect cables and appliances against overloads and short circuits.',
      'RCCBs protect human life against electric shock by detecting tiny mA earth-leakage imbalances.',
      'Earthing ensures faulty metal frames remain near 0 V and trigger protective trips quickly.',
      'Even 30-50 mA of AC through the human chest can cause lethal ventricular fibrillation.'
    ],
    questions: [
      '1. Why must a single-pole wall switch always break the Live wire rather than the Neutral wire?',
      '2. Compare a rewirable fuse and an MCB across speed, reusability, and accuracy.',
      '3. Explain the working principle of an RCCB (Residual Current Circuit Breaker).',
      '4. How does proper earthing prevent shock when an internal live wire contacts a metal appliance body?',
      '5. Calculate the operating current of a 2.3 kW kettle at 230 V and choose a suitable standard MCB rating.'
    ]
  },

  // ================= COMM =================
  {
    subjectCode: 'COMM',
    subjectName: 'Technical Communication Skills',
    filename: '01-principles-of-technical-writing.pdf',
    unit: 'Unit 1: Principles of Clear Technical Writing',
    title: 'Principles of Clear Technical Writing',
    syllabusNote: 'Covers the 7 Cs of communication, conciseness, and active voice. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Purpose of Technical Communication',
        body: 'Unlike creative prose, technical communication aims to transfer complex engineering facts accurately, unambiguously, and efficiently so readers can act or understand on the first read.'
      },
      {
        heading: '2. The 7 Cs of Effective Technical Writing',
        body: 'Strong engineering writing is Clear (plain structure), Concise (no filler words), Concrete (specific numbers/metrics rather than vague claims), Correct (verified grammar and data), Coherent (logical flow across paragraphs), Complete (answers who, what, why, how), and Courteous (respectful professional tone).'
      },
      {
        heading: '3. Active vs Passive Voice',
        body: 'Active voice names the actor directly ("The parser validates the JSON token"), making responsibility clear and sentences shorter. Passive voice ("The JSON token is validated") is useful in lab methods or when the object matters more than the actor.'
      },
      {
        heading: '4. Editing Out Redundancy',
        body: 'Replace wordy phrases with crisp alternatives: "due to the fact that" -> "because"; "in order to" -> "to"; "at this point in time" -> "now"; "a large number of" -> "many".'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Rewrite a vague, wordy bug note into concrete technical prose: "Due to the fact that the server was kinda slow at this point in time, a large number of requests timed out."',
        steps: [
          'Step 1: Remove filler phrases ("Due to the fact that", "at this point in time", "kinda").',
          'Step 2: Replace vague words ("slow", "a large number of") with measurable facts if known.',
          'Step 3: Revised sentence: "High CPU load increased response latency above 5 seconds, causing 42% of API requests to time out."'
        ]
      },
      {
        problem: 'Example 2: Convert passive sentences to active voice for a software README: "Tests are executed by running npm test."',
        steps: [
          'Step 1: Identify action and reader/actor ("you" / developer).',
          'Step 2: Use imperative active voice: "Run npm test to execute the test suite."'
        ]
      }
    ],
    summary: [
      'Write for your target reader\'s exact knowledge level and goal.',
      'Lead each section or paragraph with its main point (bottom-line up front).',
      'Prefer active voice and concrete metrics over vague adjectives like "fast" or "very good".',
      'Keep sentences focused on one main idea (aim for 15 to 22 words on average).',
      'Use headings, numbered procedures, and bullet lists to make technical specs scannable.'
    ],
    questions: [
      '1. List and briefly define each of the 7 Cs of technical communication.',
      '2. Rewrite concisely: "In the event that the battery power becomes low, an automatic shutdown will be initiated by the system."',
      '3. When is passive voice appropriate in an engineering lab report?',
      '4. Replace "make a decision regarding" and "in close proximity to" with single crisp words.',
      '5. Why do concrete numbers ("reduces memory from 180 MB to 42 MB") outperform vague phrases ("uses much less memory")?'
    ]
  },
  {
    subjectCode: 'COMM',
    subjectName: 'Technical Communication Skills',
    filename: '02-effective-listening-and-presentations.pdf',
    unit: 'Unit 2: Active Listening and Oral Presentations',
    title: 'Active Listening and Oral Presentations',
    syllabusNote: 'Covers active listening barriers, slide design, and presentation delivery. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Hearing vs Active Listening',
        body: 'Hearing is passive sensory perception of sound, whereas active listening requires focused attention, withholding premature judgment, noting key ideas, and verifying understanding through paraphrasing or clarifying questions.'
      },
      {
        heading: '2. Overcoming Listening Barriers',
        body: 'Common barriers include technical distractions, multitasking, interrupting before a teammate finishes, and assuming you already know the answer. Effective engineers summarize requirements back to teammates ("So if I understand right, the timeout should trigger after 3 retries?") to catch mismatches early.'
      },
      {
        heading: '3. Structuring a Technical Presentation',
        body: 'Follow a clean 3-part arc: (1) Opening (hook + problem statement + roadmap in under 60 seconds), (2) Body (3-4 logical points supported by data, architecture diagrams, or live demos), and (3) Closing (key takeaways + clear next action + Q&A).'
      },
      {
        heading: '4. Slide Design Hygiene',
        body: 'Slides are visual anchors, not teleprompters. Keep one main idea per slide, use legible sans-serif fonts (>= 20 pt body), limit bullet text to short phrases, and use clean diagrams rather than dense paragraphs.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Condense a crowded slide paragraph into 3 scannable slide bullets.',
        steps: [
          'Step 1: Original prose: "Our database query was scanning every single row in the users table because there was no index on the email column, which made login take 1.4 seconds, so adding a B-tree index dropped lookup latency down to 3 milliseconds."',
          'Step 2: Extract Problem -> Fix -> Outcome.',
          'Step 3: Bullets: (1) Problem: Full-table scan on users.email (1.4 s login); (2) Fix: Added B-tree index on email; (3) Result: Lookup latency dropped to 3 ms.'
        ]
      },
      {
        problem: 'Example 2: Handle a Q&A question whose exact answer you do not know during a project review.',
        steps: [
          'Step 1: Avoid guessing or inventing metrics.',
          'Step 2: Acknowledge clearly: "I have not benchmarked that configuration yet. Based on our current design, I expect X, and I can test and share the exact measurement after this session."'
        ]
      }
    ],
    summary: [
      'Active listening prevents costly rework in team software projects.',
      'Paraphrase complex instructions back to confirm shared understanding.',
      'Structure talks around Problem, Approach, Evidence, and Conclusion.',
      'Keep slides visual and concise so listeners focus on your spoken explanation.',
      'Practice transitions and timing aloud at least twice before a review.'
    ],
    questions: [
      '1. Differentiate between passive hearing and active listening with a software-team example.',
      '2. Identify three common barriers to effective listening and how to counter each.',
      '3. Why should a presenter never read full sentences directly off slides?',
      '4. Outline a 5-minute project demo structure for a Semester 2 mini-project review.',
      '5. Write a polite, honest response to an evaluator asking a technical question you have not yet tested.'
    ]
  },
  {
    subjectCode: 'COMM',
    subjectName: 'Technical Communication Skills',
    filename: '03-professional-emails-and-reports.pdf',
    unit: 'Unit 3: Structuring Technical Reports and Emails',
    title: 'Structuring Technical Reports and Emails',
    syllabusNote: 'Covers email etiquette, subject lines, and IMRAD/engineering report sections. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Professional Email Structure',
        body: 'An academic or workplace email needs four clear elements: (1) Specific subject line with context (e.g., "CS201 Lab 4 Submission Query - Roll No 45"), (2) Respectful salutation, (3) Purpose stated in the first two sentences followed by concise details, and (4) Clear action/deadline plus professional sign-off.'
      },
      {
        heading: '2. Tone and Email Hygiene',
        body: 'Avoid all-caps, slang, emojis, and vague subjects like "Urgent" or "Help". Proofread recipient lists (To vs CC) and confirm attachments are actually attached before clicking Send.'
      },
      {
        heading: '3. Standard Technical Report Anatomy',
        body: 'Formal engineering reports organize material predictably: Title Page, Abstract/Executive Summary (standalone 150-word overview of goal, method, and key result), Introduction, Methodology/Design, Results & Discussion (tables/graphs interpreted in prose), Conclusion/Recommendations, and References.'
      },
      {
        heading: '4. Executive Summary vs Introduction',
        body: 'An Introduction sets background context and problem motivation without giving away outcomes. An Abstract or Executive Summary summarizes the entire report, including the final findings and numbers.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Improve a vague email: "Subject: Sir lab / hi sir, i was sick yesterday so couldnt come to lab. pls give attendance or tell me when to do it. thx"',
        steps: [
          'Step 1: Write an informative Subject: "Request for Make-up Lab Session - DSA Lab (April 14) - Roll No. 23CS042".',
          'Step 2: Use polite salutation and concise request with dates.',
          'Step 3: Draft: "Dear Prof. Kulkarni, I was unable to attend the DSA Lab on April 14 due to fever (medical note attached). Could I complete the assignment during Friday\'s open lab slot? Thank you, Ananya Rao (Roll No. 23CS042)."'
        ]
      },
      {
        problem: 'Example 2: Decide whether a figure showing algorithm runtime belongs in Methodology or Results.',
        steps: [
          'Step 1: Methodology explains HOW the benchmark was set up (inputs, hardware, trials).',
          'Step 2: The measured runtime chart and comparisons belong in Results, accompanied by prose explaining the observed trend.'
        ]
      }
    ],
    summary: [
      'A specific subject line lets faculty or managers prioritize and search your email instantly.',
      'Put the core question or request in the very first paragraph.',
      'Executive summaries include findings and conclusions; introductions set context and scope.',
      'Always label every table and figure with a caption and reference it in the body text.',
      'Cite every external diagram, dataset, or paper cleanly to uphold academic integrity.'
    ],
    questions: [
      '1. Write a professional email requesting a two-day extension on a project report due to a documented medical emergency.',
      '2. Distinguish between an Abstract/Executive Summary and an Introduction.',
      '3. List the core sections of a formal technical project report in standard order.',
      '4. Explain why "To", "CC", and "BCC" exist and when to use each responsibly.',
      '5. Why should tables and charts in a results section always be accompanied by explanatory prose?'
    ]
  },
  {
    subjectCode: 'COMM',
    subjectName: 'Technical Communication Skills',
    filename: '04-teamwork-and-interview-readiness.pdf',
    unit: 'Unit 4: Group Discussions and Interview Communication',
    title: 'Group Discussions and Interview Communication',
    syllabusNote: 'Covers constructive GD participation, STAR behavioral answers, and technical thinking aloud. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Constructive Group Discussion (GD)',
        body: 'Evaluators in group discussions score clarity of thought, teamwork, and listening more than speaking loudest. Contribute early by framing definitions or criteria, back arguments with facts, invite quieter teammates ("I would like to hear Priya\'s view on cost"), and synthesize opposing points calmly.'
      },
      {
        heading: '2. Disagreement Without Friction',
        body: 'Disagree with ideas, never people. Use constructive phrasing: "That scales well for small teams; however, for 10,000 users we may hit a bottleneck because..." rather than "That idea will never work."'
      },
      {
        heading: '3. The STAR Method for Behavioral Interviews',
        body: 'Structure experience questions ("Tell me about a conflict or challenge") using STAR: Situation (brief context), Task (your responsibility), Action (specific steps YOU took), and Result (measurable outcome or lesson learned).'
      },
      {
        heading: '4. Thinking Aloud in Technical Interviews',
        body: 'When solving coding or engineering design problems, silence hides your reasoning. Clarify constraints first, state a brute-force baseline, analyze time/space trade-offs, and walk through a small test case step by step.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Draft a concise STAR response for "Tell me about a time you resolved a bug under a deadline."',
        steps: [
          'Step 1 (Situation/Task): "Two hours before our Semester 2 demo, the team\'s login endpoint started failing intermittently."',
          'Step 2 (Action): "I checked server logs, reproduced the race condition in a local test script, and isolated a missing transaction lock."',
          'Step 3 (Result): "Adding a database transaction eliminated the failure across 50 test runs, and our demo completed without errors."'
        ]
      },
      {
        problem: 'Example 2: Turn an abrupt interruption in a GD into inclusive facilitation.',
        steps: [
          'Step 1: Finish or yield politely: "Let me finish this point in ten seconds, then I want to hear your counter-argument."',
          'Step 2: Bridge back to the group goal: "Taking both points together, we need low cost and high reliability."'
        ]
      }
    ],
    summary: [
      'Quality and clarity of points beat airtime volume in group discussions.',
      'Invite quieter participants and summarize consensus to show leadership.',
      'Use STAR (Situation, Task, Action, Result) to keep behavioral answers focused and concrete.',
      'Spend the majority of a STAR answer on Action and Result, keeping Situation brief.',
      'In technical interviews, state assumptions and trace edge cases aloud before coding.'
    ],
    questions: [
      '1. What are three behaviors evaluators look for positively during a Group Discussion?',
      '2. Rewrite "You are completely wrong about microservices" into constructive technical disagreement.',
      '3. Write a 4-sentence STAR answer describing a time you learned a new skill quickly for a project.',
      '4. Why should you clarify input constraints (nulls, duplicates, sorted order) before coding in an interview?',
      '5. Prepare two thoughtful questions a candidate can ask an interviewer at the end of a technical interview.'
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

    doc.font('Helvetica-Bold').fontSize(11).fillColor('#616F84')
      .text(`${unit.subjectCode} - ${unit.subjectName} | Semester 2`, { align: 'left' });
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

    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text('Key Definitions and Concepts');
    doc.moveDown(0.4);

    for (const c of unit.concepts) {
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#2B2623').text(c.heading);
      doc.moveDown(0.15);
      doc.font('Helvetica').fontSize(10.5).fillColor('#2B2623').text(c.body, { lineGap: 3 });
      doc.moveDown(0.5);
    }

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

    doc.moveDown(0.3);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text('Revision Summary');
    doc.moveDown(0.4);

    for (const bullet of unit.summary) {
      doc.font('Helvetica').fontSize(10.5).fillColor('#2B2623').text(`* ${bullet}`, { indent: 10, lineGap: 2 });
    }

    doc.moveDown(0.6);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text('Practice Questions');
    doc.moveDown(0.4);

    for (const q of unit.questions) {
      doc.font('Helvetica').fontSize(10.5).fillColor('#2B2623').text(q, { lineGap: 3 });
      doc.moveDown(0.2);
    }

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
  console.log(`Generating ${UNITS.length} Semester 2 PDF study notes into ${NOTES_ROOT}...`);
  for (const unit of UNITS) {
    const out = await createPdf(unit);
    console.log(`  Created ${path.relative(process.cwd(), out)}`);
  }
  console.log('Done generating Semester 2 study notes.');
}

generateAll().catch((err) => {
  console.error('Failed to generate notes:', err);
  process.exit(1);
});
