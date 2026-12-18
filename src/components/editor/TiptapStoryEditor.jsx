"use client";

import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Image from "@tiptap/extension-image";
import {
  TextB,
  TextItalic,
  TextUnderline,
  TextHTwo,
  TextHThree,
  Quotes,
  ListBullets,
  ListNumbers,
  LinkSimple,
  LinkBreak,
  ImageSquare,
  Minus,
  ArrowCounterClockwise,
  ArrowClockwise,
  Check,
  X,
} from "@phosphor-icons/react";
import { uploadStoryImage } from "@/lib/storiesAdminClient";

function ToolbarButton({
  active = false,
  disabled = false,
  onClick,
  title,
  children,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={active}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[13px] transition-colors duration-150 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
        active
          ? "bg-[#0B0C0E] text-white"
          : "text-[#3F4450] hover:bg-[#EFEFF2] active:bg-[#E5E7EB] hover:text-[#0B0C0E]"
      }`}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return (
    <span
      className="mx-1 h-4 w-px shrink-0 bg-[#E8E8EC]"
      aria-hidden="true"
    />
  );
}

export function computeReadTime(html = "") {
  const plain = html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = plain ? plain.split(" ").length : 0;
  const mins = Math.max(1, Math.ceil(words / 200));
  return { words, readTime: `${mins} min read` };
}

export default function TiptapStoryEditor({
  value = "",
  storyKey = "new",
  onChange,
}) {
  const fileInputRef = useRef(null);
  const [linkBarOpen, setLinkBarOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadErr, setUploadErr] = useState(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: {
            rel: "noopener noreferrer",
            target: "_blank",
          },
        },
      }),
      Image.configure({
        allowBase64: false,
      }),
      Placeholder.configure({
        placeholder:
          "Write the builder’s story here… Highlight moments from campus, why they built it, and how students use it today.",
      }),
    ],
    content: value || "",
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      if (typeof onChange === "function") {
        onChange(html);
      }
    },
  });

  // Reset editor content only when switching to a different story record
  useEffect(() => {
    if (!editor) return;
    editor.commands.setContent(value || "", { emitUpdate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyKey, editor]);

  const { words, readTime } = computeReadTime(value);

  const openLinkEditor = () => {
    if (!editor) return;
    const prev = editor.getAttributes("link").href || "";
    setLinkUrl(prev);
    setLinkBarOpen(true);
  };

  const applyLink = (e) => {
    e.preventDefault();
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const normalized = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: normalized })
        .run();
    }
    setLinkBarOpen(false);
    setLinkUrl("");
  };

  const handleImagePicked = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !editor) return;

    setUploadingImage(true);
    setUploadErr(null);
    try {
      const { url } = await uploadStoryImage(file);
      if (url) {
        editor.chain().focus().setImage({ src: url, alt: file.name }).run();
      }
    } catch (err) {
      setUploadErr(err?.message || "Could not upload image");
    } finally {
      setUploadingImage(false);
    }
  };

  return (
    <div className="card-ring overflow-hidden rounded-2xl sm:rounded-3xl bg-white">
      {/* Single-Row Scrollable Formatting Ribbon (never wraps or scrambles on mobile!) */}
      <div className="sticky top-14 z-20 border-b border-[#EFEFF2] bg-white/95 backdrop-blur-md">
        <div className="no-scrollbar flex items-center justify-between gap-2 overflow-x-auto px-2.5 py-2 sm:px-3.5">
          <div className="flex items-center gap-0.5 shrink-0">
            <ToolbarButton
              title="Section heading (H2)"
              active={editor?.isActive("heading", { level: 2 })}
              onClick={() =>
                editor?.chain().focus().toggleHeading({ level: 2 }).run()
              }
            >
              <TextHTwo size={18} weight="bold" />
            </ToolbarButton>

            <ToolbarButton
              title="Subheading (H3)"
              active={editor?.isActive("heading", { level: 3 })}
              onClick={() =>
                editor?.chain().focus().toggleHeading({ level: 3 }).run()
              }
            >
              <TextHThree size={18} weight="bold" />
            </ToolbarButton>

            <ToolbarDivider />

            <ToolbarButton
              title="Bold"
              active={editor?.isActive("bold")}
              onClick={() => editor?.chain().focus().toggleBold().run()}
            >
              <TextB size={17} weight="bold" />
            </ToolbarButton>

            <ToolbarButton
              title="Italic"
              active={editor?.isActive("italic")}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
            >
              <TextItalic size={17} weight="regular" />
            </ToolbarButton>

            <ToolbarButton
              title="Underline"
              active={editor?.isActive("underline")}
              onClick={() => editor?.chain().focus().toggleUnderline().run()}
            >
              <TextUnderline size={17} weight="regular" />
            </ToolbarButton>

            <ToolbarDivider />

            <ToolbarButton
              title="Dark editorial pull-quote"
              active={editor?.isActive("blockquote")}
              onClick={() => editor?.chain().focus().toggleBlockquote().run()}
            >
              <Quotes size={17} weight="fill" />
            </ToolbarButton>

            <ToolbarButton
              title="Bullet list"
              active={editor?.isActive("bulletList")}
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
            >
              <ListBullets size={18} weight="regular" />
            </ToolbarButton>

            <ToolbarButton
              title="Numbered list"
              active={editor?.isActive("orderedList")}
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            >
              <ListNumbers size={18} weight="regular" />
            </ToolbarButton>

            <ToolbarButton
              title="Divider line"
              onClick={() => editor?.chain().focus().setHorizontalRule().run()}
            >
              <Minus size={17} weight="regular" />
            </ToolbarButton>

            <ToolbarDivider />

            <ToolbarButton
              title="Add or edit link"
              active={editor?.isActive("link") || linkBarOpen}
              onClick={openLinkEditor}
            >
              <LinkSimple size={17} weight="regular" />
            </ToolbarButton>

            {editor?.isActive("link") && (
              <ToolbarButton
                title="Remove link"
                onClick={() => editor?.chain().focus().unsetLink().run()}
              >
                <LinkBreak size={17} weight="regular" />
              </ToolbarButton>
            )}

            <ToolbarButton
              title={uploadingImage ? "Uploading image…" : "Insert image"}
              disabled={uploadingImage}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageSquare size={18} weight="regular" />
            </ToolbarButton>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml,image/avif"
              onChange={handleImagePicked}
              className="hidden"
            />

            <ToolbarDivider />

            <ToolbarButton
              title="Undo"
              disabled={!editor?.can().undo()}
              onClick={() => editor?.chain().focus().undo().run()}
            >
              <ArrowCounterClockwise size={16} weight="regular" />
            </ToolbarButton>

            <ToolbarButton
              title="Redo"
              disabled={!editor?.can().redo()}
              onClick={() => editor?.chain().focus().redo().run()}
            >
              <ArrowClockwise size={16} weight="regular" />
            </ToolbarButton>
          </div>

          {/* Desktop word count (moved to footer on mobile so toolbar never crowds) */}
          <div className="hidden md:block shrink-0 font-mono tabular-nums text-[11px] text-[#8C93A3] pr-1">
            {uploadingImage ? "Uploading image…" : `${words} words · ${readTime}`}
          </div>
        </div>
      </div>

      {/* Inline Link Input Bar (16px font on mobile prevents iOS Safari auto-zoom) */}
      {linkBarOpen && (
        <form
          onSubmit={applyLink}
          className="flex items-center gap-2 border-b border-[#EFEFF2] bg-[#FAFAFC] px-3 py-2 sm:px-4"
        >
          <input
            type="url"
            autoFocus
            placeholder="https://mapsbyfuta.com"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            className="h-9 min-w-0 flex-1 rounded-xl border border-[#E2E4E9] bg-white px-3 text-[16px] sm:text-[13px] text-[#0B0C0E] focus:border-[#0B0C0E] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-[#0B0C0E] px-3 text-[12.5px] font-medium text-white cursor-pointer"
          >
            <Check size={13} weight="bold" />
            <span>Apply</span>
          </button>
          <button
            type="button"
            onClick={() => setLinkBarOpen(false)}
            aria-label="Cancel link"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#EFEFF2] cursor-pointer"
          >
            <X size={15} weight="regular" />
          </button>
        </form>
      )}

      {uploadErr && (
        <div className="flex items-center justify-between bg-[#C83E4D]/10 px-4 py-2 text-[12.5px] text-[#C83E4D]">
          <span>{uploadErr}</span>
          <button
            type="button"
            onClick={() => setUploadErr(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* WYSIWYG Editorial Canvas */}
      <div className="story-prose tiptap-canvas px-4 py-5 sm:px-8 sm:py-8">
        <EditorContent editor={editor} />
      </div>

      {/* Mobile Bottom Status Footer (clean word count + read time out of toolbar's way) */}
      <div className="flex items-center justify-between border-t border-[#F2F3F6] bg-[#FAFAFC] px-4 py-2 font-mono tabular-nums text-[11px] text-[#8C93A3] md:hidden">
        <span>{uploadingImage ? "Uploading image…" : `${words} words`}</span>
        <span>{readTime}</span>
      </div>
    </div>
  );
}
