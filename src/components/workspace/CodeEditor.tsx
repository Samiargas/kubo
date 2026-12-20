"use client";

import { undo } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { rust } from "@codemirror/lang-rust";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView, type ViewUpdate } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import CodeMirror, { type ReactCodeMirrorRef } from "@uiw/react-codemirror";
import {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";
import type { FontSizePreference, Locale } from "@/lib/contracts";

export interface CodeEditorHandle {
  insertText: (text: string) => void;
  insertPair: (open: string, close: string) => void;
  insertIndent: (spaces?: number) => void;
  undoChange: () => void;
  focusEditor: () => void;
}

export interface CodeEditorProps {
  value: string;
  language: string;
  fontSize: FontSizePreference;
  locale: Locale;
  readOnly?: boolean;
  editorRef?: React.Ref<CodeEditorHandle>;
  onChange: (nextCode: string, cursorOffset?: number) => void;
}

const FONT_SIZE_PX: Record<FontSizePreference, string> = {
  sm: "13px",
  md: "14px",
  lg: "16px",
  xl: "18px",
};

const codeLearnHighlightStyle = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.moduleKeyword], color: "var(--syntax-keyword)", fontWeight: "600" },
  { tag: [t.string, t.special(t.string), t.regexp], color: "var(--syntax-string)" },
  { tag: [t.number, t.bool, t.null, t.atom], color: "var(--syntax-number)" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "var(--syntax-comment)", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "var(--syntax-function)" },
  { tag: [t.typeName, t.className, t.macroName], color: "var(--syntax-type)" },
  { tag: [t.operator, t.punctuation, t.bracket], color: "var(--syntax-operator)" },
  { tag: [t.variableName, t.propertyName], color: "var(--syntax-variable)" },
]);

function buildCssVarEditorTheme(fontSizePx: string): Extension {
  return EditorView.theme({
    "&": {
      backgroundColor: "var(--code-bg)",
      color: "var(--text-primary)",
      fontSize: fontSizePx,
      height: "100%",
    },
    ".cm-content": {
      caretColor: "var(--code-cursor)",
      padding: "10px 0",
      lineHeight: "1.6",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "var(--code-cursor)",
      borderLeftWidth: "2px",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": {
      backgroundColor: "var(--code-selection)",
    },
    ".cm-gutters": {
      backgroundColor: "var(--code-gutter-bg)",
      color: "var(--code-gutter-text)",
      borderRight: "1px solid var(--border-subtle)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "var(--code-active-line)",
      color: "var(--text-primary)",
      fontWeight: "600",
    },
    ".cm-activeLine": {
      backgroundColor: "var(--code-active-line)",
    },
    ".cm-matchingBracket": {
      backgroundColor: "var(--code-selection)",
      outline: "1px solid var(--accent)",
    },
    ".cm-tooltip": {
      backgroundColor: "var(--bg-surface)",
      border: "1px solid var(--border-subtle)",
      color: "var(--text-primary)",
    },
  });
}

function getLanguageExtension(language: string): Extension[] {
  switch (language) {
    case "javascript":
      return [javascript({ jsx: false, typescript: false })];
    case "python":
      return [python()];
    case "rust":
      return [rust()];
    default:
      return [];
  }
}

function getTabSizeForLanguage(language: string): number {
  switch (language) {
    case "python":
    case "rust":
    case "java":
    case "csharp":
    case "go":
    case "c":
    case "cpp":
    case "php":
      return 4;
    default:
      return 2;
  }
}

export const CodeEditor = forwardRef<CodeEditorHandle, CodeEditorProps>(
  function CodeEditor(
    { value, language, fontSize, locale, readOnly = false, editorRef, onChange },
    ref,
  ) {
    const cmRef = useRef<ReactCodeMirrorRef>(null);

    const buildHandle = (): CodeEditorHandle => ({
      insertText(text: string) {
        const view = cmRef.current?.view;
        if (!view || readOnly) return;
        const { from, to } = view.state.selection.main;
        view.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + text.length },
          scrollIntoView: true,
        });
        view.focus();
      },
      insertPair(open: string, close: string) {
        const view = cmRef.current?.view;
        if (!view || readOnly) return;
        const { from, to } = view.state.selection.main;
        const selected = view.state.sliceDoc(from, to);
        const inserted = `${open}${selected}${close}`;
        const nextCursor = selected
          ? from + inserted.length
          : from + open.length;
        view.dispatch({
          changes: { from, to, insert: inserted },
          selection: { anchor: nextCursor },
          scrollIntoView: true,
        });
        view.focus();
      },
      insertIndent(spaces?: number) {
        const view = cmRef.current?.view;
        if (!view || readOnly) return;
        const indentSize = spaces ?? getTabSizeForLanguage(language);
        const indentStr = " ".repeat(indentSize);
        const { from, to } = view.state.selection.main;
        view.dispatch({
          changes: { from, to, insert: indentStr },
          selection: { anchor: from + indentStr.length },
          scrollIntoView: true,
        });
        view.focus();
      },
      undoChange() {
        const view = cmRef.current?.view;
        if (!view || readOnly) return;
        undo(view);
        view.focus();
      },
      focusEditor() {
        cmRef.current?.view?.focus();
      },
    });

    useImperativeHandle(ref, buildHandle, [language, readOnly]);
    useImperativeHandle(editorRef, buildHandle, [language, readOnly]);

    const extensions = useMemo<Extension[]>(() => {
      const fontSizePx = FONT_SIZE_PX[fontSize];
      return [
        ...getLanguageExtension(language),
        buildCssVarEditorTheme(fontSizePx),
        syntaxHighlighting(codeLearnHighlightStyle),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({
          "aria-label":
            locale === "es"
              ? `Editor de código ${language}`
              : `${language} code editor`,
        }),
      ];
    }, [language, fontSize, locale]);

    const handleChange = (nextValue: string, viewUpdate: ViewUpdate) => {
      const cursorOffset = viewUpdate.state.selection.main.head;
      onChange(nextValue, cursorOffset);
    };

    return (
      <div className="codelearn-cm-wrapper h-full w-full overflow-hidden">
        <CodeMirror
          ref={cmRef}
          value={value}
          height="100%"
          theme="none"
          readOnly={readOnly}
          editable={!readOnly}
          extensions={extensions}
          onChange={handleChange}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            highlightSpecialChars: true,
            history: true,
            foldGutter: false,
            drawSelection: true,
            dropCursor: true,
            allowMultipleSelections: false,
            indentOnInput: true,
            bracketMatching: true,
            closeBrackets: true,
            autocompletion: false,
            rectangularSelection: false,
            crosshairCursor: false,
            highlightActiveLine: true,
            highlightSelectionMatches: true,
            closeBracketsKeymap: true,
            defaultKeymap: true,
            searchKeymap: true,
            historyKeymap: true,
            foldKeymap: false,
            completionKeymap: false,
            lintKeymap: false,
            tabSize: getTabSizeForLanguage(language),
          }}
        />
      </div>
    );
  },
);
