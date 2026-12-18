"use client";

import * as React from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  CheckSquare,
  ChevronDown,
  Columns2,
  CopyPlus,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image as ImageIcon,
  Images,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Plus,
  Quote,
  Redo2,
  Sparkles,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { sanitizeEmbedUrl, sanitizeHref } from "@/modules/posts/service";
import { MediaPickerModal } from "@/components/media/media-picker-modal";
import {
  CalloutExtension,
  CollapsibleExtension,
  ColumnItemExtension,
  ColumnsExtension,
  ImageGalleryExtension,
  RichImageExtension,
  VideoEmbedExtension,
  type GalleryImageItem,
} from "./extensions";

interface NotionEditorProps {
  initialContent: Record<string, unknown>;
  onChange: (json: Record<string, unknown>) => void;
  placeholder?: string;
}

export function NotionEditor({
  initialContent,
  onChange,
  placeholder = 'Comece a escrever, pressione Ctrl + V para colar prints ou clique em "+ Bloco"...',
}: NotionEditorProps) {
  const [mediaModalOpen, setMediaModalOpen] = React.useState(false);
  const [mediaInsertMode, setMediaInsertMode] = React.useState<
    "images" | "gallery"
  >("images");
  const [blockMenuOpen, setBlockMenuOpen] = React.useState(false);
  const [uploadingPaste, setUploadingPaste] = React.useState(false);
  const galleryPickerCallbackRef = React.useRef<
    ((imgs: GalleryImageItem[]) => void) | null
  >(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
        },
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      RichImageExtension,
      ImageGalleryExtension,
      CalloutExtension,
      CollapsibleExtension,
      ColumnItemExtension,
      ColumnsExtension,
      VideoEmbedExtension,
    ],
    content: initialContent,
    onUpdate({ editor: ed }) {
      onChange(ed.getJSON() as Record<string, unknown>);
    },
    editorProps: {
      attributes: {
        class:
          "clubs-prose min-h-[380px] w-full px-5 py-4 focus:outline-none text-[var(--text-primary)]",
      },
      handlePaste(_view, event) {
        const items = event.clipboardData?.items;
        if (!items) return false;

        const imageFiles: File[] = [];
        for (const item of Array.from(items)) {
          if (item.kind === "file" && item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) imageFiles.push(file);
          }
        }

        if (imageFiles.length === 0) return false;

        event.preventDefault();
        void uploadPastedImages(imageFiles);
        return true;
      },
    },
  });

  async function uploadPastedImages(files: File[]) {
    if (!editor) return;
    setUploadingPaste(true);
    try {
      for (const file of files) {
        const formData = new FormData();
        const ext = file.type.split("/")[1] || "png";
        formData.append(
          "file",
          file,
          file.name || `print-${Date.now()}.${ext}`,
        );
        formData.append("visibility", "public");

        const res = await fetch("/api/media/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok || !data.items?.[0]) {
          toast.error(data.error || "Falha ao colar print.");
          continue;
        }

        const item = data.items[0];
        editor
          .chain()
          .focus()
          .insertContent({
            type: "richImage",
            attrs: {
              mediaId: item.id,
              src: `/api/media/${item.id}/file`,
              width: "100%",
              align: "center",
              alt: item.altText || item.displayName,
              title: item.title || "",
              caption: item.caption || "",
            },
          })
          .run();
        toast.success("Print colado e salvo em resolução original!");
      }
    } finally {
      setUploadingPaste(false);
    }
  }

  // Ouve eventos de "Adicionar imagens" dentro de um bloco ImageGallery e inserção externa (ex.: sidebar da publicação)
  React.useEffect(() => {
    function handleGalleryAdd(event: Event) {
      const custom = event as CustomEvent<{
        onPickMany?: (imgs: GalleryImageItem[]) => void;
        onPick?: (img: GalleryImageItem) => void;
      }>;
      galleryPickerCallbackRef.current = (imgs) => {
        if (custom.detail.onPickMany) {
          custom.detail.onPickMany(imgs);
        } else if (custom.detail.onPick) {
          for (const img of imgs) custom.detail.onPick(img);
        }
      };
      setMediaInsertMode("images");
      setMediaModalOpen(true);
    }

    function handleExternalInsert(event: Event) {
      if (!editor) return;
      const custom = event as CustomEvent<{
        images: GalleryImageItem[];
        asGallery?: boolean;
      }>;
      const imgs = custom.detail?.images || [];
      if (imgs.length === 0) return;

      if (custom.detail.asGallery && imgs.length > 1) {
        editor
          .chain()
          .focus()
          .insertContent({
            type: "imageGallery",
            attrs: {
              columns: imgs.length >= 3 ? 3 : 2,
              images: imgs,
            },
          })
          .run();
      } else {
        const nodes = imgs.map((imgData) => ({
          type: "richImage",
          attrs: {
            ...imgData,
            width: "100%",
            align: "center",
            description: "",
          },
        }));
        editor.chain().focus().insertContent(nodes).run();
      }
    }

    window.addEventListener("clubs-lab:gallery-add-image", handleGalleryAdd);
    window.addEventListener("clubs-lab:insert-images", handleExternalInsert);
    return () => {
      window.removeEventListener(
        "clubs-lab:gallery-add-image",
        handleGalleryAdd,
      );
      window.removeEventListener(
        "clubs-lab:insert-images",
        handleExternalInsert,
      );
    };
  }, [editor]);

  if (!editor) {
    return (
      <div className="h-96 animate-pulse rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]" />
    );
  }

  function moveTopLevelBlock(direction: -1 | 1) {
    if (!editor) return;
    const { state, view } = editor;
    const { $from } = state.selection;
    if ($from.depth < 1) return;

    const index = $from.index(0);
    const targetIndex = index + direction;
    const doc = state.doc;
    if (targetIndex < 0 || targetIndex >= doc.childCount) return;

    const currentNode = doc.child(index);
    const currentPos = $from.before(1);
    const tr = state.tr.delete(currentPos, currentPos + currentNode.nodeSize);

    // Calcula posição de inserção após remoção
    let insertPos = 0;
    const mappedDoc = tr.doc;
    const clampedTarget = Math.min(targetIndex, mappedDoc.childCount);
    for (let i = 0; i < clampedTarget; i++) {
      insertPos += mappedDoc.child(i).nodeSize;
    }

    tr.insert(insertPos, currentNode);
    view.dispatch(tr.scrollIntoView());
    editor.commands.focus();
  }

  function duplicateTopLevelBlock() {
    if (!editor) return;
    const { state, view } = editor;
    const { $from } = state.selection;
    if ($from.depth < 1) return;

    const index = $from.index(0);
    const node = state.doc.child(index);
    const afterPos = $from.after(1);
    const tr = state.tr.insert(afterPos, node.copy(node.content));
    view.dispatch(tr.scrollIntoView());
    editor.commands.focus();
  }

  function deleteTopLevelBlock() {
    if (!editor) return;
    const { state, view } = editor;
    const { $from } = state.selection;
    if ($from.depth < 1) return;

    const beforePos = $from.before(1);
    const afterPos = $from.after(1);
    const tr = state.tr.delete(beforePos, afterPos);
    view.dispatch(tr);
    editor.commands.focus();
  }

  function handleAddLink() {
    const previous = editor?.getAttributes("link").href || "";
    const raw = window.prompt("Informe a URL do link (https://...):", previous);
    if (raw === null) return;
    if (!raw.trim()) {
      editor?.chain().focus().unsetLink().run();
      return;
    }
    const safe = sanitizeHref(raw);
    if (!safe) {
      toast.error("URL inválida. Use https://, http:// ou caminho relativo.");
      return;
    }
    editor?.chain().focus().extendMarkRange("link").setLink({ href: safe }).run();
  }

  function handleAddVideo() {
    const raw = window.prompt(
      "Cole a URL do vídeo (YouTube, Vimeo ou Twitch):",
    );
    if (!raw) return;
    const parsed = sanitizeEmbedUrl(raw);
    if (!parsed) {
      toast.error("Link não suportado. Use YouTube, Vimeo ou vídeo da Twitch.");
      return;
    }
    editor
      ?.chain()
      .focus()
      .insertContent({ type: "videoEmbed", attrs: { url: raw.trim() } })
      .run();
  }

  function insertColumns(count: 2 | 3) {
    const cols = Array.from({ length: count }, () => ({
      type: "columnItem",
      content: [{ type: "paragraph" }],
    }));
    editor
      ?.chain()
      .focus()
      .insertContent({
        type: "columnsBlock",
        attrs: { columns: count },
        content: cols,
      })
      .run();
  }

  const btnCls = (active?: boolean) =>
    `inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs transition-colors cursor-pointer ${
      active
        ? "bg-[var(--accent-primary)]/20 text-[var(--accent-primary)] font-semibold"
        : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
    }`;

  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-primary)]">
      {/* Barra de Formatação + Blocos */}
      <div className="sticky top-16 z-20 flex flex-wrap items-center gap-1 border-b border-[var(--border-default)] bg-[var(--bg-secondary)] p-2 rounded-t-xl">
        {/* Menu + Inserir Bloco */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setBlockMenuOpen((v) => !v)}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-[var(--accent-primary)] px-2.5 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Bloco
            <ChevronDown className="h-3 w-3" />
          </button>

          {blockMenuOpen ? (
            <div className="absolute left-0 top-10 z-30 grid w-64 gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-2 shadow-xl">
              {[
                {
                  label: "Imagem(ns) / Prints (1 ou várias)",
                  Icon: ImageIcon,
                  action: () => {
                    galleryPickerCallbackRef.current = null;
                    setMediaInsertMode("images");
                    setMediaModalOpen(true);
                  },
                },
                {
                  label: "Galeria de Imagens (lado a lado)",
                  Icon: Images,
                  action: () => {
                    galleryPickerCallbackRef.current = null;
                    setMediaInsertMode("gallery");
                    setMediaModalOpen(true);
                  },
                },
                {
                  label: "Checklist (Lista de tarefas)",
                  Icon: CheckSquare,
                  action: () => editor.chain().focus().toggleTaskList().run(),
                },
                {
                  label: "Tabela (3×3)",
                  Icon: TableIcon,
                  action: () =>
                    editor
                      .chain()
                      .focus()
                      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                      .run(),
                },
                {
                  label: "Bloco de Observação / Destaque",
                  Icon: Sparkles,
                  action: () =>
                    editor
                      .chain()
                      .focus()
                      .insertContent({
                        type: "calloutBlock",
                        attrs: { variant: "highlight" },
                        content: [{ type: "paragraph" }],
                      })
                      .run(),
                },
                {
                  label: "Bloco Recolhível (Toggle)",
                  Icon: ChevronDown,
                  action: () =>
                    editor
                      .chain()
                      .focus()
                      .insertContent({
                        type: "collapsibleBlock",
                        attrs: { summary: "Detalhes adicionais" },
                        content: [{ type: "paragraph" }],
                      })
                      .run(),
                },
                {
                  label: "2 Colunas de Conteúdo",
                  Icon: Columns2,
                  action: () => insertColumns(2),
                },
                {
                  label: "3 Colunas de Conteúdo",
                  Icon: Columns2,
                  action: () => insertColumns(3),
                },
                {
                  label: "Vídeo Incorporado",
                  Icon: Video,
                  action: handleAddVideo,
                },
                {
                  label: "Citação",
                  Icon: Quote,
                  action: () => editor.chain().focus().toggleBlockquote().run(),
                },
                {
                  label: "Divisor Horizontal",
                  Icon: Minus,
                  action: () => editor.chain().focus().setHorizontalRule().run(),
                },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setBlockMenuOpen(false);
                    item.action();
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                >
                  <item.Icon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Atalho direto para inserir 1 ou várias imagens */}
        <button
          type="button"
          title="Selecionar uma ou mais imagens da biblioteca / enviar"
          onClick={() => {
            galleryPickerCallbackRef.current = null;
            setMediaInsertMode("images");
            setMediaModalOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--accent-primary)] cursor-pointer"
        >
          <Images className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          + Imagens
        </button>

        <span className="mx-1 h-5 w-px bg-[var(--border-default)]" />

        {/* Títulos */}
        <button
          type="button"
          title="Título H1"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={btnCls(editor.isActive("heading", { level: 1 }))}
        >
          <Heading1 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Título H2"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={btnCls(editor.isActive("heading", { level: 2 }))}
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Título H3"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={btnCls(editor.isActive("heading", { level: 3 }))}
        >
          <Heading3 className="h-4 w-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-[var(--border-default)]" />

        {/* Formatação Inline */}
        <button
          type="button"
          title="Negrito (Ctrl+B)"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnCls(editor.isActive("bold"))}
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Itálico (Ctrl+I)"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnCls(editor.isActive("italic"))}
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Sublinhado (Ctrl+U)"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={btnCls(editor.isActive("underline"))}
        >
          <UnderlineIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Tachado"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={btnCls(editor.isActive("strike"))}
        >
          <Strikethrough className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Destacar texto"
          onClick={() =>
            editor
              .chain()
              .focus()
              .toggleHighlight({ color: "rgba(196, 248, 42, 0.25)" })
              .run()
          }
          className={btnCls(editor.isActive("highlight"))}
        >
          <Highlighter className="h-4 w-4" />
        </button>
        <label
          title="Cor do texto"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-[var(--bg-card)] cursor-pointer"
        >
          <input
            type="color"
            onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
            className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
          />
        </label>
        <button
          type="button"
          title="Inserir link"
          onClick={handleAddLink}
          className={btnCls(editor.isActive("link"))}
        >
          <Link2 className="h-4 w-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-[var(--border-default)]" />

        {/* Listas */}
        <button
          type="button"
          title="Lista com marcadores"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnCls(editor.isActive("bulletList"))}
        >
          <List className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Lista numerada"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btnCls(editor.isActive("orderedList"))}
        >
          <ListOrdered className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Checklist"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          className={btnCls(editor.isActive("taskList"))}
        >
          <CheckSquare className="h-4 w-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-[var(--border-default)]" />

        {/* Alinhamento */}
        <button
          type="button"
          title="Alinhar à esquerda"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          className={btnCls(editor.isActive({ textAlign: "left" }))}
        >
          <AlignLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Centralizar"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          className={btnCls(editor.isActive({ textAlign: "center" }))}
        >
          <AlignCenter className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Alinhar à direita"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          className={btnCls(editor.isActive({ textAlign: "right" }))}
        >
          <AlignRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Justificar"
          onClick={() => editor.chain().focus().setTextAlign("justify").run()}
          className={btnCls(editor.isActive({ textAlign: "justify" }))}
        >
          <AlignJustify className="h-4 w-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-[var(--border-default)]" />

        {/* Controles do Bloco Atual (reorganizar, duplicar, excluir) */}
        <button
          type="button"
          title="Mover bloco para cima"
          onClick={() => moveTopLevelBlock(-1)}
          className={btnCls()}
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Mover bloco para baixo"
          onClick={() => moveTopLevelBlock(1)}
          className={btnCls()}
        >
          <ArrowDown className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Duplicar bloco atual"
          onClick={duplicateTopLevelBlock}
          className={btnCls()}
        >
          <CopyPlus className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Excluir bloco atual"
          onClick={deleteTopLevelBlock}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
        </button>

        <span className="mx-1 h-5 w-px bg-[var(--border-default)]" />

        {/* Undo / Redo */}
        <button
          type="button"
          title="Desfazer (Ctrl+Z)"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className={`${btnCls()} disabled:opacity-30`}
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Refazer (Ctrl+Shift+Z)"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className={`${btnCls()} disabled:opacity-30`}
        >
          <Redo2 className="h-4 w-4" />
        </button>

        {/* Controles rápidos de Tabela quando cursor está em tabela */}
        {editor.isActive("table") ? (
          <div className="ml-auto flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-card)] px-2 py-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => editor.chain().focus().addRowAfter().run()}
              className="hover:text-[var(--accent-primary)] cursor-pointer"
            >
              +Linha
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
              className="hover:text-[var(--accent-primary)] cursor-pointer"
            >
              +Coluna
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => editor.chain().focus().deleteTable().run()}
              className="text-[#EF4444] cursor-pointer"
            >
              Excluir tabela
            </button>
          </div>
        ) : null}
      </div>

      {uploadingPaste ? (
        <div className="border-b border-[var(--border-default)] bg-[var(--accent-primary)]/10 px-4 py-1.5 text-xs font-medium text-[var(--accent-primary)]">
          Enviando print colado em resolução original para o Vercel Blob...
        </div>
      ) : null}

      <EditorContent editor={editor} />

      <MediaPickerModal
        open={mediaModalOpen}
        multiple
        title={
          mediaInsertMode === "gallery"
            ? "Selecionar imagens para Galeria lado a lado"
            : "Selecionar uma ou mais imagens para inserir"
        }
        onClose={() => {
          setMediaModalOpen(false);
          galleryPickerCallbackRef.current = null;
        }}
        onSelectMultiple={(selectedItems) => {
          const mapped: GalleryImageItem[] = selectedItems.map((item) => ({
            mediaId: item.id,
            src: `/api/media/${item.id}/file`,
            alt: item.altText || item.displayName,
            title: item.title || item.displayName,
            caption: item.caption || "",
            credit: item.creditSource || "",
          }));

          if (galleryPickerCallbackRef.current) {
            galleryPickerCallbackRef.current(mapped);
            galleryPickerCallbackRef.current = null;
            return;
          }

          if (mediaInsertMode === "gallery") {
            editor
              .chain()
              .focus()
              .insertContent({
                type: "imageGallery",
                attrs: {
                  columns: mapped.length >= 3 ? 3 : 2,
                  images: mapped,
                },
              })
              .run();
            return;
          }

          const nodes = selectedItems.map((item, idx) => ({
            type: "richImage",
            attrs: {
              ...mapped[idx],
              width: "100%",
              align: "center",
              description: item.description || "",
            },
          }));
          editor.chain().focus().insertContent(nodes).run();
        }}
      />
    </div>
  );
}
