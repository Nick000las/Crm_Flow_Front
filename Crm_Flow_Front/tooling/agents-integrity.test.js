/** @file Verifica integridade estrutural de .agents/: links, caminhos, frontmatter, limites e hooks. */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { TOURS } from '../src/lib/tours.js';
import { collectProductionSourceFiles } from './generate-project-index.js';

const ROOT_DIR = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const AGENTS_DIR = path.join(ROOT_DIR, '.agents');
const SKILLS_DIR = path.join(AGENTS_DIR, 'skills');
const PATTERNS_DIR = path.join(AGENTS_DIR, 'patterns');
const PROJECT_INDEX_DIR = path.join(AGENTS_DIR, 'references', 'project-index');
const HOOKS_FILE = path.join(AGENTS_DIR, 'hooks.json');

const LINE_BUDGETS = Object.freeze({
  agentsMd: 80,
  indexMd: 120,
  patternMd: 120,
  skillMd: 180,
});

const LINK_PATTERN = /\[[^\]]+\]\(([^)]+)\)/g;
const REPO_PATH_PATTERN =
  /`((?:src|docs|build|public|tooling)\/[A-Za-z0-9._/-]+|PADRAO_DE_CODIGO\.md)`/g;

function listMarkdownFiles(dir) {
  const results = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      results.push(...listMarkdownFiles(fullPath));
    } else if (entry.name.endsWith('.md')) {
      results.push(fullPath);
    }
  }

  return results.sort();
}

function stripFencedCodeBlocks(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, '');
}

function countLines(filePath) {
  return readFileSync(filePath, 'utf8').split('\n').length;
}

function parseFrontmatter(content) {
  // No Windows, `core.autocrlf` entrega os arquivos com CRLF.
  const match = content.replaceAll('\r\n', '\n').match(/^---\n([\s\S]*?)\n---\n/);

  if (!match) {
    return null;
  }

  const fields = {};

  for (const line of match[1].split('\n')) {
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);

    if (kv) {
      fields[kv[1]] = kv[2].trim();
    }
  }

  return fields;
}

