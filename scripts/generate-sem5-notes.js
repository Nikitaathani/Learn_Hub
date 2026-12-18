const { generateSemesterPdfs } = require('./pdf-note-builder');

const UNITS = [
  // ================= CN =================
  {
    subjectCode: 'CN',
    subjectName: 'Computer Networks',
    filename: '01-osi-tcpip-framing-and-mac.pdf',
    unit: 'Unit 1: Protocol Layers, Framing, Error Detection, and MAC Protocols',
    title: 'Layered Architecture, Framing, and Link Layer',
    syllabusNote: 'Covers OSI/TCP-IP layers, byte/bit stuffing, CRC, CSMA/CD, and CSMA/CA. Check against your syllabus.',
    concepts: [
      {
        heading: '1. OSI 7-Layer vs TCP/IP 4/5-Layer Models',
        body: 'Layered encapsulation isolates responsibilities: Application generates messages, Transport segments and adds port reliability, Network routes IP packets hop-by-hop, Data Link frames adjacent-node hops with MAC addresses, and Physical modulates raw bits onto copper, fiber, or RF.'
      },
      {
        heading: '2. Link Framing and Error Detection (Parity vs CRC)',
        body: 'Bit stuffing inserts a 0 after five consecutive 1s so flag byte 01111110 stays unique inside frame payloads. Cyclic Redundancy Check (CRC) treats frame bits as polynomial M(x) divided modulo-2 (XOR) by generator G(x), detecting all single, double, and burst errors up to degree(G).'
      },
      {
        heading: '3. Stop-and-Wait vs Sliding Window ARQ',
        body: 'Stop-and-Wait idles during high Bandwidth-Delay Product links. Go-Back-N pipelines up to N unacknowledged frames and retransmits all frames from a lost sequence onward; Selective Repeat buffers out-of-order frames and resends only lost packets.'
      },
      {
        heading: '4. Multiple Access: CSMA/CD (Ethernet) vs CSMA/CA (Wi-Fi)',
        body: 'Wired Ethernet listens while transmitting to detect collisions immediately (CSMA/CD) and runs binary exponential backoff. Wireless radios cannot hear collisions during transmit due to hidden-node interference, so IEEE 802.11 uses CSMA/CA with ACKs and optional RTS/CTS reservations.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute 3-bit CRC remainder for data 101101 using generator G(x) = x^3 + x + 1 (bits 1011).',
        steps: [
          'Step 1: Append 3 zeros to data -> 101101000.',
          'Step 2: Modulo-2 divide (XOR without borrows) by 1011.',
          'Step 3: Remainder equals 011, so transmitted frame is 101101011.'
        ]
      },
      {
        problem: 'Example 2: Calculate link utilization for Stop-and-Wait on a 1 Mbps link with 20 ms RTT and 1000-byte frames.',
        steps: [
          'Step 1: Transmission delay T_tx = (1000 * 8 bits) / 10^6 bps = 8 ms.',
          'Step 2: Utilization U = T_tx / (T_tx + RTT) = 8 / (8 + 20) = 8 / 28 ~ 28.6%.'
        ]
      }
    ],
    summary: [
      'Transport identifies processes via ports; Data Link identifies local interfaces via 48-bit MAC addresses.',
      'ARP resolves local IPv4 addresses into MAC addresses within a broadcast LAN.',
      'Minimum Ethernet frame length ensures collision signals propagate across maximum cable diameter before transmit ends.',
      'Selective Repeat maximum window size is 2^(k-1) for k-bit sequence numbers.',
      'Switches isolate collision domains per port; routers isolate broadcast domains.'
    ],
    questions: [
      '1. Why must CRC generators include a non-zero x^0 constant term (+1)?',
      '2. Explain the hidden-terminal and exposed-terminal problems in wireless LANs.',
      '3. Compare hub, Layer-2 switch, and Layer-3 router forwarding behavior.',
      '4. Perform bit stuffing on payload 011111101111100.',
      '5. Why does Go-Back-N use window size at most 2^k - 1 instead of 2^k?'
    ]
  },
  {
    subjectCode: 'CN',
    subjectName: 'Computer Networks',
    filename: '02-ip-subnetting-and-routing-algorithms.pdf',
    unit: 'Unit 2: IPv4/CIDR Subnetting, NAT, Distance-Vector, and Link-State Routing',
    title: 'Network Layer, IP Subnetting, and Routing',
    syllabusNote: 'Covers CIDR, longest-prefix matching, NAT, Bellman-Ford (RIP), Dijkstra (OSPF), and BGP overview. Check against your syllabus.',
    concepts: [
      {
        heading: '1. CIDR Addressing and Subnetting',
        body: 'IPv4 32-bit addresses split via prefix mask /p into Network prefix (p bits) and Host ID (32 - p bits). Usable host count equals 2^(32 - p) - 2 (reserving all-0s network ID and all-1s broadcast). Routers forward via Longest Prefix Match.'
      },
      {
        heading: '2. DHCP, NAT, and IPv6 Basics',
        body: 'DHCP leases IP addresses dynamically (Discover-Offer-Request-Ack). NAT maps private RFC 1918 LAN addresses (10.x, 192.168.x) onto shared public IPv4 ports. IPv6 expands addresses to 128 bits with simplified fixed headers and no header checksum.'
      },
      {
        heading: '3. Distance-Vector Routing (Bellman-Ford / RIP)',
        body: 'Routers periodically share full distance vectors only with direct neighbors and update D_x(y) = min_v { c(x, v) + D_v(y) }. Simple, though slow count-to-infinity loops arise on link failure unless split horizon or poisoned reverse are enabled.'
      },
      {
        heading: '4. Link-State Routing (OSPF) and Inter-AS BGP',
        body: 'OSPF floods link-state advertisements globally inside an Autonomous System so every router builds an identical topology map and runs Dijkstra locally. BGP routes prefixes across independent ASNs using policy-driven path vectors.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Subnet 192.168.10.0/24 into 4 equal subnets; list range and broadcast of Subnet 2.',
        steps: [
          'Step 1: Need 4 subnets -> borrow 2 bits from host portion (/24 becomes /26).',
          'Step 2: Block size per subnet = 2^(32 - 26) = 64 addresses (62 usable hosts).',
          'Step 3: Subnet 1: .0-.63; Subnet 2: 192.168.10.64/26, usable hosts .65 to .126, broadcast .127.'
        ]
      },
      {
        problem: 'Example 2: Router sees forwarding entries 10.1.0.0/16 -> Eth0 and 10.1.4.0/22 -> Eth1 for packet destined to 10.1.5.20.',
        steps: [
          'Step 1: 10.1.5.20 matches /16 (10.1.*) AND matches /22 (10.1.4.0 to 10.1.7.255).',
          'Step 2: Longest Prefix Match selects /22 > /16, forwarding out Eth1.'
        ]
      }
    ],
    summary: [
      'Always match forwarding table routes by Longest Prefix Match, never first match.',
      'IP routers recalculate TTL and header checksum at every hop; ICMP reports TTL expiry.',
      'IP fragmentation reassembles ONLY at the final destination host, not intermediate routers.',
      'Distance-vector gossips neighbor tables; Link-state floods local links and runs Dijkstra.',
      'BGP chooses paths using AS-path policy rules rather than raw hop count.'
    ],
    questions: [
      '1. Find network address, broadcast address, and host range for 172.16.45.200/20.',
      '2. Explain the count-to-infinity failure in Bellman-Ford and how split horizon helps.',
      '3. Trace three packets through a NAT gateway table swapping (PrivateIP, Port) pairs.',
      '4. Compare IPv4 header fields vs simplified IPv6 header fields.',
      '5. Why does traceroute increment IP TTL 1, 2, 3... to discover router hops?'
    ]
  },
  {
    subjectCode: 'CN',
    subjectName: 'Computer Networks',
    filename: '03-transport-tcp-udp-and-congestion.pdf',
    unit: 'Unit 3: UDP, TCP 3-Way Handshake, Flow Control, and Congestion Control',
    title: 'Transport Layer, TCP, and Congestion Control',
    syllabusNote: 'Covers UDP, TCP connection lifecycle, rwnd vs cwnd, slow start, and AIMD. Check against your syllabus.',
    concepts: [
      {
        heading: '1. UDP vs TCP Services',
        body: 'UDP provides minimal connectionless multiplexing (8-byte header) with zero handshake or retransmission delay, ideal for DNS, DHCP, and real-time voice/video. TCP delivers reliable, ordered, byte-stream communication using sequence numbers, cumulative ACKs, and retransmissions.'
      },
      {
        heading: '2. TCP Three-Way Handshake and Teardown',
        body: 'Client sends SYN(seq=x), Server replies SYN-ACK(seq=y, ack=x+1), Client replies ACK(ack=y+1) to synchronize initial sequence numbers cleanly. Connection close exchanges FIN/ACK pairs; TIME_WAIT lasts 2*MSL to drain delayed duplicate segments.'
      },
      {
        heading: '3. Flow Control (rwnd) vs Congestion Control (cwnd)',
        body: 'Flow control protects the receiver buffer via advertised Receive Window rwnd. Congestion control protects shared network routers via Congestion Window cwnd; sender limits unACKed bytes to min(cwnd, rwnd).'
      },
      {
        heading: '4. TCP Slow Start, Congestion Avoidance, and Fast Recovery',
        body: 'Slow Start doubles cwnd per RTT (+1 MSS per ACK) up to ssthresh, then switches to linear Additive Increase (+1 MSS per RTT). Three duplicate ACKs signal packet loss while links still deliver: cut cwnd in half (Fast Retransmit/Recovery); Retransmission Timeout collapses cwnd back to 1 MSS.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace cwnd starting at 1 MSS with ssthresh = 8 MSS across 5 RTTs with no loss.',
        steps: [
          'Step 1: RTT 0: 1 -> RTT 1: 2 -> RTT 2: 4 -> RTT 3: 8 (reaches ssthresh, leaves Slow Start).',
          'Step 2: RTT 4: linear +1 -> 9 MSS. RTT 5: linear +1 -> 10 MSS.'
        ]
      },
      {
        problem: 'Example 2: What happens if cwnd = 16 MSS experiences (a) 3 duplicate ACKs vs (b) full timeout?',
        steps: [
          'Step 1: On 3 duplicate ACKs (TCP Reno): ssthresh = 16/2 = 8 MSS, cwnd drops to 8 MSS (Multiplicative Decrease) and resumes linear growth.',
          'Step 2: On timeout (severe congestion): ssthresh = 8 MSS, cwnd resets completely to 1 MSS in Slow Start.'
        ]
      }
    ],
    summary: [
      'TCP ACKs carry the NEXT expected byte sequence number (cumulative acknowledgement).',
      'EstimatedRTT smooths noisy samples via EWMA; TimeoutInterval adds 4 * DevRTT safety margin.',
      'Sender effective window is always min(cwnd, rwnd).',
      'Three duplicate ACKs allow Fast Retransmit BEFORE waiting for an expensive timeout.',
      'Delayed segments on reused ports are absorbed safely by TIME_WAIT (2 * MSL).'
    ],
    questions: [
      '1. Explain why a 2-way handshake fails to prevent delayed duplicate connection setups.',
      '2. Calculate throughput limit if rwnd = 64 KB and RTT = 50 ms.',
      '3. Trace client and server TCP states (SYN_SENT, ESTABLISHED, FIN_WAIT_1, TIME_WAIT) on a diagram.',
      '4. Compare TCP Tahoe and TCP Reno behavior upon three duplicate ACKs.',
      '5. Why do streaming media apps often layer reliability/FEC over UDP rather than using TCP?'
    ]
  },
  {
    subjectCode: 'CN',
    subjectName: 'Computer Networks',
    filename: '04-application-dns-http-and-sockets.pdf',
    unit: 'Unit 4: DNS Resolution, HTTP/HTTPS, SMTP/IMAP, and Socket Programming',
    title: 'Application Protocols, TLS/HTTPS, and Sockets',
    syllabusNote: 'Covers recursive vs iterative DNS, HTTP/1.1 vs HTTP/2, TLS handshake basics, and TCP sockets. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Domain Name System (DNS)',
        body: 'DNS maps hostnames to IP addresses hierarchically via Root -> TLD (.edu/.in/.com) -> Authoritative servers. Stub resolvers send recursive queries to local DNS caches, which iterate across root/TLD/authoritative tiers and cache answers up to TTL.'
      },
      {
        heading: '2. HTTP Request/Response and Persistent Connections',
        body: 'HTTP runs stateless request-response messages (GET, POST, PUT, DELETE) returning status codes (200 OK, 301/302 Redirect, 400/401/403/404 Client Error, 500 Server Error). Persistent keep-alive reuses TCP sockets; HTTP/2 multiplexes concurrent streams over one TCP connection.'
      },
      {
        heading: '3. HTTPS and TLS Encryption',
        body: 'TLS wraps HTTP inside an encrypted, authenticated tunnel: asymmetric certificates verify server identity and agree on a shared ephemeral session key (ECDHE), after which symmetric AEAD ciphers (AES-GCM) encrypt application bytes quickly.'
      },
      {
        heading: '4. TCP Socket Programming Lifecycle',
        body: 'Servers call socket() -> bind(port) -> listen() -> accept() in a loop handling connected client sockets; clients call socket() -> connect() -> send()/recv() -> close().',
        code: '// Minimal Node TCP echo server skeleton\nconst net = require("net");\nnet.createServer((sock) => {\n  sock.on("data", (buf) => sock.write(buf));\n}).listen(4000, "127.0.0.1");'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace loading https://kletech.ac.in from a cold browser cache.',
        steps: [
          'Step 1: Local resolver queries Root -> .in/.ac.in TLD -> authoritative DNS server -> receives IP.',
          'Step 2: Browser completes TCP 3-way handshake on port 443, then TLS handshake verifying server certificate.',
          'Step 3: Browser sends GET / HTTP/1.1 inside encrypted TLS channel and renders HTML response.'
        ]
      },
      {
        problem: 'Example 2: Compare non-persistent HTTP vs persistent HTTP for 1 HTML page + 8 embedded images.',
        steps: [
          'Step 1: Non-persistent opens 9 separate TCP handshakes and closes (18+ RTTs sequentially or extra sockets).',
          'Step 2: Persistent HTTP reuses 1 established TCP connection with Keep-Alive, slashing handshake and slow-start latency.'
        ]
      }
    ],
    summary: [
      'DNS primarily uses UDP port 53 for fast single-packet queries and TCP 53 for zone transfers or huge responses.',
      'Cookies and server sessions layer stateful user login atop stateless HTTP.',
      'HTTP GET should be safe and idempotent; POST alters server state.',
      'TLS protects confidentiality, integrity (MAC/AEAD), and endpoint authentication.',
      'CDN edge servers cache static assets geographically close to users to slash RTT.'
    ],
    questions: [
      '1. Distinguish A, AAAA, CNAME, MX, and NS DNS resource records.',
      '2. Explain why HTTP/1.1 pipelining suffered Head-of-Line blocking and how HTTP/2 frames help.',
      '3. Differentiate SMTP (push protocol) from IMAP (mail access/sync protocol).',
      '4. List the socket syscalls invoked by a TCP client vs a TCP iterative/concurrent server.',
      '5. Why does asymmetric cryptography run only during TLS setup instead of encrypting every HTTP payload directly?'
    ]
  },

  // ================= SE =================
  {
    subjectCode: 'SE',
    subjectName: 'Software Engineering',
    filename: '01-sdlc-and-agile-methodologies.pdf',
    unit: 'Unit 1: Software Processes, Waterfall, Iterative, Spiral, and Agile/Scrum',
    title: 'SDLC Models and Agile Methodologies',
    syllabusNote: 'Covers Waterfall, Prototyping, Spiral risk management, Agile Manifesto, and Scrum ceremonies. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Software Crisis and Engineering Discipline',
        body: 'Software engineering applies systematic specification, modular design, quality assurance, and configuration management so systems remain reliable, maintainable, and delivered within budget and schedule.'
      },
      {
        heading: '2. Plan-Driven Models: Waterfall, V-Model, Spiral',
        body: 'Waterfall sequences Requirements -> Design -> Implementation -> Verification -> Maintenance rigidly (best when requirements rarely change, like embedded avionics). V-Model pairs each build step with a matching test phase. Spiral repeats planning, risk analysis, engineering, and customer review cycles.'
      },
      {
        heading: '3. Agile Values and Scrum Framework',
        body: 'Agile prioritizes working software, team collaboration, and adapting to change in short timeboxed iterations (Sprints, 1-4 weeks). Scrum assigns roles (Product Owner prioritizing backlog, Scrum Master removing blockers, Developers delivering potentially shippable increments).'
      },
      {
        heading: '4. Kanban and DevOps Alignment',
        body: 'Kanban visualizes workflow stages on a continuous board while limiting Work-In-Progress (WIP) to surface bottlenecks early without fixed sprint boundaries.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Choose an SDLC model for (a) a student feedback portal with shifting UI needs vs (b) a pacemaker firmware controller.',
        steps: [
          'Step 1: Student portal has evolving UX priorities and rapid stakeholder feedback -> choose Agile/Scrum with 2-week incremental releases.',
          'Step 2: Pacemaker firmware has strict regulatory traceability and safety verification -> choose V-Model / rigorous plan-driven specification.'
        ]
      },
      {
        problem: 'Example 2: Explain the difference between Product Backlog and Sprint Backlog.',
        steps: [
          'Step 1: Product Backlog is the entire ordered wish-list owned by the Product Owner across the whole product.',
          'Step 2: Sprint Backlog is the frozen subset committed by developers for the current 2-week Sprint plus task breakdown.'
        ]
      }
    ],
    summary: [
      'Requirements bugs left undetected until production cost exponentially more to fix than design-stage catches.',
      'Agile does NOT mean zero documentation or zero architecture; it favors lean, living artifacts.',
      'Spiral explicitly makes risk mitigation a formal phase of every iteration.',
      'WIP limits prevent half-finished features from piling up right before release.',
      'Retrospectives turn team pain points into concrete workflow experiments each sprint.'
    ],
    questions: [
      '1. State the four core values of the Agile Manifesto and illustrate one in a team scenario.',
      '2. Explain the four quadrants of Boehm Spiral Model.',
      '3. Contrast daily stand-ups, sprint reviews, and sprint retrospectives in Scrum.',
      '4. Why does Brooks Law ("adding programmers to a late software project makes it later") happen?',
      '5. Draw a Kanban board for a 4-person web project with explicit WIP limits.'
    ]
  },
  {
    subjectCode: 'SE',
    subjectName: 'Software Engineering',
    filename: '02-requirements-and-uml-modeling.pdf',
    unit: 'Unit 2: Requirements Elicitation, SRS, Use Cases, Class and Sequence Diagrams',
    title: 'Requirements Engineering and UML Modeling',
    syllabusNote: 'Covers functional vs non-functional requirements, IEEE SRS structure, and core UML diagrams. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Functional vs Non-Functional Requirements',
        body: 'Functional requirements specify system services ("Students can filter quizzes by subject"). Non-functional requirements bound quality attributes: performance latency, security/CSP compliance, availability, accessibility (WCAG AA), and maintainability.'
      },
      {
        heading: '2. Requirements Elicitation and SRS Quality',
        body: 'Teams gather requirements via interviews, observation, workshops, and prototypes, documenting them in an SRS that must be unambiguous, complete, consistent, verifiable (testable!), and traceable.'
      },
      {
        heading: '3. Behavioral Modeling: Use Cases and Sequence Diagrams',
        body: 'Use case diagrams map actors to user goals using <<include>> (shared mandatory step) and <<extend>> (optional branch). Sequence diagrams trace exact time-ordered method messages across participating objects.'
      },
      {
        heading: '4. Structural Modeling: Class and State Diagrams',
        body: 'Class diagrams capture classes, visibility (+/-/#), associations, multiplicities, aggregation (hollow diamond, independent lifetime), and composition (filled diamond, owned lifetime). Statecharts model legal lifecycle transitions.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Rewrite vague requirement "The search bar must be fast" into a verifiable non-functional specification.',
        steps: [
          'Step 1: Identify measurable workload and percentile latency.',
          'Step 2: Specify: "Under 50 concurrent authenticated users, GET /materials/search returns HTTP 200 within 250ms at the 95th percentile."'
        ]
      },
      {
        problem: 'Example 2: Distinguish Aggregation vs Composition between University-Department vs Department-Course or Order-OrderLine.',
        steps: [
          'Step 1: If deleting an Order destroys all its OrderLines automatically, model Order <>-- OrderLine as Composition (filled diamond).',
          'Step 2: If Students exist independently if a Club dissolves, model Club <>-- Student as Aggregation (hollow diamond).'
        ]
      }
    ],
    summary: [
      'Every SRS requirement needs a testable pass/fail acceptance criterion.',
      '<<include>> always runs inside the base use case; <<extend>> runs only under specific extension points.',
      'Non-functional architecture qualities (security, latency) shape system modules harder than individual features.',
      'Requirements traceability matrices map every requirement ID forward to code modules and test cases.',
      'State diagrams prevent illegal lifecycle skips (like grading an unsubmitted quiz).'
    ],
    questions: [
      '1. Write three functional and three measurable non-functional requirements for an online exam platform.',
      '2. Draw a UML Use Case diagram for LearnHub covering Guest, Student, Teacher, and Admin actors.',
      '3. Draw a Sequence Diagram tracing user login through Session Store and SQLite Database.',
      '4. Compare DFD (Data Flow Diagram) vs UML Class Diagram purposes.',
      '5. How do user stories ("As a..., I want..., so that...") plus acceptance criteria prevent scope creep?'
    ]
  },
  {
    subjectCode: 'SE',
    subjectName: 'Software Engineering',
    filename: '03-architecture-design-and-patterns.pdf',
    unit: 'Unit 3: Modularity, Cohesion/Coupling, Layered MVC, and Design Patterns',
    title: 'Software Architecture and Design Patterns',
    syllabusNote: 'Covers high cohesion/low coupling, MVC, SOLID principles, and GoF Creational/Structural/Behavioral patterns. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Coupling and Cohesion',
        body: 'Good modular design aims for LOW coupling (minimal interdependence across modules, preferring narrow parameter passing over shared global state) and HIGH cohesion (every function inside a module collaborates toward one crisp responsibility).'
      },
      {
        heading: '2. Architectural Styles: Layered MVC vs Event-Driven vs Microservices',
        body: 'Layered MVC cleanly separates Routes/Controllers (HTTP parsing), Services/Models (business rules & SQL), and Views (escaped HTML templates). Microservices split large teams into independently deployable services at the price of network latency and distributed consistency.'
      },
      {
        heading: '3. SOLID Design Principles',
        body: 'Single Responsibility (one reason to change), Open/Closed (extend via new subtypes without hacking core loops), Liskov Substitution, Interface Segregation (small focused contracts), Dependency Inversion (depend on abstractions).'
      },
      {
        heading: '4. Core Design Patterns',
        body: 'Factory Method abstracts object creation; Strategy swaps interchangeable algorithms dynamically; Observer notifies subscribed listeners on state change; Adapter bridges incompatible legacy interfaces.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Apply Strategy Pattern to swap PDF, DOCX, and Image validation cleanly.',
        steps: [
          'Step 1: Define one lookup map MIME_VALIDATORS keyed by file extension.',
          'Step 2: Register magic-byte signature validator functions cleanly per key instead of giant nested if/else chains.'
        ]
      },
      {
        problem: 'Example 2: Rank coupling from best (lowest) to worst (highest): Data, Stamp, Control, Common, Content.',
        steps: [
          'Step 1: Data coupling (pass primitive values only) is cleanly decoupled and best.',
          'Step 2: Common (shared mutable globals) and Content (reaching directly into another module internals) cause brittle bugs and are worst.'
        ]
      }
    ],
    summary: [
      'Maximize functional cohesion; avoid coincidental "Utils.js" grab-bags.',
      'Strict MVC keeps SQL queries out of EJS/HTML templates and HTTP req/res objects out of domain services.',
      'Code duplication multiplies maintenance defects across edits; extract shared helpers.',
      'Singleton should be used sparingly because hidden global state complicates unit testing.',
      'Refactoring improves internal code structure without altering externally visible behavior.'
    ],
    questions: [
      '1. Contrast functional, sequential, and logical cohesion with concrete module examples.',
      '2. Explain Open/Closed Principle using a notification dispatcher supporting Email, SMS, and Webhook.',
      '3. When do microservices hurt a small 3-developer team compared to a well-structured modular monolith?',
      '4. Sketch the UML structure of Observer Pattern and name one real browser/DOM usage.',
      '5. How does Dependency Injection improve testability of database-backed controllers?'
    ]
  },
  {
    subjectCode: 'SE',
    subjectName: 'Software Engineering',
    filename: '04-software-testing-quality-and-maintenance.pdf',
    unit: 'Unit 4: Verification/Validation, Black/White-Box Testing, CI/CD, and Maintenance',
    title: 'Software Testing, Quality Assurance, and Maintenance',
    syllabusNote: 'Covers V&V, equivalence partitioning, branch coverage, integration/regression testing, and technical debt. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Verification vs Validation and Test Pyramid',
        body: 'Verification checks "Are we building the product right?" (code reviews, static checks, unit tests). Validation checks "Are we building the right product?" (acceptance/system tests against user needs). A healthy pyramid has many fast unit tests, moderate integration tests, and targeted end-to-end UI checks.'
      },
      {
        heading: '2. Black-Box Testing: Equivalence Partitioning and Boundary Values',
        body: 'Black-box ignores internal code and derives inputs from specification. For semester range [1..8], partitions are invalid (<1), valid (1..8), invalid (>8); Boundary Value Analysis tests edges 0, 1, 2, 7, 8, 9 where off-by-one bugs cluster.'
      },
      {
        heading: '3. White-Box Testing and Cyclomatic Complexity',
        body: 'White-box inspects source branches to verify Statement Coverage, Branch/Decision Coverage, and Path Coverage. McCabe Cyclomatic Complexity V(G) = E - N + 2 (or predicate count P + 1) counts linearly independent test paths.'
      },
      {
        heading: '4. Regression Testing, CI/CD, and Maintenance Categories',
        body: 'Automated test suites run on every commit via CI to catch regressions early. Software maintenance spans Corrective (bug fixes), Adaptive (OS/dependency upgrades), Perfective (new features/speed), and Preventive (refactoring technical debt).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Compute Cyclomatic Complexity of a function with two sequential if statements and one while loop.',
        steps: [
          'Step 1: Count binary predicate nodes P = 3 (if #1, if #2, while condition).',
          'Step 2: Using V(G) = P + 1 = 3 + 1 = 4 linearly independent basis paths.'
        ]
      },
      {
        problem: 'Example 2: Design Boundary Value test inputs for password length 8..64 characters.',
        steps: [
          'Step 1: Test just below/at/above minimum: length 7 (reject), 8 (accept), 9 (accept).',
          'Step 2: Test just below/at/above maximum: length 63 (accept), 64 (accept), 65 (reject), plus 0 (empty).'
        ]
      }
    ],
    summary: [
      '100% statement coverage does NOT imply 100% branch coverage (e.g., an if without else).',
      'Mocks and stubs isolate unit tests cleanly; integration tests verify real SQL/router wiring.',
      'Code inspections and peer reviews catch design flaws faster than late system testing alone.',
      'Technical debt accumulates when shortcuts are not repaid via preventive refactoring.',
      'Alpha testing occurs internally; Beta testing releases candidates to external end users.'
    ],
    questions: [
      '1. Give an example snippet achieving 100% statement coverage while missing a failing false-branch bug.',
      '2. Distinguish Top-Down (using stubs) vs Bottom-Up (using drivers) integration testing.',
      '3. Design Equivalence Classes and BVA inputs for a grading script accepting 0..100 integer marks.',
      '4. Explain MTBF, MTTF, and Availability = MTTF / (MTTF + MTTR).',
      '5. Why must security regression tests run every time middleware routes change?'
    ]
  },

  // ================= CD =================
  {
    subjectCode: 'CD',
    subjectName: 'Compiler Design',
    filename: '01-lexical-analysis-and-scanners.pdf',
    unit: 'Unit 1: Compiler Phases, Input Buffering, Regular Tokens, and Lex/Flex',
    title: 'Compiler Phases and Lexical Analysis',
    syllabusNote: 'Covers front-end/back-end split, sentinel buffering, token/lexeme/pattern, and DFA-based scanning. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Structure of a Compiler',
        body: 'The Analysis front-end runs Lexical Analysis (tokens), Syntax Analysis (AST parse tree), Semantic Analysis (types/scopes), and Intermediate Code Generation (3-address code). The Synthesis back-end runs Machine-Independent Optimization, Register Allocation, and Target Code Generation.'
      },
      {
        heading: '2. Tokens, Patterns, and Lexemes',
        body: 'A Token is a category pair <token-name, attribute> (e.g., <ID, sym_idx>). A Lexeme is the exact source substring matched ("totalSum"). A Pattern is the regular expression defining valid lexemes for that token.'
      },
      {
        heading: '3. Dual-Buffer Sentinel Scanning',
        body: 'Disk reads load characters in fixed N-byte blocks. Using two alternating buffers with EOF sentinel characters at block ends avoids testing BOTH end-of-buffer and character checks inside the tight per-character scan loop.'
      },
      {
        heading: '4. Maximal Munch and Tie-Breaking Priority',
        body: 'Scanners match the LONGEST prefix forming any valid token (so ">=" scans as GE, not GT followed by ASSIGN; "ifelse" scans as ID, not IF + ELSE). When two patterns match equal lengths, keywords listed earlier win priority.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Tokenize C snippet: int x1 = count + 42;',
        steps: [
          'Step 1: "int" -> <KEYWORD, int>; "x1" -> <ID, "x1">; "=" -> <ASSIGN>; "count" -> <ID, "count">.',
          'Step 2: "+" -> <PLUS>; "42" -> <INT_LIT, 42>; ";" -> <SEMI>. Whitespace discarded.'
        ]
      },
      {
        problem: 'Example 2: Write regex defining C-style unsigned integer or decimal float without exponent.',
        steps: [
          'Step 1: digits = [0-9]+',
          'Step 2: fractional = (digits "." digits? | "." digits) -> covers 3.14, 5., and .25 cleanly.'
        ]
      }
    ],
    summary: [
      'Separating scanning from parsing simplifies grammar rules cleanly (whitespace/comments vanish in lexer).',
      'Combining token NFAs via Thompson construction -> Subset DFA -> Minimized DFA powers Flex/Lex generators.',
      'Maximal munch requires looking ahead one character past a valid prefix and retracting on mismatch.',
      'Symbol tables initialize identifier attributes during lexing/parsing for O(1) hashed lookups later.',
      'Compiler bootstraps cross-compile using T-diagrams (Source, Target, Implementation languages).'
    ],
    questions: [
      '1. Trace all six compiler phases on statement: position = initial + rate * 60;',
      '2. Explain why Fortran whitespace insignificance complicates lexical lookahead.',
      '3. Convert regex (a|b)* abb directly into a minimized DFA using syntax-tree nullable/firstpos/lastpos.',
      '4. How do Flex start conditions safely tokenize multi-line /* ... */ comments and string escapes?',
      '5. Distinguish compiler vs interpreter vs JIT hybrid runtime (JVM/V8).'
    ]
  },
  {
    subjectCode: 'CD',
    subjectName: 'Compiler Design',
    filename: '02-top-down-and-bottom-up-parsing.pdf',
    unit: 'Unit 2: Left Recursion Elimination, FIRST/FOLLOW, LL(1), and LR(0)/SLR/LALR Parsing',
    title: 'Syntax Analysis: LL(1) and LR Parsing',
    syllabusNote: 'Covers left factoring, FIRST/FOLLOW sets, LL(1) tables, and shift-reduce LR parsing. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Preparing Grammars for Top-Down Parsing',
        body: 'Top-down parsers loop forever on immediate left recursion (A -> A alpha | beta); fix by rewriting A -> beta A\', A\' -> alpha A\' | epsilon. Left factoring removes shared prefixes (if-else) using A -> alpha A\'.'
      },
      {
        heading: '2. FIRST and FOLLOW Sets and LL(1) Table',
        body: 'FIRST(alpha) gathers all leading terminals derivable from alpha (plus epsilon if nullable). FOLLOW(A) collects terminals able to appear directly right of A in some sentential form (always $ in FOLLOW(S)). Place A -> alpha into M[A, t] for every t in FIRST(alpha), and into M[A, b] for b in FOLLOW(A) if alpha derives epsilon. Disjoint cell entries mean LL(1)!'
      },
      {
        heading: '3. Bottom-Up Shift-Reduce Parsing and Handles',
        body: 'Bottom-up LR parsers scan Left-to-right building Rightmost derivation in reverse by shifting tokens onto a stack and reducing matching "handles" (RHS -> LHS). Shift-reduce or reduce-reduce conflicts flag ambiguity or insufficient lookahead.'
      },
      {
        heading: '4. LR(0), SLR(1), LALR(1), and LR(1) Hierarchy',
        body: 'LR(0) reduces blindly on complete items; SLR(1) reduces A -> alpha only when next lookahead sits in FOLLOW(A); Canonical LR(1) embeds precise per-item lookaheads (huge state tables); LALR(1) (Yacc/Bison) merges LR(1) cores keeping compact tables while avoiding SLR false reduces.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Remove direct left recursion from E -> E + T | T.',
        steps: [
          'Step 1: Identify alpha = "+ T" and beta = "T".',
          'Step 2: Rewrite as E -> T E\', and E\' -> + T E\' | epsilon.'
        ]
      },
      {
        problem: 'Example 2: Compute FIRST and FOLLOW for S -> A B, A -> a | epsilon, B -> b.',
        steps: [
          'Step 1: FIRST(B) = {b}. FIRST(A) = {a, epsilon}. Since A is nullable, FIRST(S) = {a, b}.',
          'Step 2: FOLLOW(S) = {$}. B sits at end of S -> FOLLOW(B) = {$}.',
          'Step 3: A precedes B -> FOLLOW(A) = FIRST(B) = {b}.'
        ]
      }
    ],
    summary: [
      'No ambiguous or left-recursive grammar can ever be LL(1).',
      'Operator precedence grammars handle expressions cleanly without deep grammar layering in Bison.',
      'Dangling-else shift-reduce conflict defaults cleanly to SHIFT (pairing else with nearest inner if).',
      'Power ordering: LR(0) < SLR(1) < LALR(1) < LR(1); every LL(1) grammar is also LR(1).',
      'Panic-mode recovery skips tokens cleanly up to synchronizing delimiters (semicolons/braces).'
    ],
    questions: [
      '1. Compute FIRST, FOLLOW, and full LL(1) parsing table for E -> T E\', E\' -> + T E\' | eps, T -> F T\', T\' -> * F T\' | eps, F -> (E) | id.',
      '2. Show why grammar S -> a S b | b S a | eps is NOT LL(1).',
      '3. Construct the LR(0) item collection and SLR(1) table for S -> L = R | R, L -> * R | id, R -> L; detect any conflict!',
      '4. Explain why LALR(1) never introduces shift-reduce conflicts over LR(1) (though reduce-reduce can happen).',
      '5. How does Recursive Descent parsing mirror LL(1) predictions directly in code?'
    ]
  },
  {
    subjectCode: 'CD',
    subjectName: 'Compiler Design',
    filename: '03-sdt-type-checking-and-runtime-envs.pdf',
    unit: 'Unit 3: Syntax-Directed Definitions, Type Systems, and Activation Records',
    title: 'Semantic Analysis and Runtime Environments',
    syllabusNote: 'Covers S-attributed vs L-attributed SDDs, type checking, static vs dynamic scoping, and stack frames. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Synthesized vs Inherited Attributes (S- vs L-Attributed)',
        body: 'Syntax-Directed Definitions (SDD) attach semantic rules to CFG nodes. Synthesized attributes compute parent values purely from children (fits bottom-up LR parsing directly). L-attributed definitions allow inherited attributes flowing strictly top-down or left-to-right across siblings.'
      },
      {
        heading: '2. Type Checking and Scope Symbol Tables',
        body: 'Semantic analysis checks variable declarations, static/lexical scope chains (chained hash tables pushed per block), argument arities, and implicit type coercions (widening int -> float cleanly).'
      },
      {
        heading: '3. Stack Allocation and Activation Records',
        body: 'Each active function call pushes an activation record (stack frame) holding arguments, return address, saved frame pointer (control link), optional access link (lexical parent frame for nested functions!), locals, and temporaries.'
      },
      {
        heading: '4. Heap Management and Calling Conventions',
        body: 'Data outliving a function frame allocates dynamically on the heap. Parameter passing modes include Call-by-Value (safe copy), Call-by-Reference (alias pointer allowing mutation), and Call-by-Name/Need (lazy thunk evaluation).'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace Call-by-Value vs Call-by-Reference on swap(x, y) called as swap(a[i], i) where i=1, a=[10, 20].',
        steps: [
          'Step 1: Call-by-Value copies 20 and 1 locally -> caller i and a[] remain unchanged.',
          'Step 2: Call-by-Reference binds parameters directly to storage slots a[1] and i -> swaps values cleanly so i=20 and a[1]=1.'
        ]
      },
      {
        problem: 'Example 2: Evaluate an S-attributed rule building AST nodes on E -> E1 + T { E.node = mkNode("+", E1.node, T.node); }.',
        steps: [
          'Step 1: Children F -> id construct leaf nodes bottom-up.',
          'Step 2: Upon reducing E1 + T, LR parser pops child node pointers from semantic stack and pushes combined "+" AST root.'
        ]
      }
    ],
    summary: [
      'Every S-attributed SDD is automatically L-attributed; reverse is false.',
      'Dependency graphs detect circular attribute cycles before evaluation.',
      'Control links track dynamic call history; Access links (or displays) resolve non-local variables in nested lexical scopes.',
      'Mark-and-sweep garbage collection handles cyclic heap graphs; simple reference counting leaks cycles.',
      'Polymorphic type inference (Hindley-Milner) unifies type variables without mandatory annotations.'
    ],
    questions: [
      '1. Write SDD semantic rules translating binary numbers B -> B1 b | b into decimal B.val.',
      '2. Explain why static (lexical) scoping differs from dynamic scoping using a nested function example.',
      '3. Draw the stack frames during factorial(3) showing control links and return values.',
      '4. Contrast structural type equivalence vs name type equivalence.',
      '5. What happens when a closure captures local variables on the stack instead of heap-allocating them?'
    ]
  },
  {
    subjectCode: 'CD',
    subjectName: 'Compiler Design',
    filename: '04-intermediate-code-and-optimization.pdf',
    unit: 'Unit 4: Three-Address Code, Basic Blocks, CFGs, Dataflow, and Peephole Opts',
    title: 'Intermediate Code Generation and Optimization',
    syllabusNote: 'Covers TAC/quadruples, SSA intro, Basic Blocks, constant folding, loop invariant motion, and register allocation. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Three-Address Code (TAC) and Quadruples',
        body: 'TAC decomposes complex nested expressions into flat instructions with at most one operator and three operands (t1 = b * c; t2 = a + t1). Quadruples store (op, arg1, arg2, result), decoupling back-end generation from source syntax cleanly.'
      },
      {
        heading: '2. Basic Blocks and Control Flow Graphs (CFGs)',
        body: 'A Basic Block is a maximal straight-line instruction sequence entered only at its first leader and exited only at its last jump/return. Connecting basic blocks via branch edges forms the Control Flow Graph (CFG).'
      },
      {
        heading: '3. Local and Loop Optimizations',
        body: 'Local DAGs eliminate Common Subexpressions (CSE), fold constant expressions at compile time (3 * 4 -> 12), and drop dead code. Loop-Invariant Code Motion hoists computations independent of loop variables outside the loop header.'
      },
      {
        heading: '4. Liveness Analysis and Graph-Coloring Register Allocation',
        body: 'Variable x is LIVE at point p if x may be read along some outgoing path before redefinition. Building an interference graph (edges connect variables live simultaneously) reduces register allocation across k CPU registers cleanly to k-coloring!'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Translate while (i < n) { sum = sum + a[i]; i = i + 1; } into Three-Address Code (4-byte ints).',
        steps: [
          'Step 1: L1: if i >= n goto L2',
          'Step 2: t1 = i * 4; t2 = a[t1]; t3 = sum + t2; sum = t3',
          'Step 3: t4 = i + 1; i = t4; goto L1',
          'Step 4: L2: ...'
        ]
      },
      {
        problem: 'Example 2: Optimize TAC block: t1 = 4 * i; a = t1; t2 = 4 * i; b = t2 + 0.',
        steps: [
          'Step 1: Apply algebraic identity t2 + 0 -> t2; apply CSE replacing second 4 * i with t1.',
          'Step 2: Copy propagation replaces b = t1 -> b = a if preferred, leaving t1 = i << 2 (strength reduction); a = t1; b = t1.'
        ]
      }
    ],
    summary: [
      'A machine-independent IR like TAC/LLVM IR lets N front-ends target M CPUs with N + M components instead of N * M.',
      'A leader begins a Basic Block if it is instruction 1, a jump target, or immediately follows a branch.',
      'Live-variable analysis works BACKWARDS across CFG edges; Reaching Definitions flows FORWARDS.',
      'Static Single Assignment (SSA) guarantees every variable is assigned once, simplifying dataflow proofs.',
      'Strength reduction replaces expensive loop-index multiplications (4 * i) with pointer additions (+= 4).'
    ],
    questions: [
      '1. Partition a 12-line TAC snippet containing an if-else and loop into Basic Blocks and draw its CFG.',
      '2. Build a DAG for a = b + c; b = a - d; c = b + c; d = a - d and remove dead temporaries.',
      '3. Explain copy propagation vs dead-code elimination using a 4-line example.',
      '4. Trace how interference graph coloring spills a variable cleanly when Chaitin simplification hits degree >= K.',
      '5. List four classic peephole optimizations run on final assembly instructions.'
    ]
  },

  // ================= WT =================
  {
    subjectCode: 'WT',
    subjectName: 'Web Technology',
    filename: '01-html5-css-layout-and-accessibility.pdf',
    unit: 'Unit 1: Semantic HTML5, CSS Box Model, Flexbox, Grid, and WCAG Accessibility',
    title: 'Semantic HTML5, CSS Layout, and Accessibility',
    syllabusNote: 'Covers semantic landmarks, specificity, Flexbox vs CSS Grid, responsive breakpoints, and WCAG AA. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Semantic HTML5 Landmarks',
        body: 'Choosing meaningful elements (<header>, <nav>, <main>, <article>, <aside>, <footer>, <button>) instead of generic <div> soups communicates document structure directly to search crawlers, keyboard navigation, and screen readers.'
      },
      {
        heading: '2. Box Model, Specificity, and Cascade',
        body: 'Setting box-sizing: border-box ensures declared width includes padding and border instead of overflowing containers. Specificity resolves conflicts in tuple order: Inline > ID (#id) > Class/Attribute/Pseudo (.card, :hover) > Element (div).'
      },
      {
        heading: '3. Flexbox (1D) vs CSS Grid (2D)',
        body: 'Flexbox aligns items cleanly along a single row or column axis (navigation bars, button groups). CSS Grid orchestrates rows and columns simultaneously (responsive card grids using grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))).'
      },
      {
        heading: '4. Accessibility (WCAG AA) and Responsive Design',
        body: 'Connect every <label for="..."> cleanly to inputs, preserve visible :focus-visible rings for keyboard Tab navigation, meet >= 4.5:1 text contrast (WCAG AA), and verify zero horizontal overflow from 360px phones up to 1280px desktops.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Write accessible form markup and responsive CSS card grid.',
        steps: [
          'Step 1: Pair <label for="email"> with <input id="email" name="email" required>.',
          'Step 2: Wrap card grids in display: grid; gap: 20px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)).'
        ],
        code: '.cards-grid {\n  display: grid;\n  gap: 20px;\n  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));\n}'
      },
      {
        problem: 'Example 2: Calculate total rendered box width of width: 300px; padding: 20px; border: 2px solid under content-box vs border-box.',
        steps: [
          'Step 1: Under default content-box: 300 + 2*20 + 2*2 = 344 px (easily breaks narrow viewports!).',
          'Step 2: Under border-box: total box stays strictly 300 px.'
        ]
      }
    ],
    summary: [
      'Use <button> for JS actions and <a href> for page navigation; never attach clicks to clickable <div> tags.',
      'Prefer Flexbox for headers/toolbars and CSS Grid for multi-column card galleries.',
      'Use 16px+ font-size on mobile inputs so iOS/Android browsers do not unexpectedly auto-zoom on focus.',
      'Never set outline: none without providing a clear alternative focus ring.',
      'Respect prefers-reduced-motion media queries by disabling distracting transforms.'
    ],
    questions: [
      '1. Compute specificity scores for: nav ul li.active a vs #main-nav .link vs a:hover.',
      '2. Explain when min-width media queries (mobile-first) simplify responsive CSS.',
      '3. How do ARIA attributes (aria-label, aria-expanded, aria-current) supplement native HTML safely?',
      '4. Center a login card horizontally and vertically on a viewport using Flexbox cleanly.',
      '5. Why do WCAG AA contrast guidelines treat large >=18pt text differently (3:1) from body text (4.5:1)?'
    ]
  },
  {
    subjectCode: 'WT',
    subjectName: 'Web Technology',
    filename: '02-javascript-dom-and-async-fetch.pdf',
    unit: 'Unit 2: Modern JS, Event Loop, DOM Manipulation, Events, and Fetch API',
    title: 'Client-Side JavaScript, DOM, and Async Fetch',
    syllabusNote: 'Covers closures, event delegation, event loop microtasks, Fetch/Promises, and safe DOM updates. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Lexical Scope, Closures, and Event Delegation',
        body: 'Block-scoped const/let avoid var hoisting surprises. A closure lets an inner function remember outer variables after the outer function returns. Event delegation attaches one listener on a parent container, inspecting event.target.closest(...) cleanly across dynamic lists.'
      },
      {
        heading: '2. Single-Threaded Event Loop (Call Stack, Microtasks, Macrotasks)',
        body: 'JavaScript executes synchronous frames on one Call Stack; resolved Promise callbacks queue into the Microtask queue (flushed completely BEFORE the next timer/I/O macrotask!). Never block the stack with heavy loops.'
      },
      {
        heading: '3. Safe DOM Updates Without XSS',
        body: 'Always prefer element.textContent over innerHTML when displaying user strings so injected "<script>" or HTML tags render literally instead of parsing as markup.'
      },
      {
        heading: '4. Async/Await and Fetch Error Handling',
        body: 'Crucially, fetch() ONLY rejects on network failure; HTTP 404 or 500 still resolves! Always inspect response.ok before parsing JSON.',
        code: 'async function loadSubjects() {\n  const res = await fetch("/api/subjects");\n  if (!res.ok) throw new Error(`HTTP ${res.status}`);\n  return res.json();\n}'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace console output order: sync, setTimeout(0), Promise.resolve().',
        steps: [
          'Step 1: console.log("A"); setTimeout(() => log("B"), 0); Promise.resolve().then(() => log("C")); log("D").',
          'Step 2: Sync logs first: "A", "D". Microtask queue drains next: "C". Macrotask timer runs last: "B".'
        ]
      },
      {
        problem: 'Example 2: Debounce a search input listener by 250ms.',
        steps: [
          'Step 1: Store let timerId in a closure.',
          'Step 2: On each input event, call clearTimeout(timerId) and schedule timerId = setTimeout(() => runSearch(), 250).'
        ]
      }
    ],
    summary: [
      'Always put external <script src="..." defer></script> in head/end rather than inline scripts to keep strict CSP clean.',
      'Microtasks (Promises) always preempt setTimeout(..., 0) callbacks.',
      'Check res.ok after await fetch(...) because 4xx/5xx responses do NOT throw automatically.',
      'Event delegation cuts memory cost on huge tables and handles newly inserted rows automatically.',
      'Use textContent or explicit DOM createElement calls to prevent DOM-based XSS.'
    ],
    questions: [
      '1. Explain why var inside a for-loop prints the final loop value in setTimeout, while let prints 0, 1, 2.',
      '2. Distinguish event capturing vs event bubbling and when event.stopPropagation() is justified.',
      '3. Trace Promise.all vs Promise.allSettled for fetching three independent dashboard widgets.',
      '4. Write a clean XMLHttpRequest upload progress handler tracking loaded / total percentage.',
      '5. How does AbortController cancel stale fetch requests during rapid typing?'
    ]
  },
  {
    subjectCode: 'WT',
    subjectName: 'Web Technology',
    filename: '03-node-express-rest-and-sessions.pdf',
    unit: 'Unit 3: Node/Express Middleware, Server Templates, REST APIs, and Sessions',
    title: 'Server-Side Development with Express and REST',
    syllabusNote: 'Covers Express middleware pipeline, MVC routing, parameterized SQL, sessions, and REST status codes. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Express Middleware Pipeline',
        body: 'Incoming HTTP requests flow sequentially through middleware functions (req, res, next): body parsers, security headers, session stores, CSRF checks, auth guards, and route handlers, ending in centralized error middleware (err, req, res, next).'
      },
      {
        heading: '2. Server-Side Rendering (SSR) vs REST APIs',
        body: 'Template engines like EJS render HTML on the server with automatic <%= escaped %> output, sending complete semantic documents quickly without heavy client bundles. REST endpoints return structured JSON using standard HTTP verbs and status codes (200, 201, 400, 401, 403, 404, 429).'
      },
      {
        heading: '3. Sessions, Cookies, and Post/Redirect/Get (PRG)',
        body: 'Server-side sessions store minimal user IDs in SQLite/Redis while browsers carry only a signed HttpOnly session cookie. Forms follow Post -> Redirect -> Get so browser refreshes never resubmit mutations doubly.',
        code: 'function requireAuth(req, res, next) {\n  if (!req.session || !req.session.user) {\n    return res.redirect("/login?next=" + encodeURIComponent(req.originalUrl));\n  }\n  next();\n}'
      },
      {
        heading: '4. Database Access and Transactions',
        body: 'Route controllers should delegate parameterized SQL queries cleanly to services/models, wrapping multi-step mutations inside atomic transactions.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Explain why parameterized ? queries stop SQL Injection while string concatenation fails.',
        steps: [
          'Step 1: Concatenating "SELECT * FROM users WHERE email = \'" + email + "\'" lets payload "\' OR \'1\'=\'1" alter SQL syntax.',
          'Step 2: Prepared statement db.prepare("SELECT * FROM users WHERE email = ?").get(email) compiles syntax ONCE and treats user input strictly as data value.'
        ]
      },
      {
        problem: 'Example 2: Handle Multer disk uploads cleanly on permission failure.',
        steps: [
          'Step 1: Place requireRole("teacher", "admin") middleware BEFORE uploadSingle multer middleware on POST /upload.',
          'Step 2: Unauthorized requests abort at 403 immediately with zero bytes written to uploads/.'
        ]
      }
    ],
    summary: [
      'Always order specific static routes (/materials/search) BEFORE parameterized routes (/materials/:id).',
      'Re-check account is_active and role flags from DB in auth middleware so deactivated users lose access immediately.',
      'Mark session cookies HttpOnly, SameSite=Lax, and Secure in HTTPS production.',
      'Stream large files to disk instead of buffering multi-hundred-MB payloads in heap memory.',
      'Never expose internal stack traces on 500 error pages in production.'
    ],
    questions: [
      '1. Explain how Express distinguishes normal middleware (3 args) from error middleware (4 args).',
      '2. Why is Post/Redirect/Get critical after creating or deleting a quiz or material?',
      '3. Design idempotent PUT vs non-idempotent POST endpoints for a resource API.',
      '4. How do synchronous SQLite libraries like better-sqlite3 avoid callback nesting cleanly?',
      '5. What breaks when Multer executes before role/auth checks on file upload routes?'
    ]
  },
  {
    subjectCode: 'WT',
    subjectName: 'Web Technology',
    filename: '04-web-security-xss-csrf-and-csp.pdf',
    unit: 'Unit 4: OWASP Essentials: XSS, CSRF, SQLi, File Upload Hardening, and CSP',
    title: 'Web Security: XSS, CSRF, SQLi, and CSP',
    syllabusNote: 'Covers XSS escaping, CSP headers, synchronizer CSRF tokens, magic-byte checks, and path traversal defense. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Cross-Site Scripting (XSS) and Content Security Policy (CSP)',
        body: 'XSS runs attacker JavaScript inside a victim browser session when untrusted strings hit raw unescaped HTML (<%- %>). Defenses: contextual HTML escaping (<%= %>), HttpOnly cookies, and a strict CSP (default-src \'self\'; script-src \'self\'; object-src \'none\') blocking inline script execution completely.'
      },
      {
        heading: '2. Cross-Site Request Forgery (CSRF)',
        body: 'Browsers attach session cookies automatically on cross-origin POST forms. Synchronizer tokens embed a secret per-session _csrf hidden field (plus SameSite=Lax cookies), rejecting forged cross-site POST/DELETE actions lacking the matching secret.'
      },
      {
        heading: '3. File Upload Validation and Path Traversal Defense',
        body: 'Never trust client filenames or MIME headers alone (an .exe renamed .pdf keeps executable bytes!). Check BOTH extension allowlist AND binary file magic bytes (%PDF, PK zip header for DOCX/PPTX), save under UUID names outside public/, resolve downloads strictly from DB paths, and send X-Content-Type-Options: nosniff.'
      },
      {
        heading: '4. Authentication Hardening and Rate Limiting',
        body: 'Hash passwords with salted slow adaptive algorithms (bcrypt cost >= 12 / Argon2), return uniform generic login failure messages (preventing email enumeration), and apply rate limits on auth and verification routes.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Defend a download route against path traversal (e.g., ../../.env).',
        steps: [
          'Step 1: Never pass req.query.filename into fs.readFile!',
          'Step 2: Look up numeric :id in DB, extract safe basename = path.basename(row.file_path), resolve absPath = path.resolve(UPLOAD_DIR, basename), and assert absPath.startsWith(path.resolve(UPLOAD_DIR) + path.sep).'
        ]
      },
      {
        problem: 'Example 2: Validate an uploaded PDF buffer safely before saving permanently.',
        steps: [
          'Step 1: Verify lowercased extension === "pdf" and MIME === "application/pdf".',
          'Step 2: Read first 5 bytes of disk file and require exact ASCII "%PDF-"; otherwise unlink file immediately and return HTTP 400.'
        ]
      }
    ],
    summary: [
      'Defense in depth layers input validation, escaping, CSRF protection, CSP headers, and secure cookies.',
      'CSP forbidding unsafe-inline neutralizes whole classes of reflected and stored XSS payloads.',
      'Always validate uploaded binary headers with magic bytes rather than trusting req.file.mimetype.',
      'Serve user uploads from a non-public directory via authenticated controller routes with nosniff.',
      'Protect login and admin-code endpoints against brute-force via per-IP rate limiting.'
    ],
    questions: [
      '1. Contrast Stored XSS, Reflected XSS, and DOM-based XSS with remediation steps for each.',
      '2. Explain why SameSite=Lax protects top-level GET navigations while keeping POST CSRF vulnerable without tokens on older setups.',
      '3. Why is bcrypt superior to fast SHA-256 hashing for storing user passwords?',
      '4. What attack does X-Content-Type-Options: nosniff block when serving user uploads?',
      '5. Inspect open-redirect vulnerabilities on /login?next=https://evil.example and write the check preventing them.'
    ]
  },

  // ================= PE1 =================
  {
    subjectCode: 'PE1',
    subjectName: 'Professional Elective 1',
    filename: '01-elective-overview-and-system-software.pdf',
    unit: 'Unit 1: Elective Scope Note, Assemblers, Loaders, and Linkers',
    title: 'Elective Foundations: Assemblers, Linkers, and Loaders',
    syllabusNote: 'NOTE: Elective content depends on your chosen department course (covers common foundational topics: System Software, Design Patterns, Mobile/API Engineering). Check against your syllabus.',
    concepts: [
      {
        heading: '1. Elective Selection Scope Notice',
        body: 'Professional Elective 1 tracks vary across institutions and specializations (such as System Software, Mobile App Development, UI/UX Engineering, or Advanced Python/Java Frameworks). These four units cover widely shared software and systems engineering fundamentals used across popular electives.'
      },
      {
        heading: '2. Two-Pass Assembler Mechanics',
        body: 'Pass 1 scans assembly source tracking the Location Counter (LC), expands data declarations, and inserts symbol definitions into the SYMTAB (resolving forward references!). Pass 2 substitutes opcodes and resolved addresses into object records (Header, Text, End).'
      },
      {
        heading: '3. Static vs Dynamic Linking and Relocation',
        body: 'Linkers resolve external references across independently compiled .o object modules and patch relative addresses via Relocation Tables. Dynamic shared libraries (.so/.dll) save RAM and disk by binding shared code at load/runtime.'
      },
      {
        heading: '4. Macro Processors',
        body: 'Macros expand reusable assembly/C snippets BEFORE compilation using DEFTAB (body), NAMTAB (macro names), and ARGTAB (positional parameters), distinct from runtime function calls.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace why a 1-pass forward jump JMP LOOP requires patching later.',
        steps: [
          'Step 1: On line 10, LOOP has not yet been declared, so assembler emits blank target bytes and records address 10 in forward-reference fixup list.',
          'Step 2: When LOOP: is encountered at address 48, assembler patches address 48 cleanly into line 10.'
        ]
      },
      {
        problem: 'Example 2: Distinguish static library (.a) vs dynamic shared library (.so/.dll).',
        steps: [
          'Step 1: Static linker copies library object code directly into each executable binary (larger binaries, standalone portability).',
          'Step 2: Dynamic linker maps one shared read-only code page across many running processes.'
        ]
      }
    ],
    summary: [
      'Verify your official Professional Elective 1 syllabus title before prioritizing elective units.',
      'Two-pass assemblers resolve forward branch labels cleanly in Pass 1 before encoding Pass 2.',
      'Relocatable object files store Modification records (M) so loaders shift base addresses safely.',
      'Dynamic linking supports security patches across apps by updating the shared system library once.',
      'Macro expansion trades slightly bigger code size for zero function-call stack frame overhead.'
    ],
    questions: [
      '1. Explain the roles of SYMTAB, OPTAB, and Location Counter inside a two-pass assembler.',
      '2. Trace Object Code Header, Text, Modification, and End records for a small 5-line program.',
      '3. Contrast absolute loaders vs relocating bootstrap loaders.',
      '4. When does static linking avoid "dependency hell" better than dynamic shared libraries?',
      '5. How does a macro invocation differ from an inline function and a normal subroutine call?'
    ]
  },
  {
    subjectCode: 'PE1',
    subjectName: 'Professional Elective 1',
    filename: '02-api-design-and-microservice-basics.pdf',
    unit: 'Unit 2: RESTful API Contracts, Pagination, Idempotency, and Service Boundaries',
    title: 'API Design and Service Architecture Fundamentals',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers industry-standard backend/elective concepts. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Resource-Oriented REST Contracts',
        body: 'Design clean noun-based URIs (/api/v1/materials/:id) paired with standard HTTP methods (GET read, POST create, PUT replace, PATCH partial update, DELETE remove) and consistent JSON error envelopes.'
      },
      {
        heading: '2. Pagination: Offset vs Cursor-Based',
        body: 'Offset pagination (?page=2&limit=20) translates to LIMIT/OFFSET and degrades on huge tables or shifting inserts. Cursor pagination (?after_id=150&limit=20) seeks directly via an indexed key in O(log n) without duplicate-row drift.'
      },
      {
        heading: '3. Idempotency Keys and Retries',
        body: 'Network timeouts leave clients unsure if payment/creation succeeded. Attaching a client-generated Idempotency-Key header lets servers deduplicate retried POST requests safely, applying mutations once and returning the stored result.'
      },
      {
        heading: '4. Health Checks, Timeouts, and Circuit Breakers',
        body: 'Every outbound service call needs explicit timeouts, bounded exponential backoff with jitter, and circuit breakers that trip open quickly when downstream dependencies fail so thread pools do not saturate.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Design an idempotent order creation endpoint for flaky mobile networks.',
        steps: [
          'Step 1: Client creates UUID key once per checkout click and sends header Idempotency-Key: <uuid>.',
          'Step 2: Server checks unique table idempotency_keys(key) inside the same DB transaction; duplicate retries return original 201 JSON instead of double charging.'
        ],
        code: 'GET /api/v1/subjects/DSA/notes?cursor=40&limit=10\nHTTP/1.1 200 OK\n{ "items": [...], "nextCursor": 52, "hasMore": true }'
      },
      {
        problem: 'Example 2: Why add random jitter to exponential retry delays?',
        steps: [
          'Step 1: Pure exponential backoff (1s, 2s, 4s) keeps failed clients synchronized in "thundering herd" spikes.',
          'Step 2: Adding random jitter spreads retries evenly across time so recovering servers stay stable.'
        ]
      }
    ],
    summary: [
      'Elective details vary by offering; focus on clean separation between API contracts and storage schemas.',
      'Choose cursor pagination for infinite scroll feeds and large time-ordered datasets.',
      'GET, PUT, and DELETE must stay naturally idempotent.',
      'Always set strict connect + read timeouts on external HTTP clients.',
      'Semantic API versioning protects existing mobile clients when payloads evolve.'
    ],
    questions: [
      '1. List HTTP status codes 200, 201, 204, 400, 401, 403, 404, 409, 422, 429, and 503 with exact API meanings.',
      '2. Show why OFFSET 100000 scans slower than WHERE id > last_id LIMIT 20.',
      '3. Design consistent JSON validation error formatting across all form endpoints.',
      '4. Trace the Closed -> Open -> Half-Open state transitions of a Circuit Breaker.',
      '5. Why should rate limiters return Retry-After headers on HTTP 429?'
    ]
  },
  {
    subjectCode: 'PE1',
    subjectName: 'Professional Elective 1',
    filename: '03-mobile-and-responsive-app-architecture.pdf',
    unit: 'Unit 3: Mobile Lifecycle, State Management, Offline Caching, and MVVM',
    title: 'Mobile and Cross-Platform App Architecture',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers common mobile/UI engineering architecture topics. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Component / Screen Lifecycle',
        body: 'Mobile OSes suspend, background, or reclaim inactive apps to save battery. Screens move across Create -> Start -> Resume (foreground interactive) -> Pause -> Stop -> Destroy; apps must release camera/GPS sensors in Pause and persist unsaved drafts cleanly.'
      },
      {
        heading: '2. MVVM and Unidirectional Data Flow (UDF)',
        body: 'Model-View-ViewModel isolates UI widgets (View) from business logic and reactive state streams (ViewModel survives configuration changes like screen rotation!). In UDF, UI triggers Intent events -> ViewModel updates immutable State -> UI redraws declaratively.'
      },
      {
        heading: '3. Local Persistence and Offline-First Sync',
        body: 'Mobile apps cache structured tables in local SQLite (Room/CoreData) rather than blocking every screen transition on flaky 4G requests, queueing background sync tasks once connectivity returns.'
      },
      {
        heading: '4. Main Thread UI Responsiveness',
        body: 'Rendering 60 FPS gives roughly 16.6 ms per frame. Blocking the UI main thread with synchronous disk I/O or JSON parsing drops frames ("ANR" / jank); offload heavy work onto background threads/coroutines cleanly.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Trace why rotating a phone screen wipes plain Activity instance variables unless ViewModel is used.',
        steps: [
          'Step 1: Default Android orientation change destroys and recreates the UI screen to reload landscape resources.',
          'Step 2: Holding loaded note lists inside a lifecycle-aware ViewModel retains fetched data across rotation with zero duplicate API fetches.'
        ]
      },
      {
        problem: 'Example 2: Compare Push Notifications (FCM/APNs) vs client polling.',
        steps: [
          'Step 1: Polling wakes the cellular radio repeatedly, draining battery even when nothing changed.',
          'Step 2: OS-managed persistent push channels multiplex notifications for all apps over one low-power socket.'
        ]
      }
    ],
    summary: [
      'Never run network calls or heavy database queries directly on the UI main thread.',
      'Unidirectional Data Flow eliminates inconsistent multi-widget state bugs.',
      'Cache read-mostly academic data locally in SQLite so offline study remains usable.',
      'Store sensitive API refresh tokens in OS encrypted Keychain/Keystore, never plain SharedPreferences.',
      'Always handle Loading, Success, Empty, and Error UI states explicitly.'
    ],
    questions: [
      '1. Sketch the MVVM + Repository data flow for an offline study-notes reader.',
      '2. Explain the difference between cold start, warm start, and hot resume in mobile apps.',
      '3. Why is RecyclerView / virtualized list rendering vital when displaying 500 materials?',
      '4. List three security checks needed before trusting deep links (myapp://material/42).',
      '5. How do optimistic UI updates improve perceived latency when starring or saving an item?'
    ]
  },
  {
    subjectCode: 'PE1',
    subjectName: 'Professional Elective 1',
    filename: '04-version-control-devops-and-containers.pdf',
    unit: 'Unit 4: Git Internals, Branching Workflows, Containers, and CI Pipelines',
    title: 'Version Control, Containers, and CI Basics',
    syllabusNote: 'NOTE: Elective content depends on your chosen course. Covers widely required software/tooling elective skills. Check against your syllabus.',
    concepts: [
      {
        heading: '1. Git Content-Addressable Object Model',
        body: 'Git snapshots repository states as immutable objects hashed by SHA: Blobs (file bytes), Trees (directories), Commits (pointing to root tree, parent commit(s), and author metadata), and lightweight mutable Branches (pointers moving forward on commit).'
      },
      {
        heading: '2. Merge vs Rebase and Feature Branching',
        body: 'git merge preserves true parallel history via a two-parent merge commit; git rebase replays feature commits cleanly atop updated main (never rebase shared public commits!). Trunk-based development uses short-lived feature branches plus PR reviews.'
      },
      {
        heading: '3. Containers vs Virtual Machines',
        body: 'Virtual Machines emulate virtual hardware and run full separate Guest OS kernels (GBs, slow boot). Linux Containers (Docker) share the host OS kernel using namespaces (isolation) and cgroups (CPU/RAM caps), starting apps in milliseconds with reproducible dependencies.'
      },
      {
        heading: '4. Continuous Integration Pipelines',
        body: 'CI pipelines trigger automatically on pull requests: install pinned dependencies (npm ci), build bundles, run linters/scanners, execute automated tests, and archive artifacts before human code review.'
      }
    ],
    examples: [
      {
        problem: 'Example 1: Write a lean multi-stage Dockerfile concept for a Node web app.',
        steps: [
          'Step 1: Build stage uses full SDK to compile CSS/assets (npm ci && npm run build:css).',
          'Step 2: Runtime stage copies ONLY node_modules (prod) + compiled dist + src onto minimal base image and runs as non-root user.'
        ],
        code: 'FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nUSER node\nCMD ["node", "src/server.js"]'
      },
      {
        problem: 'Example 2: Recover safely if secrets (.env) were committed locally before pushing.',
        steps: [
          'Step 1: Ensure .env sits in .gitignore.',
          'Step 2: Rotate any exposed credential immediately if pushed remotely; remove tracked secrets via git rm --cached .env and history rewrite if local only.'
        ]
      }
    ],
    summary: [
      'Git commits store snapshots, not diff chains, enabling instantaneous branch switches.',
      'Rebase rewrites commit hashes cleanly on local unpushed branches; prefer merge on shared history.',
      'Containers isolate filesystems and processes via kernel namespaces without hypervisor OS overhead.',
      'Pin exact lockfile versions (package-lock.json + npm ci) for repeatable CI builds.',
      'Always mount persistent databases/uploads onto external Docker Volumes rather than ephemeral container layers.'
    ],
    questions: [
      '1. Trace what git commit, git checkout -b feat, and git merge --ff-only do to HEAD and branch refs.',
      '2. Compare Docker image layers (read-only cache) with writable container layers.',
      '3. Why should containers run under non-root UIDs in production?',
      '4. List the difference between Continuous Integration (CI), Continuous Delivery, and Continuous Deployment.',
      '5. How do 12-Factor Apps separate environment configuration (.env / env vars) cleanly from source code?'
    ]
  }
];

generateSemesterPdfs(5, UNITS).catch((err) => {
  console.error('Failed to generate Semester 5 notes:', err);
  process.exit(1);
});
