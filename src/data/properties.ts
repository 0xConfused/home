// SPDX-License-Identifier: AGPL-3.0-or-later

type PropertyCategory =
  | 'Reconnaissance'
  | 'Intelligence'
  | 'Injection'
  | 'Cryptography'
  | 'Strategy'
  | 'Analysis'
  | 'Research';

interface WorkflowStep {
  step: string;
  title: string;
  detail: string;
}

export interface ConfusedProperty {
  id: string;
  index: string;
  subdomain: string;
  url: string;
  modulePath: string;
  category: PropertyCategory;
  groupLabel: string;
  title: string;
  purpose: string;
  summary: string;
  capabilities: string[];
  workflowSteps: WorkflowStep[];
  comingSoon?: boolean;
}

export const CONFUSED_PROPERTIES: ConfusedProperty[] = [
  {
    id: 'crawler',
    index: '01',
    subdomain: 'crawler.0xconfused.com',
    url: 'https://crawler.0xconfused.com',
    modulePath: './crawler',
    category: 'Reconnaissance',
    groupLabel: 'Network & Domain Recon',
    title: 'Web Directory Reconnaissance & Intelligence Engine',
    purpose:
      'Maps the exposed surface area of a target web origin directly from the browser, discovering nested directories, inferring API endpoints embedded in JavaScript bundles, and exporting OpenAPI 3.1 schemas for security triage. For proper use across arbitrary targets, a CORS bypass is necessary either via CORS proxies or third-party browser extensions.',
    summary:
      'Same-domain URL extraction, directory hierarchy discovery, JavaScript API endpoint inference, OpenAPI 3.1 export, and domain intelligence.',
    capabilities: [
      'Recursive Directory Tree',
      'JS API Endpoint Extraction',
      'OpenAPI 3.1 Schema Export',
      'CT Subdomain & TLS Audit',
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Recursive Same-Domain Crawl',
        detail:
          'Resolves target origins with URI normalization, optional robots.txt parsing, and configurable concurrency and depth bounds.',
      },
      {
        step: '02',
        title: 'Directory & JS Endpoint Mapping',
        detail:
          'Constructs navigable folder/file trees while scanning JavaScript bundles for API routes, auth patterns, and query parameters.',
      },
      {
        step: '03',
        title: 'Intelligence & Export',
        detail:
          'Pairs crawl results with DNS, RDAP/WHOIS, and certificate transparency lookups, exporting to OpenAPI 3.1 or JSON session archives.',
      },
    ],
  },
  {
    id: 'whoisnt',
    index: '02',
    subdomain: 'whoisnt.0xconfused.com',
    url: 'https://whoisnt.0xconfused.com',
    modulePath: './whoisnt',
    category: 'Intelligence',
    groupLabel: 'Network & Domain Recon',
    title: 'WHOIS & RDAP Difference Analysis Engine',
    purpose:
      'Identifies shared infrastructure, registrar shifts, mail-authentication gaps, and ownership pivots across domains by comparing authoritative WHOIS, RDAP, DNS, TLS, and BGP records side by side.',
    summary:
      'Authoritative WHOIS and RDAP difference engine comparing domain records, EPP status flags, registrars, mail authentication, TLS chains, and BGP infrastructure.',
    capabilities: [
      'Authoritative WHOIS & RDAP Diff',
      'SPF, DMARC, DKIM & SOA Audit',
      'X.509 TLS & CT Subdomains',
      'BGP ASN & Passive DNS',
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Registry & EPP Comparison',
        detail:
          'Queries authoritative RDAP and WHOIS servers to diff registrar metadata, registrant organization, creation windows, and EPP status flags.',
      },
      {
        step: '02',
        title: 'Mail & Verification Correlation',
        detail:
          'Inspects SPF origin IPs, DMARC aggregate/forensic URIs, DKIM CNAME selectors, SOA hostmasters, and TXT verification tokens.',
      },
      {
        step: '03',
        title: 'Infrastructure & TLS Fingerprinting',
        detail:
          'Evaluates BGP ASN /24 allocations, PTR reverse DNS, passive DNS history, X.509 validity windows, and sanitized HTTP headers.',
      },
    ],
  },
  {
    id: 'jekyll',
    index: '03',
    subdomain: 'jekyll.0xconfused.com',
    url: 'https://jekyll.0xconfused.com',
    modulePath: './jekyll',
    category: 'Injection',
    groupLabel: 'Payload Tooling & Strategy',
    title: 'JavaScript Injection & Payload Analysis Platform',
    purpose:
      'Primarily a learning resource for client-side HTML payload testing and static concealment inspection, letting researchers compile JavaScript into target documents or audit suspicious files for DOM hooking, image XOR, and canvas LSB steganography.',
    summary:
      'Compile and inject JavaScript into HTML documents with built-in static detection for DOM method hooking, XOR/LSB steganography carriers, and obfuscation.',
    capabilities: [
      'JS-to-HTML Injection',
      'DOM Hooking & Charset Scan',
      'Image XOR & Canvas LSB Check',
      'Sandboxed Output Preview',
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Document & Payload Ingestion',
        detail:
          'Loads HTML documents and JavaScript payloads client-side, keeping inspection isolated within browser execution boundaries.',
      },
      {
        step: '02',
        title: 'Static Concealment & Sink Detection',
        detail:
          'Detects DOM function rebinding, repeating-key image onerror XOR carriers, canvas LSB steganography, and bracket/hex obfuscation.',
      },
      {
        step: '03',
        title: 'Compilation & Sandboxed Preview',
        detail:
          'Compiles and injects scripts cleanly into target HTML output with toggleable JavaScript execution preview.',
      },
    ],
  },
  {
    id: 'go',
    index: '04',
    subdomain: 'go.0xconfused.com',
    url: 'https://go.0xconfused.com',
    modulePath: './go',
    category: 'Strategy',
    groupLabel: 'Payload Tooling & Strategy',
    title: 'Toroidal Go Board & Position Sandbox',
    purpose:
      'Explores edge-free Go on a continuous wraparound board, providing an interactive position editor, custom board dimensions and komi, territory scoring, and an infinite tiled pan-and-zoom viewport for local play and analysis.',
    summary:
      'Toroidal Go board with an infinite wraparound grid, interactive position editor, pan-and-zoom viewport, and client-side territory scoring.',
    capabilities: [
      'Infinite Wraparound Grid',
      'Interactive Position Editor',
      'Territory & Superko Rules',
      'Pan, Zoom & Recenter Controls',
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Toroidal Topology & Stone Placement',
        detail:
          'Connects opposite board edges seamlessly so liberties, eyes, and captures wrap continuously across horizontal and vertical boundaries.',
      },
      {
        step: '02',
        title: 'Interactive Viewport & Position Editor',
        detail:
          'Pan and zoom across tiled grid intersections, recenter to the nearest board view, or configure custom stone states, board dimensions, and komi.',
      },
      {
        step: '03',
        title: 'Local Play & Territory Scoring',
        detail:
          'Evaluates captures, positional superko and triple-ko states, and final territory counts strictly in browser memory without a backend.',
      },
    ],
  },
  {
    id: 'argon2key',
    index: '05',
    subdomain: 'argon2key.0xconfused.com',
    url: 'https://argon2key.0xconfused.com',
    modulePath: './argon2key',
    category: 'Cryptography',
    groupLabel: 'Cryptography & Key Derivation',
    title: 'Browser-Local Argon2id Symmetric Key Derivation Engine',
    purpose:
      'Provides a way to create a large, high-entropy symmetric key from an easy-to-remember seed, deriving deterministic or salted output strictly inside browser memory using RFC 9106 Argon2id in an isolated WebAssembly worker with OWASP parameter floors and immediate buffer zeroization.',
    summary:
      '100% browser-local RFC 9106 Argon2id WebAssembly symmetric key generator with HKDF-SHA256 seed expansion, OWASP security floors, and memory zeroization.',
    capabilities: [
      'RFC 9106 Argon2id WASM',
      'HKDF-SHA256 Seed Expansion',
      'OWASP Security Parameter Floors',
      'Isolated Worker & Zeroization',
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'HKDF Expansion & Salt Binding',
        detail:
          'Expands input seeds via HKDF-SHA256 with deterministic IKM padding, enforcing non-degenerate 128-bit CSPRNG, seeded, or custom salts and optional keyed pepper.',
      },
      {
        step: '02',
        title: 'OWASP Parameter Floor Enforcement',
        detail:
          'Validates Argon2id memory, time cost, and parallelism bounds against OWASP minimums before allocating WebAssembly linear memory.',
      },
      {
        step: '03',
        title: 'Isolated WASM & Zeroization',
        detail:
          'Derives symmetric keys inside an isolated WebAssembly Web Worker and zeroizes intermediate key and seed buffers immediately after derivation.',
      },
    ],
  },
  {
    id: 'regex-tree',
    index: '06',
    subdomain: 'regex-tree.0xconfused.com',
    url: 'https://regex-tree.0xconfused.com/',
    modulePath: './regex-tree',
    category: 'Analysis',
    groupLabel: 'Regex & Automata Analysis',
    title: 'Hyperscan Parsing Visualization Engine',
    purpose:
      'Parses regular expressions into an AST and expands alternations into a non-backtracking logic tree with configurable branch caps, Hyperscan compatibility diagnostics, and exportable vector or raster diagrams.',
    summary:
      'Hyperscan-compliant regex OR-expansion and non-backtracking logic tree analyzer with HS_FLAG controls, compatibility diagnostics, and SVG/PNG export.',
    capabilities: [
      'Regex AST & OR-Expansion',
      'Non-Backtracking Diagnostics',
      'HS_FLAG Option Controls',
      'SVG & PNG Tree Export',
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Expression & Flag Parsing',
        detail:
          'Parses input patterns with Hyperscan flag options (such as caseless, dotall, multiline, ungreedy, UTF, and UCP) and validates syntax and bounds.',
      },
      {
        step: '02',
        title: 'Automata Compatibility Check',
        detail:
          'Flags non-Hyperscan constructs including backreferences, lookarounds, atomic groups, conditionals, recursion, possessive quantifiers, and backtracking control verbs.',
      },
      {
        step: '03',
        title: 'Logic Tree Expansion & Export',
        detail:
          'Expands OR branches up to a configurable branch cap into a visual logic tree that exports directly to SVG vector or PNG image files.',
      },
    ],
  },
  {
    id: 'blog',
    index: '07',
    subdomain: 'blog.0xconfused.com',
    url: 'https://blog.0xconfused.com',
    modulePath: './blog',
    category: 'Research',
    groupLabel: 'Writeups & Research',
    title: 'Security Research, Detection Engineering & Writeups',
    purpose:
      'Planned publication space for technical notes on detection engineering, type confusion research, threat triage workflows, and architecture breakdowns behind 0xCONFUSED tooling.',
    summary:
      'Coming soon: technical writeups covering detection engineering, type confusion and vulnerability research, threat triage notes, and standalone tooling breakdowns.',
    capabilities: [
      'Detection Engineering Notes',
      'Vulnerability & Type Confusion Writeups',
      'Threat Triage Workflows',
      'Tool Architecture Postmortems',
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Detection & Triage Notes',
        detail:
          'Documents practical detection rules, threat triage heuristics, and investigative patterns from live security work.',
      },
      {
        step: '02',
        title: 'Security Research Writeups',
        detail:
          'Covers memory corruption concepts, type confusion mechanics, protocol quirks, and JavaScript payload analysis.',
      },
      {
        step: '03',
        title: 'Tooling & Architecture Notes',
        detail:
          'Breaks down design tradeoffs, implementation notes, and standalone tooling workflows built for practical threat triage.',
      },
    ],
    comingSoon: true,
  },
];

