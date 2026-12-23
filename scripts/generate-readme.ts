import {readFile, writeFile} from 'node:fs/promises';

interface Localized {
  text: string;
  textJa: string;
}

interface BlockDefinition extends Localized {
  opcode: string;
  blockType: string;
  section: string;
  description: string;
  descriptionJa: string;
  arguments: Record<string, {type: string; defaultValue: string; menu?: string}>;
}

interface BlockDefinitions {
  sections: (Localized & {id: string})[];
  blocks: BlockDefinition[];
  menus: Record<string, {items: (Localized & {value: string})[]}>;
}

type Language = 'en' | 'ja';

const definitions = JSON.parse(
  await readFile(new URL('../src/block-definitions.json', import.meta.url), 'utf8')
) as BlockDefinitions;

const words = {
  en: {block: 'Block', type: 'Type', description: 'Description'},
  ja: {block: 'ブロック', type: '種類', description: '説明'}
};
const types: Record<string, Record<Language, string>> = {
  COMMAND: {en: 'Command', ja: '命令'},
  REPORTER: {en: 'Reporter', ja: '値'},
  BOOLEAN: {en: 'Boolean', ja: '真偽'}
};

await replaceGenerated('README.md', 'GENERATED BLOCKS', renderMarkdown('en'));
await replaceGenerated('README.ja.md', 'GENERATED BLOCKS', renderMarkdown('ja'));
await replaceGenerated('docs/index.html', 'COMPLETE BLOCK REFERENCE', renderHtml());

async function replaceGenerated(file: string, marker: string, content: string) {
  const url = new URL(`../${file}`, import.meta.url);
  const source = await readFile(url, 'utf8');
  const [start, end] = [`<!-- BEGIN ${marker} -->`, `<!-- END ${marker} -->`];
  const [from, to] = [source.indexOf(start), source.indexOf(end)];
  if (from < 0 || to < from) throw new Error(`${file} does not contain the generated block markers.`);
  await writeFile(url, `${source.slice(0, from)}${start}\n\n${content}\n\n${source.slice(to)}`);
}

function renderMarkdown(language: Language): string {
  const label = words[language];
  return definitions.sections.map(section => [
    `### ${pick(section, language)}`,
    '',
    `| ${label.block} | Opcode | ${label.type} | ${label.description} |`,
    '|---|---|---|---|',
    ...blocksIn(section.id).map(block =>
      `| \`${pick(block, language)}\` | \`${block.opcode}\` | ${types[block.blockType]![language]} | ${description(block, language)} |`)
  ].join('\n')).join('\n\n');
}

function renderHtml(): string {
  const count = definitions.blocks.length;
  const sections = definitions.sections.map(section => [
    `<h3>${escape(section.text)} / <span lang="ja">${escape(section.textJa)}</span></h3>`,
    ...blocksIn(section.id).map(block => [
      `<article class="block-reference-entry" id="block-${block.opcode}">`,
      `<h4><code>${escape(block.text)}</code></h4>`,
      `<p lang="ja"><code>${escape(block.textJa)}</code></p>`,
      `<p>${escape(block.description)}</p>`,
      `<p lang="ja">${escape(block.descriptionJa)}</p>`,
      `<p>${types[block.blockType]!.en} / opcode: <code>${block.opcode}</code> · <a href="#block-${block.opcode}">Permanent link</a></p>`,
      ...(Object.keys(block.arguments).length ? [`<ul>${Object.entries(block.arguments).map(renderArgument).join('')}</ul>`] : []),
      '</article>'
    ].join('\n'))
  ].join('\n'));
  return `<section lang="en" id="extension-block-reference">\n<h2>Block reference (${count} blocks)</h2>\n${sections.join('\n')}\n</section>`;
}

function renderArgument([name, argument]: [string, BlockDefinition['arguments'][string]]): string {
  const choices = argument.menu && definitions.menus[argument.menu]?.items.map(({value}) => `<code>${escape(value)}</code>`).join(', ');
  return `<li><code>${name}</code>: ${choices ? `one of ${choices}` : 'text'}; default <code>${escape(argument.defaultValue)}</code></li>`;
}

function blocksIn(section: string): BlockDefinition[] {
  return definitions.blocks.filter(block => block.section === section);
}

function pick(value: Localized, language: Language): string {
  return language === 'en' ? value.text : value.textJa;
}

function description(block: BlockDefinition, language: Language): string {
  return (language === 'en' ? block.description : block.descriptionJa).replaceAll('|', '\\|');
}

function escape(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
