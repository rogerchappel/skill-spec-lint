import { readFileSync } from "node:fs";

export const rules = [
  [
    "trigger",
    "Declare when to use the skill",
    [
      "trigger",
      "when to use",
      "when-to-use"
    ]
  ],
  [
    "inputs",
    "List required inputs or tools",
    [
      "input",
      "inputs"
    ]
  ],
  [
    "side-effects",
    "State side-effect boundaries",
    [
      "side effect",
      "side effects",
      "side-effect",
      "side-effects"
    ]
  ],
  [
    "approval",
    "Describe approval requirements",
    [
      "approval",
      "approvals"
    ]
  ],
  [
    "examples",
    "Include at least one example",
    [
      "example",
      "examples"
    ]
  ],
  [
    "verification",
    "Explain validation or verification",
    [
      "verification",
      "validation"
    ]
  ]
];

function sectionsByHeading(text) {
  const sections = new Map();
  const headingStack = [];
  let fence;
  let inComment = false;
  let htmlBlock;
  let paragraphOpen = false;

  const appendToOpenSections = (line) => {
    for (const { name } of headingStack) {
      sections.get(name).push(line);
    }
  };

  for (const rawLine of String(text || "").split(/\r?\n/)) {
    if (fence) {
      const closingFence = rawLine.match(/^ {0,3}(`+|~+)[ \t]*$/);
      if (
        closingFence
        && closingFence[1][0] === fence.marker
        && closingFence[1].length >= fence.length
      ) {
        fence = undefined;
      } else {
        appendToOpenSections(rawLine);
      }
      continue;
    }

    if (htmlBlock) {
      if (htmlBlock.end === "blank") {
        if (rawLine.trim() === "") {
          htmlBlock = undefined;
          paragraphOpen = false;
        }
      } else if (htmlBlock.end.test(rawLine)) {
        htmlBlock = undefined;
      }
      continue;
    }

    // Indented code blocks are literal content, not headings or section prose.
    // Ignore them before Markdown heading and HTML-block recognition.
    if (/^(?: {4}|\t)/.test(rawLine)) {
      paragraphOpen = false;
      continue;
    }

    const visibility = visibleHtml(rawLine, inComment);
    const line = visibility.line;
    inComment = visibility.inComment;
    const openingFence = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (
      openingFence
      && (openingFence[1][0] !== "`" || !openingFence[2].includes("`"))
    ) {
      fence = {
        marker: openingFence[1][0],
        length: openingFence[1].length,
      };
      paragraphOpen = false;
      continue;
    }

    const openingHtmlBlock = matchHtmlBlockStart(line, !paragraphOpen);
    if (openingHtmlBlock) {
      if (openingHtmlBlock.end === "blank" || !openingHtmlBlock.end.test(line)) {
        htmlBlock = openingHtmlBlock;
      }
      paragraphOpen = false;
      continue;
    }

    const heading = line.match(
      /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+[ \t]*)?$/,
    );
    if (heading) {
      const level = heading[1].length;
      while (
        headingStack.length > 0
        && headingStack.at(-1).level >= level
      ) {
        headingStack.pop();
      }

      if (level >= 2) {
        const name = heading[2].trim().toLowerCase();
        if (!sections.has(name)) {
          sections.set(name, []);
        }
        headingStack.push({ level, name });
      }
      paragraphOpen = false;
    } else {
      appendToOpenSections(line);
      paragraphOpen = line.trim() !== "";
    }
  }

  return sections;
}

const BLOCK_TAGS = [
  "address", "article", "aside", "base", "basefont", "blockquote", "body", "caption", "center",
  "col", "colgroup", "dd", "details", "dialog", "dir", "div", "dl", "dt", "fieldset",
  "figcaption", "figure", "footer", "form", "frame", "frameset", "h1", "h2", "h3", "h4",
  "h5", "h6", "head", "header", "hr", "html", "iframe", "legend", "li", "link", "main",
  "menu", "menuitem", "nav", "noframes", "ol", "optgroup", "option", "p", "param", "search",
  "section", "summary", "table", "tbody", "td", "tfoot", "th", "thead", "title", "tr", "track",
  "ul",
];
const BLOCK_TAG_PATTERN = new RegExp(
  `^ {0,3}</?(?:${BLOCK_TAGS.join("|")})(?:[ \\t]+|/?>|$)`,
  "i",
);
const COMPLETE_TAG_PATTERN = /^ {0,3}<\/?[A-Za-z][A-Za-z0-9-]*(?:[ \t]+[^<>]*)?\/?>[ \t]*$/;

function matchHtmlBlockStart(line, allowTypeSeven = true) {
  const rawTag = line.match(/^ {0,3}<(script|pre|style|textarea)(?:[ \t]+|>|$)/i);
  if (rawTag) return { end: new RegExp(`</${rawTag[1]}[ \\t]*>`, "i") };
  if (/^ {0,3}<\?/.test(line)) return { end: /\?>/ };
  if (/^ {0,3}<![A-Z]/.test(line)) return { end: />/ };
  if (/^ {0,3}<!\[CDATA\[/.test(line)) return { end: /\]\]>/ };
  if (BLOCK_TAG_PATTERN.test(line) || (allowTypeSeven && COMPLETE_TAG_PATTERN.test(line))) {
    return { end: "blank" };
  }
  return undefined;
}

function visibleHtml(line, inComment) {
  let visible = "";
  let remainder = line;

  while (remainder) {
    if (inComment) {
      const end = remainder.indexOf("-->");
      if (end === -1) return { line: visible, inComment };
      inComment = false;
      remainder = remainder.slice(end + 3);
      continue;
    }

    const start = remainder.indexOf("<!--");
    if (start === -1) return { line: visible + remainder, inComment };
    visible += remainder.slice(0, start);
    inComment = true;
    remainder = remainder.slice(start + 4);
  }

  return { line: visible, inComment };
}

function hasMeaningfulContent(lines) {
  return lines
    .filter((line) => !/^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/.test(line))
    .join("\n")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim()
    .length > 0;
}

export function auditText(text, options = {}) {
  const sections = sectionsByHeading(text);
  const findings = rules.map(([id, message, headings]) => {
    const matched = hasMeaningfulContent(headings
      .filter((heading) => sections.has(heading))
      .flatMap((heading) => sections.get(heading)));
    return {
      id,
      message,
      passed: matched,
      severity: matched ? "ok" : "warn",
    };
  });
  const passed = findings.filter((finding) => finding.passed).length;
  const score = Math.round((passed / findings.length) * 100);
  const status = options.threshold === undefined
    ? passed === findings.length
    : score >= options.threshold;
  return {
    tool: "skill-spec-lint",
    score,
    passed,
    total: findings.length,
    status: status ? "pass" : "needs-work",
    findings,
  };
}

export function auditFile(path, options = {}) {
  return auditText(readFileSync(path, "utf8"), options);
}

export function formatMarkdown(result) {
  const lines = [
    "# Skill Spec Lint Report",
    "",
    `Status: ${result.status}`,
    `Score: ${result.score}/100 (${result.passed}/${result.total} checks)`,
    "",
    "## Findings",
  ];
  for (const finding of result.findings) {
    const mark = finding.passed ? "PASS" : "WARN";
    lines.push(`- ${mark} ${finding.id}: ${finding.message}`);
  }
  return lines.join("\n") + "\n";
}
