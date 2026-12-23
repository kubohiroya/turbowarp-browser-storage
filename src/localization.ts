import definitions from './block-definitions.json' with {type: 'json'};

export const uiText = {
  chooseFolder: 'The project asks you to choose a folder for "{name}". It will be able to read and change the files in it.',
  chooseFile: 'The project asks you to choose a file for "{name}".',
  permission: 'The project asks to use "{name}", which you chose before.',
  choose: 'Choose',
  allow: 'Continue',
  cancel: 'Cancel'
} as const;

const uiTextJa: Record<keyof typeof uiText, string> = {
  chooseFolder: '作品が「{name}」に使うフォルダーの選択を求めています。選んだフォルダーの中のファイルを読み書きできるようになります。',
  chooseFile: '作品が「{name}」に使うファイルの選択を求めています。',
  permission: '以前に選んだ「{name}」を、作品が使おうとしています。',
  choose: '選ぶ',
  allow: '続ける',
  cancel: 'キャンセル'
};

const japanese: [string, string][] = [
  [definitions.extensionName, definitions.extensionNameJa],
  ...definitions.sections.map(({text, textJa}): [string, string] => [text, textJa]),
  ...definitions.blocks.map(({text, textJa}): [string, string] => [text, textJa]),
  ...Object.values(definitions.menus).flatMap(({items}) => items.map(({text, textJa}): [string, string] => [text, textJa])),
  ...(Object.keys(uiText) as (keyof typeof uiText)[]).map((key): [string, string] => [uiText[key], uiTextJa[key]])
];

/** TurboWarp looks up a message by its English text with a leading underscore. */
export const hostTranslations = {
  ja: Object.fromEntries(japanese.map(([text, translation]) => [`_${text}`, translation]))
};
