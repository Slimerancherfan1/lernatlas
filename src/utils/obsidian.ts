import {
  BookEntry,
  CurveballQuestion,
  TopicProgress,
  TopicRegion,
} from '../types/learning';

export function downloadMarkdownFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.md') ? filename : `${filename}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportTopicToObsidianMarkdown(
  topic: TopicRegion,
  progress: TopicProgress | undefined,
  customCurveballs: CurveballQuestion[],
  allTopics: TopicRegion[]
): string {
  const connectedNames = topic.connections
    .map((id) => allTopics.find((t) => t.id === id))
    .filter((t): t is TopicRegion => Boolean(t))
    .map((t) => `[[Thema ${t.number} - ${t.title}]]`);

  const allBranches = [
    ...topic.boneStructure,
    ...(progress?.personalBranches ?? []),
  ];

  const allCurveballs = [
    ...topic.curveballs,
    ...customCurveballs.filter((c) => c.topicId === topic.id),
  ];

  const lines: string[] = [
    '---',
    `title: "Thema ${topic.number}: ${topic.title}"`,
    `region: "${topic.regionName}"`,
    `subject: "PH NMS Deutsch - Grundlagen Linguistik"`,
    `mastery: ${progress?.mastery ?? 0}`,
    `status: "${progress?.status ?? 'unexplored'}"`,
    `tags: [ph-nms, linguistik, deutsch, lernatlas]`,
    '---',
    '',
    `# Thema ${topic.number}: ${topic.title}`,
    `> **Region:** ${topic.regionName} | **Mastery:** ${progress?.mastery ?? 0}%`,
    '',
    '## Das grosse Ganze (Bone Structure)',
    topic.bigPicture,
    '',
    '### Warum für meinen Unterricht wichtig?',
    topic.whyItMatters,
    '',
  ];

  if (connectedNames.length > 0) {
    lines.push('## Verknüpfungen im Wissensnetz', connectedNames.join(' · '), '');
  }

  lines.push('## Mindmap-Verästelungen (Von aussen nach innen)');
  for (const branch of allBranches) {
    const explored = progress?.exploredBranchIds.includes(branch.id) ? ' [x]' : ' [ ]';
    const starred = progress?.starredBranchIds.includes(branch.id) ? ' ⭐' : '';
    const customTag = branch.isUserAdded ? ' *(Eigener Ast)*' : '';
    lines.push(`###${explored} ${branch.title}${starred}${customTag}`);
    lines.push(`${branch.summary}`);
    lines.push(`- *Warum spannend:* ${branch.curiosityHook}`);
    for (const leaf of branch.children) {
      lines.push(`  - **${leaf.title}:** ${leaf.detail}${leaf.example ? ` *(Bsp.: ${leaf.example})*` : ''}`);
    }
    lines.push('');
  }

  if (topic.lernziele.length > 0) {
    lines.push('## Prüfungs-Lernziele');
    topic.lernziele.forEach((lz, idx) => {
      const done = progress?.completedLernziele.includes(idx) ? 'x' : ' ';
      lines.push(`- [${done}] ${lz}`);
    });
    lines.push('');
  }

  if (progress?.personalNotes?.trim()) {
    lines.push('## Meine persönlichen Notizen', progress.personalNotes.trim(), '');
  }

  if (allCurveballs.length > 0) {
    lines.push('## Curveball-Prüfungsfragen');
    allCurveballs.forEach((cb, i) => {
      lines.push(`### Curveball ${i + 1}: ${cb.question}`);
      lines.push(`- **Falle / Tipp:** ${cb.trapHint}`);
      lines.push(`- **Musterlösung:** ${cb.idealAnswer}`);
      lines.push('');
    });
  }

  return lines.join('\n');
}

export function exportBookToObsidianMarkdown(book: BookEntry): string {
  const lines: string[] = [
    '---',
    `title: "${book.title}"`,
    `author: "${book.author}"`,
    `category: "${book.category}"`,
    `tags: [${['buch', ...book.tags].join(', ')}]`,
    '---',
    '',
    `# ${book.title}`,
    `*von ${book.author}*`,
    '',
    '## Das grosse Ganze (Kernaussage)',
    book.bigPicture,
    '',
    '## Wichtige Facts & Erkenntnisse',
    ...book.facts.map(
      (f) => `- [${f.mastered ? 'x' : ' '}] **${f.text}** — *Relevanz:* ${f.whyItMatters}`
    ),
    '',
  ];

  if (book.curveballs.length > 0) {
    lines.push('## Wissensfragen / Curveballs');
    book.curveballs.forEach((cb, idx) => {
      lines.push(`${idx + 1}. **${cb.question}**`);
      lines.push(`   - Antwort: ${cb.idealAnswer}`);
    });
  }

  return lines.join('\n');
}

export function parseObsidianMarkdown(
  filename: string,
  rawContent: string
): {
  title: string;
  author: string;
  bigPicture: string;
  facts: { text: string; whyItMatters: string }[];
  tags: string[];
} {
  let content = rawContent.replace(/\r\n/g, '\n').trim();
  let title = filename.replace(/\.md$/i, '');
  let author = 'Eigene Obsidian-Notiz';
  const tags: string[] = ['obsidian'];

  // Strip YAML frontmatter if present
  if (content.startsWith('---')) {
    const endIdx = content.indexOf('\n---', 3);
    if (endIdx !== -1) {
      const fm = content.slice(3, endIdx);
      const titleMatch = fm.match(/^title:\s*["']?(.+?)["']?$/m);
      const authorMatch = fm.match(/^author:\s*["']?(.+?)["']?$/m);
      if (titleMatch) title = titleMatch[1].trim();
      if (authorMatch) author = authorMatch[1].trim();
      content = content.slice(endIdx + 4).trim();
    }
  }

  const h1Match = content.match(/^#\s+(.+)$/m);
  if (h1Match && title === filename.replace(/\.md$/i, '')) {
    title = h1Match[1].trim();
  }

  const lines = content.split('\n');
  const bullets: string[] = [];
  const paragraphs: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (/^[-*]\s+(\[[ xX]\]\s+)?/.test(trimmed)) {
      bullets.push(trimmed.replace(/^[-*]\s+(\[[ xX]\]\s+)?/, '').replace(/\*\*/g, ''));
    } else if (!trimmed.startsWith('>')) {
      paragraphs.push(trimmed);
    }
  }

  const bigPicture =
    paragraphs.slice(0, 3).join(' ').slice(0, 420) ||
    `Importierte Obsidian-Notiz „${title}“ mit ${bullets.length} erfassten Kernpunkten.`;

  const facts = bullets.slice(0, 15).map((b) => ({
    text: b,
    whyItMatters: 'Aus deinen Obsidian-Notizen übernommen',
  }));

  return { title, author, bigPicture, facts, tags };
}
