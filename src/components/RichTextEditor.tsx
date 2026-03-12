"use client"

import dynamic from "next/dynamic"
import "react-quill-new/dist/quill.snow.css"
import "katex/dist/katex.min.css"
import { forwardRef, useEffect, useRef } from "react"
import katex from "katex"

const ReactQuill = dynamic(
  async () => {
    const { default: RQ, Quill } = await import("react-quill-new")

    if (typeof window !== 'undefined') {
        (window as any).Quill = Quill
        try {
            const Parchment = Quill.import('parchment')
            if (Parchment) {
                // Bridge Attributor for legacy modules
                const getAttr = (path: string) => (Quill as any).imports?.[path];
                const Style = getAttr('attributors/style') || getAttr('attributor/style');
                const Class = getAttr('attributors/class') || getAttr('attributor/class');
                const Store = getAttr('attributors/store') || getAttr('attributor/store');
                
                const Attributor = { Style, Class, Store };
                (Parchment as any).Attributor = Attributor;
                (Quill as any).Attributor = Attributor;
                (window as any).Parchment = Parchment;
                (Quill as any).Parchment = Parchment;
            }
        } catch (e) {}
    }

    try {
        if (!Quill.imports['modules/imageResize']) {
            const { default: ImageResize } = await import("quill-image-resize-module-react")
            Quill.register("modules/imageResize", ImageResize)
        }
    } catch (e) {}

    return ({ forwardedRef, ...props }: any) => <RQ ref={forwardedRef} {...props} />
  },
  { ssr: false }
)

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export const RichTextEditor = forwardRef<any, RichTextEditorProps>(
  ({ value, onChange, placeholder, className }, ref) => {
    const quillRef = useRef<any>(null)

    useEffect(() => {
      if (typeof window !== 'undefined') (window as any).katex = katex
      if (typeof ref === 'function') ref(quillRef.current)
      else if (ref) (ref as any).current = quillRef.current
    }, [ref])

    useEffect(() => {
      const handlePaste = (e: ClipboardEvent) => {
        const clipboardData = e.clipboardData;
        if (!clipboardData) return;
        const items = clipboardData.items;
        
        let q: any;
        try { q = quillRef.current?.editor || quillRef.current?.getEditor?.(); } catch(err) { return; }
        if (!q) return;

        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf("image") !== -1) {
            const file = items[i].getAsFile();
            if (file) {
              e.preventDefault();
              const reader = new FileReader();
              reader.onload = (event: any) => {
                const base64 = event.target.result;
                const range = q.getSelection(true);
                q.insertEmbed(range.index, "image", base64, "user");
                q.setSelection(range.index + 1);
              };
              reader.readAsDataURL(file);
            }
          }
        }
      };

      let timer: any;
      const attach = () => {
        if (!quillRef.current) return false;
        try {
          const q = quillRef.current.editor || (typeof quillRef.current.getEditor === 'function' && quillRef.current.getEditor());
          if (q && q.root) {
            q.root.addEventListener('paste', handlePaste);
            return true;
          }
        } catch (e) {}
        return false;
      };

      if (!attach()) {
        timer = setInterval(() => { if (attach()) clearInterval(timer); }, 100);
      }

      return () => {
        if (timer) clearInterval(timer);
        try {
          const q = quillRef.current?.editor || quillRef.current?.getEditor?.();
          if (q && q.root) q.root.removeEventListener('paste', handlePaste);
        } catch (e) {}
      };
    }, []);

    const modules = {
      toolbar: [
        [{ header: [1, 2, 3, false] }],
        ["bold", "italic", "underline", "strike"],
        [{ script: "sub" }, { script: "super" }],
        [{ color: [] }, { background: [] }],
        [{ list: "ordered" }, { list: "bullet" }],
        [{ direction: "rtl" }, { align: [] }],
        ["link", "image", "video", "formula"],
        ["blockquote", "code-block"],
        ["clean"],
      ],
      imageResize: {
        modules: ["Resize", "DisplaySize", "Toolbar"],
      },
      clipboard: {
        matchVisual: false,
      }
    }

    const formats = [
      "header",
      "bold", "italic", "underline", "strike",
      "color", "background",
      "script",
      "list", "align",
      "link", "image", "video", "formula",
      "blockquote", "code-block",
    ]

    return (
      <div className={className}>
        <ReactQuill
          forwardedRef={quillRef}
          theme="snow"
          value={value}
          onChange={onChange}
          modules={modules}
          formats={formats}
          placeholder={placeholder}
          className="bg-white rounded-[1.5rem] min-h-[220px] relative"
        />
        <style jsx global>{`
          .ql-toolbar.ql-snow {
            border-top-left-radius: 1.5rem;
            border-top-right-radius: 1.5rem;
            border-color: #f1f5f9 !important;
            background: #f8fafc;
            padding: 8px 12px;
            border-bottom: 1px solid #f1f5f9;
            display: flex;
            flex-wrap: wrap;
            gap: 2px;
          }
          .ql-toolbar.ql-snow .ql-formats {
            margin-right: 8px !important;
          }
          .ql-container.ql-snow {
            border-bottom-left-radius: 1.5rem;
            border-bottom-right-radius: 1.5rem;
            border-color: #f1f5f9 !important;
            min-height: 180px;
            background: white;
          }
          .ql-editor {
            min-height: 180px;
            font-size: 0.95rem;
            padding: 1rem;
            line-height: 1.6;
            color: #1e293b;
            text-align: initial;
          }
          .ql-editor[dir="rtl"] {
            text-align: right;
          }
          .ql-editor img {
            max-width: 100%;
            height: auto;
            border-radius: 1rem;
            margin: 1rem 0;
            display: inline-block;
            box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
            cursor: pointer;
          }
          .ql-editor.ql-blank::before {
            color: #94a3b8;
            font-style: normal;
            left: 1rem;
            font-size: 0.9rem;
          }
          .ql-editor sub {
            vertical-align: sub;
            font-size: smaller;
          }
          .ql-editor sup {
            vertical-align: super;
            font-size: smaller;
          }
          .ql-snow .ql-tooltip {
            border-radius: 1rem !important;
            border: 1px solid #e2e8f0 !important;
            box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1) !important;
            padding: 8px 12px !important;
            background: white !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            z-index: 1000 !important;
          }
          .ql-snow .ql-tooltip input {
            border-radius: 0.5rem !important;
            border: 1px solid #cbd5e1 !important;
            padding: 4px 8px !important;
            margin-right: 8px !important;
          }
          .ql-snow .ql-tooltip a.ql-action::after {
            content: 'Simpan';
            font-weight: bold;
            color: #6366f1;
          }
          .ql-snow .ql-tooltip a.ql-action {
            font-size: 0; /* Hide default 'Save' */
          }
          .ql-snow .ql-picker.ql-header { width: 80px; }
          .ql-snow .ql-picker.ql-font { width: 80px; }
          
          /* Image Resize Handles Styling */
          .quill-image-resize-module-react__resizer {
            border: 2px solid #6366f1 !important;
            z-index: 100;
          }
          .quill-image-resize-module-react__handle {
            background-color: #6366f1 !important;
            border: 1px solid white !important;
            border-radius: 4px !important;
            width: 10px !important;
            height: 10px !important;
          }

          /* General Preview Styles */
          .ql-preview {
            word-break: break-word;
            overflow-wrap: break-word;
          }
          .ql-preview img {
            max-width: 100% !important;
            height: auto !important;
          }
          .ql-preview iframe {
            max-width: 100% !important;
          }
          .ql-preview p {
            margin-bottom: 0.5rem;
          }
          .ql-preview[dir="rtl"] {
            text-align: right;
          }
          .katex-display {
            margin: 0.5em 0;
            overflow-x: auto;
            overflow-y: hidden;
            padding: 0.5em 0;
          }
        `}</style>
      </div>
    )
  }
)

RichTextEditor.displayName = "RichTextEditor"