interface FaqItem {
  index: string;
  question: string;
  answer: string;
}

export interface MediaVariant {
  id: string;
  label: string;
  filename: string;
  href: string;
  dimensions: string;
  sizeLabel: string;
}

export interface MediaAsset {
  id: string;
  title: string;
  filename: string;
  href: string;
  format: string;
  dimensions: string;
  sizeLabel: string;
  kind: 'image' | 'font';
  bundleFilename?: string;
  licenseName: string;
  licenseHref?: string;
  variants?: MediaVariant[];
}

export const MEDIA_ASSETS: MediaAsset[] = [
  {
    id: 'emblem-10k',
    title: '0xCONFUSED Full Emblem',
    filename: '10x10kpx.png',
    href: './10x10kpx.png',
    format: 'PNG',
    dimensions: '8410 × 9210',
    sizeLabel: '576 KB',
    kind: 'image',
    licenseName: 'CC BY-NC 4.0',
    licenseHref: './assets/CC-BY-NC-4.0.txt',
  },
  {
    id: 'backgrounds-ascii',
    title: '0xCONFUSED ASCII Backgrounds',
    filename: '0xconfused-bg-720p / 1080p / 4k.png',
    href: './assets/backgrounds/0xconfused-bg-1080p.png',
    format: 'PNG',
    dimensions: '720p / 1080p / 4K',
    sizeLabel: '3.0 MB ZIP',
    kind: 'image',
    bundleFilename: '0xconfused-backgrounds.zip',
    licenseName: 'CC BY-NC 4.0',
    licenseHref: './assets/CC-BY-NC-4.0.txt',
    variants: [
      {
        id: 'bg-720p',
        label: '720p',
        filename: '0xconfused-bg-1280x720.png',
        href: './assets/backgrounds/0xconfused-bg-720p.png',
        dimensions: '1280 × 720',
        sizeLabel: '396 KB',
      },
      {
        id: 'bg-1080p',
        label: '1080p',
        filename: '0xconfused-bg-1920x1080.png',
        href: './assets/backgrounds/0xconfused-bg-1080p.png',
        dimensions: '1920 × 1080',
        sizeLabel: '650 KB',
      },
      {
        id: 'bg-4k',
        label: '4K',
        filename: '0xconfused-bg-3840x2160.png',
        href: './assets/backgrounds/0xconfused-bg-4k.png',
        dimensions: '3840 × 2160',
        sizeLabel: '1.96 MB',
      },
    ],
  },
  {
    id: 'favicon-ico',
    title: 'Multi-Size Favicon Icon',
    filename: 'favicon.ico',
    href: './favicon.ico',
    format: 'ICO',
    dimensions: '32 / 48 / 64 / 128 px',
    sizeLabel: '97 KB',
    kind: 'image',
    licenseName: 'CC BY-NC 4.0',
    licenseHref: './assets/CC-BY-NC-4.0.txt',
  },
  {
    id: 'font-glitch',
    title: 'Glitch Goblin Display Font',
    filename: 'glitch-goblin.regular.ttf',
    href: './fonts/glitch-goblin.regular.ttf',
    format: 'TTF + OFL.txt',
    dimensions: 'TrueType Font',
    sizeLabel: '41 KB ZIP',
    kind: 'font',
    bundleFilename: 'glitch-goblin-1.10-ofl.zip',
    licenseName: 'SIL OFL-1.1',
    licenseHref: './fonts/OFL.txt',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    index: '01',
    question: 'Does any 0xconfused.com tool track users or store PII?',
    answer:
      'No. All properties operate without analytics beacons, tracking cookies, or third-party telemetry scripts. Processing stays client-side in your browser session or queries public protocol endpoints directly without retaining PII. However, requests sent to free third-party APIs, public CORS proxies, or external lookup services rely on infrastructure outside the control of 0xconfused.com applications, and their data handling or logging policies are governed by those external providers.',
  },
  {
    index: '02',
    question: 'Why is ./crawler only returning one result?',
    answer:
      'Browsers enforce Cross-Origin Resource Sharing (CORS): unless the target server sends Access-Control-Allow-Origin headers permitting crawler.0xconfused.com, the browser blocks reading the page body, so ./crawler cannot parse links and stops after the initial target entry. In Recon Parameters, No Proxy (Direct) works only on CORS-enabled or same-origin targets; Public Proxy routes requests through CORS relays (such as cors.dev, corsproxy.io, or codetabs) that inject the response header though they may face rate limits; and Custom Proxy sends fetches through your own proxy endpoint to bypass CORS without shared public limits.',
  },
  {
    index: '03',
    question: 'Why is my output file from ./jekyll not running the JavaScript?',
    answer:
      'Execution depends heavily on how and where the HTML output is opened. Opening a file directly over file:// enforces opaque origin rules that block ES modules, fetch calls, storage APIs, and cross-origin canvas reads; serving over http:// or https:// is often required. Host environments can also block scripts via Content Security Policy (CSP script-src/nonces), <iframe sandbox> restrictions, or previewers/viewers that strip inline <script> tags and event handlers (such as image onerror triggers). Check the browser DevTools console for CSP, CORS, or syntax errors, verify JS execution is enabled in the viewer, and confirm the target HTML includes the expected DOM hooks before delivery.',
  },
  {
    index: '04',
    question: 'Can I play ./go online?',
    answer: 'No.',
  },
  {
    index: '05',
    question: 'How are the applications licensed and hosted?',
    answer:
      'All 0xCONFUSED web properties are released under AGPL-3.0-or-later and deploy as static builds.',
  },
];

