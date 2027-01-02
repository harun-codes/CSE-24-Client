"use client";

import { ArrowLeft, BookOpen, ChevronRight, Folder } from "lucide-react";

type Directory = {
  id: string;
  name: string;
  archived: boolean;
};

type Course = {
  _id: string;
  code: string;
  name: string;
  type: string;
  credits: number;
  folders: Directory[];
};

type Props = {
  course: Course;
  folder?: Directory;

  backToCourses: () => void;
  backToFolders: () => void;

  openFolder: (
    folder: Directory
  ) => void;
};

const link =
  "inline-flex min-h-11 items-center " +
  "gap-2 rounded-xl px-2 text-sm " +
  "font-semibold text-indigo-700 " +
  "hover:bg-indigo-50 " +
  "dark:text-indigo-300 " +
  "dark:hover:bg-indigo-950";

export default function FolderBrowser({
  course,
  folder,
  backToCourses,
  backToFolders,
  openFolder,
}: Props) {
  const folders = (course.folders ?? []).filter(item => item.archived === false);

  return (
    <div
      className="
        min-w-0 space-y-5
        [overflow-wrap:anywhere]
      "
    >
      {/* BREADCRUMBS */}

      <div
        className="
          flex flex-wrap
          items-center
          justify-between gap-2
        "
      >
        <nav
          aria-label="Material location"

          className="
            flex min-w-0 flex-wrap
            items-center gap-1 text-sm
          "
        >
          <button
            type="button"
            className={link}
            onClick={backToCourses}
          >
            <BookOpen size={17} />

            Courses
          </button>

          <ChevronRight size={16} />

          {folder ? (
            <>
              <button
                type="button"
                className={link}
                onClick={backToFolders}
              >
                {course.code}
              </button>

              <ChevronRight size={16} />

              <strong
                aria-current="page"
                className="px-2"
              >
                {folder.name}
              </strong>
            </>
          ) : (
            <strong
              aria-current="page"
              className="px-2"
            >
              {course.code}
            </strong>
          )}
        </nav>

        <button
          type="button"

          className={link}

          onClick={
            folder
              ? backToFolders
              : backToCourses
          }
        >
          <ArrowLeft size={17} />

          {folder
            ? "Back to folders"
            : "Back to courses"}
        </button>
      </div>

      {!folder && (folders.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {folders.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => openFolder(item)}
              className="flex min-h-16 min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left font-bold hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900"
            >
              <Folder aria-hidden size={24} className="shrink-0 text-amber-500" />
              <span className="min-w-0 flex-1">{item.name}</span>
              <ChevronRight aria-hidden size={18} className="shrink-0 text-indigo-500" />
            </button>
          ))}
        </div>
      ) : <p>No folders available.</p>)}
    </div>
  );
}
