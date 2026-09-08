"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { GREEK_TRANSLATIONS } from "../../lib/greek-translations.generated";

export type Language = "en" | "el";
const LANGUAGE_KEY = "mitotrace-language";
const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void }>({ language: "en", setLanguage: () => {} });
const originalText = new WeakMap<Text, string>();
const appliedText = new WeakMap<Text, string>();
const originalAttributes = new WeakMap<Element, Map<string, string>>();
const appliedAttributes = new WeakMap<Element, Map<string, string>>();
const translatedAttributes = ["aria-label", "aria-description", "placeholder", "title", "alt"];
const translationFragments = Object.entries(GREEK_TRANSLATIONS)
  .filter(([source]) => source.length >= 8 && !/[{}]|=>|;|document\.|const |--[a-z]|https?:/.test(source))
  .sort(([a], [b]) => b.length - a.length);

export function translateUiText(value: string): string {
  if (value.includes("\n")) return value.split("\n").map(translateUiText).join("\n");
  const leading = value.match(/^\s*/)?.[0] ?? "";
  const trailing = value.match(/\s*$/)?.[0] ?? "";
  const normalized = value.replace(/\s+/g, " ").trim();
  if (!normalized) return value;
  const exact = GREEK_TRANSLATIONS[normalized];
  if (exact) return `${leading}${exact}${trailing}`;
  let translated = normalized;
  const fragments = translationFragments.filter(([source]) => normalized.includes(source));
  for (const [source, target] of fragments) translated = translated.replaceAll(source, target);
  return translated === normalized ? value : `${leading}${translated}${trailing}`;
}

function shouldSkip(element: Element | null) {
  return !element || Boolean(element.closest("script,style,code,pre,[data-no-translate],[contenteditable='true'],input,textarea"));
}

function translateTextNode(node: Text) {
  if (shouldSkip(node.parentElement)) return;
  if (appliedText.get(node) === node.data) return;
  if (appliedText.get(node) !== node.data) originalText.set(node, node.data);
  const source = originalText.get(node) ?? node.data;
  const translated = translateUiText(source);
  if (translated !== node.data) node.data = translated;
  appliedText.set(node, translated);
}

export function translateElement(element: Element) {
  if (shouldSkip(element)) return;
  let originals = originalAttributes.get(element);
  let applied = appliedAttributes.get(element);
  if (!originals) {
    originals = new Map();
    originalAttributes.set(element, originals);
  }
  if (!applied) {
    applied = new Map();
    appliedAttributes.set(element, applied);
  }
  for (const attribute of translatedAttributes) {
    const value = element.getAttribute(attribute);
    if (!value) continue;
    if (applied.get(attribute) === value) continue;
    if (applied.get(attribute) !== value) originals.set(attribute, value);
    const translated = translateUiText(originals.get(attribute)!);
    if (value !== translated) element.setAttribute(attribute, translated);
    applied.set(attribute, translated);
  }
}

function walk(root: Node, translate: boolean) {
  if (root instanceof Text) {
    if (translate) translateTextNode(root);
    else if (originalText.has(root)) root.data = originalText.get(root)!;
    return;
  }
  if (!(root instanceof Element) && !(root instanceof Document)) return;
  if (root instanceof Element) {
    if (shouldSkip(root)) return;
    if (translate) translateElement(root);
    else for (const [attribute, value] of originalAttributes.get(root) ?? []) root.setAttribute(attribute, value);
  }
  root.childNodes.forEach((child) => walk(child, translate));
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  useEffect(() => {
    const saved = window.localStorage.getItem(LANGUAGE_KEY);
    if (saved === "el") setLanguageState("el");
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.language = language;
    walk(document, language === "el");
    if (language !== "el") return;
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData") translateTextNode(mutation.target as Text);
        if (mutation.type === "attributes") translateElement(mutation.target as Element);
        mutation.addedNodes.forEach((node) => walk(node, true));
      }
    });
    observer.observe(document.body, { childList: true, characterData: true, attributes: true, attributeFilter: translatedAttributes, subtree: true });
    return () => observer.disconnect();
  }, [language]);
  const setLanguage = (next: Language) => {
    window.localStorage.setItem(LANGUAGE_KEY, next);
    setLanguageState(next);
  };
  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageSelector() {
  const { language, setLanguage } = useLanguage();
  return (
    <label className="language-selector" data-no-translate>
      <span className="visually-hidden">{language === "el" ? "Γλώσσα" : "Language"}</span>
      <select value={language} onChange={(event) => setLanguage(event.target.value as Language)} aria-label={language === "el" ? "Επιλογή γλώσσας" : "Select language"}>
        <option value="en">English</option>
        <option value="el">Ελληνικά</option>
      </select>
    </label>
  );
}
