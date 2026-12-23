import {afterEach, expect, it, vi} from 'vitest';
import definitions from '../src/block-definitions.json';
import {bundleModuleMetadata, createExtension} from '../src/bundle-module.js';
import {hostTranslations} from '../src/localization.js';
import {host} from './helpers/environment.js';

afterEach(() => { vi.unstubAllGlobals(); });

interface Block {opcode?: string; blockType: string; text: string; arguments?: Record<string, {menu?: string; defaultValue: string}>}

it('implements every declared block with matching placeholders and valid menu defaults', () => {
  const extension = createExtension(host().scratch);
  const info = extension.getInfo() as {id: string; blocks: Block[]; menus: Record<string, {items: {value: string}[]}>};
  expect(info.id).toBe(bundleModuleMetadata.id);
  const blocks = info.blocks.filter(block => block.opcode);
  expect(blocks).toHaveLength(definitions.blocks.length);
  for (const block of blocks) {
    expect(extension[block.opcode as keyof typeof extension], block.opcode).toBeTypeOf('function');
    const names = (text: string) => [...text.matchAll(/\[([A-Z]+)\]/gu)].map(match => match[1]).sort();
    expect(names(block.text), block.opcode).toEqual(Object.keys(block.arguments ?? {}).sort());
    for (const argument of Object.values(block.arguments ?? {})) {
      if (argument.menu) expect(info.menus[argument.menu]?.items.map(item => item.value)).toContain(argument.defaultValue);
    }
  }
  for (const {text, textJa} of definitions.blocks) {
    expect([...textJa.matchAll(/\[[A-Z]+\]/gu)].flat().sort()).toEqual([...text.matchAll(/\[[A-Z]+\]/gu)].flat().sort());
  }
});

it('gives the host Japanese text for blocks, labels and menus', () => {
  const setup = vi.fn();
  const {scratch} = host();
  scratch.translate.setup = setup;
  createExtension(scratch);
  expect(setup).toHaveBeenCalledWith(hostTranslations);
  expect(hostTranslations.ja['_list']).toBe('リスト');
});

it('registers once, and refuses to run sandboxed', async () => {
  const {scratch} = host();
  vi.stubGlobal('Scratch', scratch);
  await import('../src/index.js');
  expect(scratch.extensions.register).toHaveBeenCalledOnce();
  vi.resetModules();
  scratch.extensions.unsandboxed = false;
  await expect(import('../src/index.js')).rejects.toThrow(/unsandboxed/u);
});