describe('integridade de .agents/', () => {
  const markdownFiles = [...listMarkdownFiles(AGENTS_DIR), path.join(ROOT_DIR, 'CLAUDE.md')];

  it('todos os links Markdown internos apontam para arquivos ou diretórios reais', () => {
    const broken = [];

    for (const filePath of markdownFiles) {
      const content = stripFencedCodeBlocks(readFileSync(filePath, 'utf8'));

      for (const match of content.matchAll(LINK_PATTERN)) {
        const rawTarget = match[1].trim();

        if (
          !rawTarget ||
          rawTarget.startsWith('#') ||
          /^(https?:|mailto:|file:)/i.test(rawTarget)
        ) {
          continue;
        }

        const [targetPath] = rawTarget.split('#');

        if (!targetPath) {
          continue;
        }

        const resolved = path.resolve(path.dirname(filePath), targetPath);

        if (!existsSync(resolved)) {
          broken.push(`${path.relative(ROOT_DIR, filePath)} -> ${rawTarget}`);
        }
      }
    }

    assert.deepEqual(broken, [], `Links quebrados encontrados:\n${broken.join('\n')}`);
  });

  it('caminhos concretos do repositório citados em .agents/ existem no projeto', () => {
    const missing = [];

    for (const filePath of listMarkdownFiles(AGENTS_DIR)) {
      const content = stripFencedCodeBlocks(readFileSync(filePath, 'utf8'));

      for (const match of content.matchAll(REPO_PATH_PATTERN)) {
        const repoPath = match[1];

        if (repoPath.includes('*') || repoPath.includes('<') || repoPath.includes(':')) {
          continue;
        }

        const resolved = path.join(ROOT_DIR, repoPath);

        if (!existsSync(resolved)) {
          missing.push(`${path.relative(ROOT_DIR, filePath)} -> ${repoPath}`);
        }
      }
    }

    assert.deepEqual(missing, [], `Caminhos inexistentes citados:\n${missing.join('\n')}`);
  });

  it('cada skill tem frontmatter válido (name + description) e está registrada em .agents/INDEX.md', () => {
    const indexContent = readFileSync(path.join(AGENTS_DIR, 'INDEX.md'), 'utf8');
    const skillDirs = readdirSync(SKILLS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    assert.ok(skillDirs.length > 0, 'Nenhuma skill encontrada em .agents/skills/');

    for (const dirName of skillDirs) {
      const skillFile = path.join(SKILLS_DIR, dirName, 'SKILL.md');

      assert.ok(existsSync(skillFile), `SKILL.md ausente em .agents/skills/${dirName}`);

      const frontmatter = parseFrontmatter(readFileSync(skillFile, 'utf8'));

      assert.ok(frontmatter, `Frontmatter YAML ausente em ${skillFile}`);
      assert.equal(frontmatter.name, dirName, `name do frontmatter deve corresponder a ${dirName}`);

      assert.ok(
        frontmatter.description?.length >= 20,
        `description curta ou vazia em ${skillFile}`,
      );

      assert.ok(
        indexContent.includes(`skills/${dirName}/SKILL.md`),
        `Skill "${dirName}" não está linkada em .agents/INDEX.md`,
      );
    }
  });

  it('cada design pattern em .agents/patterns/ está listado em .agents/patterns/INDEX.md', () => {
    const patternIndex = readFileSync(path.join(PATTERNS_DIR, 'INDEX.md'), 'utf8');
    const patternFiles = readdirSync(PATTERNS_DIR)
      .filter((name) => name.endsWith('.md') && name !== 'INDEX.md')
      .sort();

    assert.ok(patternFiles.length > 0, 'Nenhum pattern encontrado em .agents/patterns/');

    for (const fileName of patternFiles) {
      assert.ok(
        patternIndex.includes(`(${fileName})`),
        `Pattern "${fileName}" não está listado em .agents/patterns/INDEX.md`,
      );
    }
  });

  it('respeita o orçamento máximo de linhas para evitar retorno ao monolito', () => {
    const overBudget = [];

    const checkBudget = (filePath, maxLines) => {
      const lines = countLines(filePath);

      if (lines > maxLines) {
        overBudget.push(`${path.relative(ROOT_DIR, filePath)} (${lines} > ${maxLines})`);
      }
    };

    checkBudget(path.join(AGENTS_DIR, 'AGENTS.md'), LINE_BUDGETS.agentsMd);
    checkBudget(path.join(AGENTS_DIR, 'INDEX.md'), LINE_BUDGETS.indexMd);

    for (const fileName of readdirSync(PATTERNS_DIR).filter((name) => name.endsWith('.md'))) {
      checkBudget(path.join(PATTERNS_DIR, fileName), LINE_BUDGETS.patternMd);
    }

    for (const entry of readdirSync(SKILLS_DIR, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        checkBudget(path.join(SKILLS_DIR, entry.name, 'SKILL.md'), LINE_BUDGETS.skillMd);
      }
    }

    assert.deepEqual(overBudget, [], `Arquivos acima do limite:\n${overBudget.join('\n')}`);
  });

  it('hooks.json é JSON válido e seus scripts relativos existem em .agents/', () => {
    const hooksConfig = JSON.parse(readFileSync(HOOKS_FILE, 'utf8'));
    const missingScripts = [];

    for (const [hookName, spec] of Object.entries(hooksConfig)) {
      const groups = [
        ...(spec.PreToolUse ?? []).flatMap((group) => group.hooks ?? []),
        ...(spec.PostToolUse ?? []).flatMap((group) => group.hooks ?? []),
        ...(spec.SessionStart ?? []),
        ...(spec.PreInvocation ?? []),
        ...(spec.PostInvocation ?? []),
        ...(spec.Stop ?? []),
      ];

      for (const handler of groups) {
        const match = String(handler.command ?? '').match(/\.\/([^\s"']+)/);

        if (match) {
          const resolved = path.resolve(AGENTS_DIR, match[1]);

          if (!existsSync(resolved)) {
            missingScripts.push(`${hookName} -> ./${match[1]}`);
          }
        }
      }
    }

    assert.deepEqual(
      missingScripts,
      [],
      `Scripts ausentes em hooks.json:\n${missingScripts.join('\n')}`,
    );
  });

  it('project-index cobre 100% dos arquivos de produção em src/ sem entradas obsoletas', () => {
    const sliceFiles = readdirSync(PROJECT_INDEX_DIR)
      .filter((name) => name.endsWith('.md') && name !== 'INDEX.md')
      .sort();

    assert.ok(
      sliceFiles.length > 0,
      'Nenhum slice encontrado em .agents/references/project-index/',
    );

    const indexed = new Set();

    for (const fileName of sliceFiles) {
      const content = readFileSync(path.join(PROJECT_INDEX_DIR, fileName), 'utf8');

      for (const match of content.matchAll(/^- `(src\/[^`]+)` — /gm)) {
        indexed.add(match[1]);
      }
    }

    const actual = new Set(collectProductionSourceFiles(ROOT_DIR));
    const missingFromIndex = [...actual].filter((rel) => !indexed.has(rel));
    const staleInIndex = [...indexed].filter((rel) => !actual.has(rel));

    assert.deepEqual(
      missingFromIndex,
      [],
      `Arquivos ausentes no project-index (rode pnpm index:update):\n${missingFromIndex.join('\n')}`,
    );

    assert.deepEqual(
      staleInIndex,
      [],
      `Arquivos obsoletos no project-index (rode pnpm index:update):\n${staleInIndex.join('\n')}`,
    );
  });

  it('todo seletor data-tour registrado em src/lib/tours.js existe no código-fonte de src/', () => {
    const requiredTours = new Set();

    for (const tour of Object.values(TOURS)) {
      for (const step of tour.steps) {
        if (typeof step.element === 'string') {
          const match = step.element.match(/data-tour="([^"]+)"/);

          if (match) {
            requiredTours.add(match[1]);
          }
        }
      }
    }

    const foundTours = new Set();
    const sourceFiles = collectProductionSourceFiles(ROOT_DIR).filter(
      (rel) => /\.(js|jsx)$/.test(rel) && rel !== 'src/lib/tours.js',
    );

    for (const rel of sourceFiles) {
      const content = readFileSync(path.join(ROOT_DIR, rel), 'utf8');

      for (const match of content.matchAll(
        /data-tour=(?:"([^"]+)"|\{[^}\n]*['"]([a-z0-9-]+)['"][^}\n]*\})/g,
      )) {
        const value = match[1] ?? match[2];

        if (value) {
          foundTours.add(value);
        }
      }
    }

    const missingSelectors = [...requiredTours].filter((id) => !foundTours.has(id)).sort();

    assert.deepEqual(
      missingSelectors,
      [],
      `Seletores data-tour em src/lib/tours.js ausentes no JSX:\n${missingSelectors.join('\n')}`,
    );
  });

  it('nenhum arquivo Markdown em .agents/ fica órfão (todos são alcançáveis por links)', () => {
    const entryPoints = new Set([
      path.join(AGENTS_DIR, 'AGENTS.md'),
      path.join(AGENTS_DIR, 'INDEX.md'),
    ]);
    const referenced = new Set();

    for (const filePath of markdownFiles) {
      const content = stripFencedCodeBlocks(readFileSync(filePath, 'utf8'));

      for (const match of content.matchAll(LINK_PATTERN)) {
        const rawTarget = match[1].trim();

        if (
          !rawTarget ||
          rawTarget.startsWith('#') ||
          /^(https?:|mailto:|file:)/i.test(rawTarget)
        ) {
          continue;
        }

        const [targetPath] = rawTarget.split('#');

        if (!targetPath) {
          continue;
        }

        const resolved = path.resolve(path.dirname(filePath), targetPath);

        if (resolved !== filePath) {
          referenced.add(resolved);
        }
      }
    }

    const orphans = listMarkdownFiles(AGENTS_DIR)
      .filter((filePath) => !entryPoints.has(filePath) && !referenced.has(filePath))
      .map((filePath) => path.relative(ROOT_DIR, filePath));

    assert.deepEqual(orphans, [], `Arquivos órfãos em .agents/:\n${orphans.join('\n')}`);
  });
});
