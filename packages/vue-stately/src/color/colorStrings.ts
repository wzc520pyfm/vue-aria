/*
 * Color strings copied from the official pin
 * (adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc,
 * packages/react-stately/intl/color/*.json). Internal — the global
 * dictionary for `@react-stately/color` is not publicly exported.
 */

import type {LocalizedStrings} from '@internationalized/string'

/**
 * Compile the raw ICU message strings at module load. The official packages
 * ship these via `@internationalized/string-compiler` at publish time; the raw
 * committed JSON keeps `{placeholder}` templates, so we wrap any message that
 * contains a placeholder in a compiled `(variables) => string` function here.
 */
function isLocalizedString(value: unknown): value is (variables: any) => string {
  return typeof value === 'function'
}

function compileMessage(message: unknown): any {
  if (typeof message !== 'string' || !message.includes('{')) {
    return message
  }
  return (variables?: Record<string, string | number | boolean>) =>
    message.replace(/\{(\w+)\}/g, (match, key) =>
      variables?.[key] != null ? String(variables[key]) : match,
    )
}

function compileStrings(
  strings: Record<string, Record<string, unknown>>,
): Record<string, Record<string, any>> {
  const out: Record<string, Record<string, any>> = {}
  for (const locale of Object.keys(strings)) {
    const entry = strings[locale]
    const compiled: Record<string, any> = {}
    for (const key of Object.keys(entry)) {
      compiled[key] = compileMessage(entry[key])
    }
    out[locale] = compiled
  }
  return out
}
import arAE from '../../intl/color/ar-AE.json'
import bgBG from '../../intl/color/bg-BG.json'
import csCZ from '../../intl/color/cs-CZ.json'
import daDK from '../../intl/color/da-DK.json'
import deDE from '../../intl/color/de-DE.json'
import elGR from '../../intl/color/el-GR.json'
import enUS from '../../intl/color/en-US.json'
import esES from '../../intl/color/es-ES.json'
import etEE from '../../intl/color/et-EE.json'
import fiFI from '../../intl/color/fi-FI.json'
import frFR from '../../intl/color/fr-FR.json'
import heIL from '../../intl/color/he-IL.json'
import hrHR from '../../intl/color/hr-HR.json'
import huHU from '../../intl/color/hu-HU.json'
import itIT from '../../intl/color/it-IT.json'
import jaJP from '../../intl/color/ja-JP.json'
import koKR from '../../intl/color/ko-KR.json'
import ltLT from '../../intl/color/lt-LT.json'
import lvLV from '../../intl/color/lv-LV.json'
import nbNO from '../../intl/color/nb-NO.json'
import nlNL from '../../intl/color/nl-NL.json'
import plPL from '../../intl/color/pl-PL.json'
import ptBR from '../../intl/color/pt-BR.json'
import ptPT from '../../intl/color/pt-PT.json'
import roRO from '../../intl/color/ro-RO.json'
import ruRU from '../../intl/color/ru-RU.json'
import skSK from '../../intl/color/sk-SK.json'
import slSI from '../../intl/color/sl-SI.json'
import srSP from '../../intl/color/sr-SP.json'
import svSE from '../../intl/color/sv-SE.json'
import trTR from '../../intl/color/tr-TR.json'
import ukUA from '../../intl/color/uk-UA.json'
import zhCN from '../../intl/color/zh-CN.json'
import zhTW from '../../intl/color/zh-TW.json'

const colorStrings: LocalizedStrings<string, any> = compileStrings({
  'ar-AE': arAE,
  'bg-BG': bgBG,
  'cs-CZ': csCZ,
  'da-DK': daDK,
  'de-DE': deDE,
  'el-GR': elGR,
  'en-US': enUS,
  'es-ES': esES,
  'et-EE': etEE,
  'fi-FI': fiFI,
  'fr-FR': frFR,
  'he-IL': heIL,
  'hr-HR': hrHR,
  'hu-HU': huHU,
  'it-IT': itIT,
  'ja-JP': jaJP,
  'ko-KR': koKR,
  'lt-LT': ltLT,
  'lv-LV': lvLV,
  'nb-NO': nbNO,
  'nl-NL': nlNL,
  'pl-PL': plPL,
  'pt-BR': ptBR,
  'pt-PT': ptPT,
  'ro-RO': roRO,
  'ru-RU': ruRU,
  'sk-SK': skSK,
  'sl-SI': slSI,
  'sr-SP': srSP,
  'sv-SE': svSE,
  'tr-TR': trTR,
  'uk-UA': ukUA,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
}) as LocalizedStrings<string, any>

export default colorStrings
export {colorStrings}
