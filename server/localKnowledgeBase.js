const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const LOCAL_KNOWLEDGE_ROOT = path.join(PROJECT_ROOT, 'details', 'En');
const ALLOWED_LOCAL_KNOWLEDGE_EXTENSIONS = ['.html', '.htm', '.txt', '.md', '.json', '.csv', '.xml', '.yaml', '.yml'];
const MAX_LOCAL_KNOWLEDGE_DOCUMENT_CHARS = 12000;
const MAX_LOCAL_KNOWLEDGE_CHARS = 18000;
const LOCAL_KNOWLEDGE_CACHE = { data: null, loadedAt: 0 };

function stripHtmlToText(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(?:h[1-6]|p|li|div|section|article|tr|blockquote)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeKnowledgeText(text) {
  return String(text || '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function readLocalKnowledgeBase() {
  const now = Date.now();
  if (LOCAL_KNOWLEDGE_CACHE.data && now - LOCAL_KNOWLEDGE_CACHE.loadedAt < 60000) {
    return LOCAL_KNOWLEDGE_CACHE.data;
  }

  const documents = [];

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_LOCAL_KNOWLEDGE_EXTENSIONS.includes(ext)) continue;

      try {
        const raw = fs.readFileSync(fullPath, 'utf8');
        let text = raw;
        if (ext === '.html' || ext === '.htm') {
          text = stripHtmlToText(raw);
        } else if (ext === '.json') {
          text = JSON.stringify(JSON.parse(raw), null, 2);
        }
        text = normalizeKnowledgeText(text);
        if (!text) continue;
        documents.push({
          path: path.relative(PROJECT_ROOT, fullPath).replace(/\\/g, '/'),
          content: text.slice(0, MAX_LOCAL_KNOWLEDGE_DOCUMENT_CHARS),
        });
      } catch (error) {
        console.warn('Skipping local knowledge file:', fullPath, error.message);
      }
    }
  }

  walk(LOCAL_KNOWLEDGE_ROOT);

  const sortedDocs = documents.sort((a, b) => a.path.localeCompare(b.path));
  let combinedText = sortedDocs.map((doc) => `[File: ${doc.path}] ${doc.content}`).join('\n\n');
  if (combinedText.length > MAX_LOCAL_KNOWLEDGE_CHARS) {
    combinedText = combinedText.slice(0, MAX_LOCAL_KNOWLEDGE_CHARS) + '\n...';
  }

  const result = { docs: sortedDocs, text: combinedText };
  LOCAL_KNOWLEDGE_CACHE.data = result;
  LOCAL_KNOWLEDGE_CACHE.loadedAt = now;
  return result;
}

function scoreText(text, terms, exactTerms) {
  const normalizedText = String(text || '').toLowerCase();
  const haystack = normalizedText.replace(/[^a-z0-9\s]/g, ' ');
  const exactMatches = exactTerms.filter((term) => term.includes(' ') && normalizedText.includes(term));
  const words = new Set(haystack.split(/\s+/).filter(Boolean));
  const tokenMatches = terms.filter((term) => words.has(term));
  return exactMatches.length * 4 + tokenMatches.length * 2;
}

function splitKnowledgeSections(content) {
  const sections = String(content || '').split(/(?=^#{1,2}\s+)/m).map((text) => text.trim()).filter(Boolean);
  return sections.length ? sections : [String(content || '').trim()].filter(Boolean);
}

function getRelevantKnowledgeSnippet(query, knowledge = readLocalKnowledgeBase()) {
  const normalizedQuery = String(query || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalizedQuery) return '';

  const terms = normalizedQuery.split(' ').filter((term) => term.length > 2);
  if (!terms.length) return '';
  const exactTerms = Array.from(new Set([normalizedQuery, ...terms]));

  const rankedSections = knowledge.docs.flatMap((doc) => splitKnowledgeSections(doc.content).map((content, index) => ({
      content,
      path: doc.path,
      index,
      score: scoreText(content, terms, exactTerms),
    })))
    .filter((section) => section.score > 0)
    .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path) || a.index - b.index);
  const highestScore = rankedSections[0]?.score || 0;
  const scoredSections = rankedSections
    .filter((section) => section.score >= Math.max(2, highestScore * 0.6))
    .slice(0, 2);

  return scoredSections
    .map((section) => section.content.slice(0, 2400).trim())
    .join('\n\n---\n\n');
}

function searchLocalKnowledge(query) {
  return getRelevantKnowledgeSnippet(query, readLocalKnowledgeBase());
}

module.exports = {
  ALLOWED_LOCAL_KNOWLEDGE_EXTENSIONS,
  LOCAL_KNOWLEDGE_ROOT,
  MAX_LOCAL_KNOWLEDGE_CHARS,
  getRelevantKnowledgeSnippet,
  readLocalKnowledgeBase,
  searchLocalKnowledge,
};