export type ResourceCategory =
  | 'Web & Payloads'
  | 'Detection & Recon'
  | 'x86 & Shellcode'
  | 'Hardware & Embedded'
  | 'Utilities';

export interface SuggestedResource {
  index: string;
  title: string;
  domain: string;
  url: string;
  category: ResourceCategory;
  note: string;
  tags: [string, string, string];
}

export const SUGGESTED_RESOURCES: SuggestedResource[] = [
  {
    index: '01',
    title: '0xsyr0/OSCP Reference',
    domain: 'github.com',
    url: 'https://github.com/0xsyr0/OSCP',
    category: 'Web & Payloads',
    note: 'Field notes covering enumeration, exploitation commands, privilege escalation, and triage checklists.',
    tags: [
      'Service Enumeration Cheatsheets',
      'Privilege Escalation Vectors',
      'Lateral Movement Commands',
    ],
  },
  {
    index: '02',
    title: 'CTF Wiki: Python Sandbox Escape',
    domain: 'github.com',
    url: 'https://github.com/mahaloz/ctf-wiki-en/blob/master/docs/pwn/linux/sandbox/python-sandbox-escape.md',
    category: 'Web & Payloads',
    note: 'Reference techniques for escaping restricted Python execution environments and AST jails.',
    tags: [
      'AST & Builtins Bypass',
      'Object Subclass Traversal',
      'Restricted Shell Escapes',
    ],
  },
  {
    index: '03',
    title: 'PayloadsAllTheThings: XSS Injection',
    domain: 'github.com',
    url: 'https://github.com/swisskyrepo/PayloadsAllTheThings/blob/master/XSS%20Injection/README.md',
    category: 'Web & Payloads',
    note: 'Curated XSS vectors, DOM sinks, polyglots, and filter bypass methodologies.',
    tags: [
      'DOM Sink Polyglots',
      'WAF Filter Bypasses',
      'Context-Aware Vectors',
    ],
  },
  {
    index: '04',
    title: 'CIRCL Hashlookup',
    domain: 'hashlookup.circl.lu',
    url: 'https://hashlookup.circl.lu/',
    category: 'Detection & Recon',
    note: 'Public MD5, SHA-1, and SHA-256 lookup service for known software files, NSRL datasets, and forensic triage.',
    tags: [
      'MD5 / SHA-1 / SHA-256 Lookup',
      'NSRL Software Datasets',
      'Known-Good File Triage',
    ],
  },
  {
    index: '05',
    title: 'Hurricane Electric BGP Toolkit',
    domain: 'bgp.he.net',
    url: 'https://bgp.he.net/',
    category: 'Detection & Recon',
    note: 'BGP prefix, ASN peering, route origin, and network allocation lookup toolkit.',
    tags: [
      'ASN & Prefix Routing',
      'Peering & RIR Lookup',
      'Reverse DNS & Whois',
    ],
  },
  {
    index: '06',
    title: 'LOLBAS Project',
    domain: 'lolbas-project.github.io',
    url: 'https://lolbas-project.github.io/',
    category: 'Detection & Recon',
    note: 'Index of native Windows Living Off The Land binaries, scripts, and libraries for detection engineering.',
    tags: [
      'Windows Signed Binaries',
      'Download & Execution Paths',
      'Sigma & ATT&CK Mappings',
    ],
  },
  {
    index: '07',
    title: 'Lookyloo',
    domain: 'lookyloo.circl.lu',
    url: 'https://lookyloo.circl.lu/',
    category: 'Detection & Recon',
    note: 'CIRCL web capture interface mapping page redirect trees, third-party resource loads, and DOM relationships.',
    tags: [
      'HTTP Redirect Trees',
      'DOM & HAR Capture',
      'Third-Party Asset Graph',
    ],
  },
  {
    index: '08',
    title: 'Unprotect Project',
    domain: 'unprotect.it',
    url: 'https://unprotect.it/',
    category: 'Detection & Recon',
    note: 'Malware evasion database cataloging anti-analysis techniques, detection strategies, and YARA rules.',
    tags: [
      'Anti-Debugging & Sandbox',
      'Malware Evasion Taxonomy',
      'Community YARA Rules',
    ],
  },
  {
    index: '09',
    title: 'urlDNA',
    domain: 'urldna.io',
    url: 'https://urldna.io/',
    category: 'Detection & Recon',
    note: 'URL and webpage threat analysis platform inspecting screenshots, DOM artifacts, redirects, and phishing indicators.',
    tags: [
      'Phishing & Brand Impersonation',
      'Live DOM & Screenshot Scan',
      'Redirect & Certificate Trace',
    ],
  },
  {
    index: '10',
    title: 'YARA: Writing YARA Rules',
    domain: 'yara.readthedocs.io',
    url: 'https://yara.readthedocs.io/en/stable/writingrules.html',
    category: 'Detection & Recon',
    note: 'Official documentation for writing hex, text, regex, and condition-based YARA detections.',
    tags: [
      'Hex & Wildcard Patterns',
      'Regex & String Modifiers',
      'Boolean Condition Logic',
    ],
  },
  {
    index: '11',
    title: 'YaraDbg',
    domain: 'yaradbg.dev',
    url: 'https://yaradbg.dev/',
    category: 'Detection & Recon',
    note: 'Web-based YARA rule debugger for root-cause expression evaluation, matched-string inspection, and local file analysis.',
    tags: [
      'Rule Match Root-Cause Analysis',
      'Condition & Expression Tracing',
      'Interactive YARA Intellisense',
    ],
  },
  {
    index: '12',
    title: 'SkullSecurity: x86 Registers',
    domain: 'skullsecurity.org',
    url: 'https://www.skullsecurity.org/wiki/Registers',
    category: 'x86 & Shellcode',
    note: 'Concise reference covering x86 general-purpose, segment, instruction pointer, and flag registers.',
    tags: [
      'General-Purpose Registers',
      'Segment & EFLAGS Bits',
      'EIP / ESP Stack Pointers',
    ],
  },
  {
    index: '13',
    title: 'Windows Shellcoding - Part 1',
    domain: 'cocomelonc.github.io',
    url: 'https://cocomelonc.github.io/tutorial/2021/10/27/windows-shellcoding-1.html',
    category: 'x86 & Shellcode',
    note: 'Practical tutorial covering Windows shellcode construction, assembly, and payload execution.',
    tags: [
      'Win32 Assembly Basics',
      'Payload Stub Extraction',
      'Null-Free Byte Encoding',
    ],
  },
  {
    index: '14',
    title: 'Writing Windows Shellcode',
    domain: 'idafchev.github.io',
    url: 'https://idafchev.github.io/exploit/2017/09/26/writing_windows_shellcode.html',
    category: 'x86 & Shellcode',
    note: 'Walkthrough of position-independent Windows shellcode and PEB export resolution.',
    tags: [
      'PEB & LDR Module Walk',
      'Export Table API Hashing',
      'Position-Independent Code',
    ],
  },
  {
    index: '15',
    title: 'x86 Opcode & Instruction Reference',
    domain: 'ref.x86asm.net',
    url: 'http://ref.x86asm.net/coder32.html',
    category: 'x86 & Shellcode',
    note: '32-bit x86 opcode map, ModR/M encoding tables, and instruction operand specifications.',
    tags: [
      '32-Bit Opcode Matrix',
      'ModR/M & SIB Encoding',
      'Instruction Operand Maps',
    ],
  },
  {
    index: '16',
    title: 'LookSei Labs Blog',
    domain: 'blog.looksei.com',
    url: 'https://blog.looksei.com/',
    category: 'Hardware & Embedded',
    note: 'Hardware teardowns, wireless component analysis, and FCC regulatory filing breakdowns for consumer electronics.',
    tags: [
      'FCC Internal Photo Teardowns',
      'RF & Wireless SoC Analysis',
      'Consumer Hardware Schematics',
    ],
  },
  {
    index: '17',
    title: 'Microcorruption',
    domain: 'microcorruption.com',
    url: 'https://microcorruption.com/',
    category: 'Hardware & Embedded',
    note: 'Embedded security CTF featuring MSP430 assembly debugging, reverse engineering, and memory corruption challenges.',
    tags: [
      'MSP430 Disassembly',
      'Live Debugger & Memory',
      'Embedded Overflow Puzzles',
    ],
  },
  {
    index: '18',
    title: 'PCB ReTrace Studio',
    domain: 'pcb.etaras.com',
    url: 'https://pcb.etaras.com/studio.html',
    category: 'Hardware & Embedded',
    note: 'Local-first browser workspace for PCB layer alignment, net tracing, visual BOM mapping, and KiCad schematic export.',
    tags: [
      'Copper Layer Alignment',
      'Interactive Net Tracing',
      'Visual BOM & KiCad Export',
    ],
  },
  {
    index: '19',
    title: 'Edge Tools',
    domain: 'app.edgetools.io',
    url: 'https://app.edgetools.io/',
    category: 'Utilities',
    note: 'Client-side browser suite of developer and network utilities including a cURL playground, remote module imports, and CORS relay support.',
    tags: [
      'In-Browser cURL Playground',
      'CORS Relay Bridge Extension',
      'Client-Side File & Module Tools',
    ],
  },
  {
    index: '20',
    title: 'Free Public APIs',
    domain: 'free-apis.github.io',
    url: 'https://free-apis.github.io/#/browse',
    category: 'Utilities',
    note: 'Browseable catalog of free public APIs organized by category, authentication requirements, and CORS support.',
    tags: [
      'Auth & CORS Filtering',
      'HTTPS Endpoint Directory',
      'Category-Indexed Specs',
    ],
  },
  {
    index: '21',
    title: 'GCHQ CyberChef',
    domain: 'gchq.github.io',
    url: 'https://gchq.github.io/CyberChef/',
    category: 'Utilities',
    note: 'Client-side data transformation workbench for decoding, XOR, compression, and hex triage.',
    tags: [
      'Multi-Layer Decoding',
      'Data Formatting & Parsing',
      'Pipeline Data Modification',
    ],
  },
  {
    index: '22',
    title: 'OffsecKit Tools',
    domain: 'offseckit.com',
    url: 'https://offseckit.com/tools',
    category: 'Utilities',
    note: 'Collection of offensive security utilities for encoding, payload formatting, parsing, and triage workflows.',
    tags: [
      'Payload Encoding Helpers',
      'Hash & String Converters',
      'Triage Utility Suite',
    ],
  },
  {
    index: '23',
    title: 'regex101',
    domain: 'regex101.com',
    url: 'https://regex101.com/',
    category: 'Utilities',
    note: 'Interactive regular expression tester, match debugger, and multi-flavor syntax reference.',
    tags: [
      'Live Capture Group Debugger',
      'Token & Syntax Dictionary',
      'Step-Through Match Profiler',
    ],
  },
  {
    index: '24',
    title: 'webcrack',
    domain: 'webcrack.netlify.app',
    url: 'https://webcrack.netlify.app/',
    category: 'Utilities',
    note: 'JavaScript deobfuscator and AST unbundler for obfuscator.io, webpack, and browserify payloads.',
    tags: [
      'AST Constant Folding',
      'obfuscator.io Unpacking',
      'Webpack Bundle Splitting',
    ],
  },
];

