import Dexie, { type EntityTable } from "dexie";
import type { JSONContent } from "@tiptap/core";
import type {
  AppSettings,
  ChecklistPeriod,
  Folder,
  HomeroomChecklistItem,
  Note,
  NoteContentDoc,
  StoredImage,
  StudentFollowUp,
  StudentFollowUpCategory,
  TeachingLogEntry,
  TeachingLogStatus,
  WorkspaceId,
} from "@/types";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/lib/typography";

export { DEFAULT_SETTINGS };

export class KhmerNoteDatabase extends Dexie {
  folders!: EntityTable<Folder, "id">;
  notes!: EntityTable<Note, "id">;
  settings!: EntityTable<AppSettings, "id">;
  images!: EntityTable<StoredImage, "id">;
  teachingLogs!: EntityTable<TeachingLogEntry, "id">;
  homeroomChecklists!: EntityTable<HomeroomChecklistItem, "id">;
  studentFollowUps!: EntityTable<StudentFollowUp, "id">;

  constructor() {
    super("KhmerNoteStudioDB");

    this.version(1).stores({
      folders: "id, name, type, parentId, createdAt",
      notes: "id, title, folderId, *tags, updatedAt, createdAt",
      settings: "id",
    });

    this.version(2)
      .stores({
        folders: "id, name, type, parentId, workspace, createdAt",
        notes: "id, title, folderId, *tags, updatedAt, createdAt",
        settings: "id",
      })
      .upgrade(async (tx) => {
        await tx
          .table("folders")
          .toCollection()
          .modify((folder: Partial<Folder>) => {
            if (!folder.workspace) {
              folder.workspace = "university";
            }
          });

        await tx
          .table("settings")
          .toCollection()
          .modify((setting: Partial<AppSettings>) => {
            if (!setting.activeWorkspace) {
              setting.activeWorkspace = "university";
            }
          });
      });

    this.version(3).stores({
      folders: "id, name, type, parentId, workspace, createdAt",
      notes: "id, title, folderId, *tags, updatedAt, createdAt",
      settings: "id",
      images: "id, mimeType, createdAt",
    });

    this.version(4).stores({
      folders: "id, name, type, parentId, workspace, createdAt",
      notes: "id, title, folderId, *tags, updatedAt, createdAt",
      settings: "id",
      images: "id, mimeType, createdAt",
      teachingLogs: "id, date, className, folderId, status, noteId, updatedAt",
      homeroomChecklists: "id, periodType, isDone, sortOrder, createdAt",
      studentFollowUps:
        "id, date, studentName, className, category, resolved, createdAt",
    });
  }
}

export const db = new KhmerNoteDatabase();

export function buildContentJSONFromText(plainText: string): NoteContentDoc {
  const paragraphs = plainText.split(/\r?\n/);
  const content: Array<Record<string, unknown>> = paragraphs.map((line) =>
    line.length > 0
      ? {
          type: "paragraph",
          content: [{ type: "text", text: line }],
        }
      : {
          type: "paragraph",
        }
  );

  return {
    type: "doc",
    plainText,
    content,
  };
}

function collectTextFromNode(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const record = node as Record<string, unknown>;

  if (typeof record.text === "string") {
    return record.text;
  }

  const attrs = record.attrs as Record<string, unknown> | undefined;
  const parts: string[] = [];

  if (record.type === "toggleBlock" && typeof attrs?.summary === "string") {
    parts.push(attrs.summary);
  }
  if (
    (record.type === "inlineMath" || record.type === "blockMath") &&
    typeof attrs?.latex === "string"
  ) {
    parts.push(attrs.latex);
  }
  if (record.type === "mermaidBlock" && typeof attrs?.code === "string") {
    parts.push(attrs.code);
  }
  if (record.type === "imageBlock" && typeof attrs?.caption === "string" && attrs.caption.trim()) {
    parts.push(attrs.caption.trim());
  }

  if (Array.isArray(record.content)) {
    const childTexts = record.content
      .map((child) => collectTextFromNode(child))
      .filter(Boolean);
    if (childTexts.length > 0) {
      const separator =
        record.type === "paragraph" || record.type === "heading" ? "" : "\n";
      parts.push(childTexts.join(separator));
    }
  }

  return parts.join("\n");
}

export function extractPlainText(
  doc: NoteContentDoc | string | null | undefined
): string {
  if (!doc) return "";
  if (typeof doc === "string") return doc;
  if (typeof doc.plainText === "string") {
    return doc.plainText;
  }
  return collectTextFromNode(doc);
}

export function normalizeToTiptapJSON(
  raw: NoteContentDoc | string | null | undefined
): JSONContent {
  if (!raw) {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }

  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        if (
          parsed &&
          typeof parsed === "object" &&
          (parsed as Record<string, unknown>).type === "doc"
        ) {
          return normalizeToTiptapJSON(parsed as NoteContentDoc);
        }
      } catch {
        // Fall through to plain text conversion
      }
    }
    const converted = buildContentJSONFromText(raw);
    return {
      type: "doc",
      content: (converted.content ?? [{ type: "paragraph" }]) as JSONContent[],
    };
  }

  if (typeof raw === "object" && raw.type === "doc") {
    if (Array.isArray(raw.content) && raw.content.length > 0) {
      return {
        type: "doc",
        content: raw.content as JSONContent[],
      };
    }
    if (typeof raw.plainText === "string" && raw.plainText.length > 0) {
      const converted = buildContentJSONFromText(raw.plainText);
      return {
        type: "doc",
        content: (converted.content ?? [{ type: "paragraph" }]) as JSONContent[],
      };
    }
  }

  return { type: "doc", content: [{ type: "paragraph" }] };
}

export function serializeTiptapToContentDoc(
  json: JSONContent,
  plainText: string
): NoteContentDoc {
  return {
    type: "doc",
    plainText,
    content: Array.isArray(json.content)
      ? (json.content as Array<Record<string, unknown>>)
      : [{ type: "paragraph" }],
  };
}

// ─── Rich Phase 5 Demo Notes ─────────────────────────────────────────────────
const DEMO_SEMESTER_ID = "sem-year2-sem1";
const DEMO_CRITICAL_THINKING_ID = "subj-critical-thinking";
const DEMO_DSA_ID = "subj-dsa";
const DEMO_FALLACIES_NOTE_ID = "note-demo-logical-fallacies";
const DEMO_BINARY_SEARCH_NOTE_ID = "note-demo-binary-search";

const TEACHING_YEAR_ID = "term-2026-2027";
const TEACHING_GRADE8_ICT_ID = "class-grade8-ict";
const TEACHING_GRADE9_ENG_ID = "class-grade9-english";
const TEACHING_HOMEROOM_ID = "class-homeroom";

const LOGICAL_FALLACIES_DOC: NoteContentDoc = {
  type: "doc",
  plainText:
    "Logical Fallacies កំហុសតក្កវិទ្យា Red Herring បង្វែរប្រធានបទដោយចេតនា Equivocation ប្រើពាក្យតែមួយដែលមានអត្ថន័យពីរផ្សេងគ្នា Begging the Question សន្និដ្ឋានរួចទៅហើយក្នុងហេតុផល Circular Reasoning Self-Quiz សំណួរសាកល្បង ប្រក្រតី ក្ដី គ្រុឌ ប៉ុន្តែ",
  content: [
    {
      type: "calloutBlock",
      attrs: { variant: "definition" },
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              marks: [{ type: "bold" }],
              text: "Logical Fallacy (កំហុសតក្កវិទ្យា): ",
            },
            {
              type: "text",
              text: "កំហុសក្នុងការលើកហេតុផលដែលធ្វើឱ្យសេចក្តីសន្និដ្ឋានមើលទៅដូចជាគួរឱ្យជឿ ប៉ុន្តែមិនមានមូលដ្ឋានត្រឹមត្រូវតាមក្បួនតក្កវិជ្ជាឡើយ។ ",
            },
            {
              type: "text",
              marks: [
                {
                  type: "highlight",
                  attrs: { color: "rgba(96, 165, 250, 0.28)" },
                },
              ],
              text: "Flawed reasoning that weakens an argument",
            },
            {
              type: "text",
              text: ".",
            },
          ],
        },
      ],
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [
        {
          type: "text",
          text: "1. Red Herring (បង្វែរប្រធានបទដោយចេតនា)",
        },
      ],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "និយមន័យ៖ ",
                },
                {
                  type: "text",
                  text: "ការលើកប្រធានបទថ្មីមួយដែលមិនសូវពាក់ព័ន្ធ ដើម្បី ",
                },
                {
                  type: "text",
                  marks: [
                    {
                      type: "highlight",
                      attrs: { color: "rgba(250, 204, 21, 0.32)" },
                    },
                  ],
                  text: "បង្វែរចំណាប់អារម្មណ៍ចេញពីបញ្ហាដើម",
                },
                {
                  type: "text",
                  text: " (diverting attention away from the original issue)។",
                },
              ],
            },
          ],
        },
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "ឧទាហរណ៍ IT៖ ",
                },
                {
                  type: "text",
                  text: "ពេលសួរថា «ហេតុអ្វីបានជា API មានកំហុសសុវត្ថិភាព SQL Injection?» គេបែរជាឆ្លើយថា «ប៉ុន្តែ UI របស់យើងស្អាតជាងជំនាន់មុនឆ្ងាយណាស់!»។",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [
        {
          type: "text",
          text: "2. Equivocation (ប្រើពាក្យតែមួយដែលមានអត្ថន័យពីរផ្សេងគ្នា)",
        },
      ],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "និយមន័យ៖ ",
                },
                {
                  type: "text",
                  text: "ការប្រើពាក្យ ឬឃ្លាតែមួយក្នុងហេតុផលតែមួយ ដោយប្តូរអត្ថន័យដោយស្ងៀមស្ងាត់ (sliding between ",
                },
                {
                  type: "text",
                  marks: [
                    {
                      type: "highlight",
                      attrs: { color: "rgba(52, 211, 153, 0.28)" },
                    },
                  ],
                  text: "two different meanings of the same word",
                },
                {
                  type: "text",
                  text: ") ដើម្បីបន្លំឱ្យសេចក្តីសន្និដ្ឋានមើលទៅត្រឹមត្រូវ។",
                },
              ],
            },
          ],
        },
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "ឧទាហរណ៍៖ ",
                },
                {
                  type: "text",
                  text: "«កម្មវិធីនេះ Free (ឥតគិតថ្លៃ) ដូច្នេះវាជា Free Software (កម្មវិធីប្រភពបើកចំហ Open-Source)» — ពាក្យ Free ត្រូវបានប្រើក្នុងអត្ថន័យពីរផ្សេងគ្នា។",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [
        {
          type: "text",
          text: "3. Begging the Question (សន្និដ្ឋានរួចទៅហើយក្នុងហេតុផល / Circular Reasoning)",
        },
      ],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "និយមន័យ៖ ",
                },
                {
                  type: "text",
                  text: "ការប្រើ ",
                },
                {
                  type: "text",
                  marks: [
                    {
                      type: "highlight",
                      attrs: { color: "rgba(244, 114, 182, 0.28)" },
                    },
                  ],
                  text: "សេចក្តីសន្និដ្ឋានមកធ្វើជាហេតុផលគាំទ្រខ្លួនឯងវិញ",
                },
                {
                  type: "text",
                  text: " (assuming the conclusion inside the premise without independent proof)។",
                },
              ],
            },
          ],
        },
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "ឧទាហរណ៍៖ ",
                },
                {
                  type: "text",
                  text: "«Framework នេះល្អបំផុត ពីព្រោះវាគ្មាន Framework ណាប្រសើរជាងវាឡើយ» — មិនបានផ្តល់ភស្តុតាងជាក់ស្តែងដូចជា benchmark ឬលទ្ធផលតេស្តទេ។",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      type: "calloutBlock",
      attrs: { variant: "exam-tip" },
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "សម្រាប់ការប្រឡងពាក់កណ្តាលឆមាស៖ ចុចប៊ូតុង ",
            },
            {
              type: "text",
              marks: [{ type: "bold" }],
              text: "Study",
            },
            {
              type: "text",
              text: " នៅខាងលើដើម្បីលាក់ពាក្យគន្លឹះដែលបាន Highlight ទាំងអស់ និងបិទ Toggle Block ខាងក្រោមសម្រាប់សាកល្បងការចងចាំ (Active Recall)!",
            },
          ],
        },
      ],
    },
    {
      type: "toggleBlock",
      attrs: {
        summary: "Self-Quiz / សំណួរសាកល្បង — Identify the Fallacy",
        isOpen: false,
      },
      content: [
        {
          type: "orderedList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      marks: [{ type: "bold" }],
                      text: "Q1: ",
                    },
                    {
                      type: "text",
                      text: "បង្វែរប្រធានបទទៅនិយាយរឿងផ្សេងដើម្បីគេចពីសំណួរដើម → ",
                    },
                    {
                      type: "text",
                      marks: [
                        {
                          type: "highlight",
                          attrs: { color: "rgba(250, 204, 21, 0.32)" },
                        },
                      ],
                      text: "Red Herring",
                    },
                  ],
                },
              ],
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      marks: [{ type: "bold" }],
                      text: "Q2: ",
                    },
                    {
                      type: "text",
                      text: "ពាក្យតែមួយតែប្រើអត្ថន័យពីរផ្សេងគ្នាក្នុងហេតុផលតែមួយ → ",
                    },
                    {
                      type: "text",
                      marks: [
                        {
                          type: "highlight",
                          attrs: { color: "rgba(52, 211, 153, 0.28)" },
                        },
                      ],
                      text: "Equivocation",
                    },
                  ],
                },
              ],
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      marks: [{ type: "bold" }],
                      text: "Q3: ",
                    },
                    {
                      type: "text",
                      text: "លើកហេតុផលវិលជុំដោយសន្និដ្ឋានរួចជាស្រេច → ",
                    },
                    {
                      type: "text",
                      marks: [
                        {
                          type: "highlight",
                          attrs: { color: "rgba(244, 114, 182, 0.28)" },
                        },
                      ],
                      text: "Begging the Question (Circular Reasoning)",
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const BINARY_SEARCH_PYTHON = `def binary_search(nums: list[int], target: int) -> int:
    # កំណត់ព្រំដែនឆ្វេង និងស្តាំនៃបញ្ជីដែលបានតម្រៀបរួច
    left, right = 0, len(nums) - 1

    while left <= right:
        mid = left + (right - left) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1

    return -1  # រកមិនឃើញតម្លៃ (Not Found)`;

const BINARY_SEARCH_MERMAID = `flowchart TD
  A["Start: left = 0, right = n - 1"] --> B{"left <= right ?"}
  B -- No --> F["Return -1 (រកមិនឃើញ)"]
  B -- Yes --> C["mid = left + (right - left) // 2"]
  C --> D{"nums[mid] == target ?"}
  D -- Yes --> G["Return mid (រកឃើញ!)"]
  D -- "nums[mid] < target" --> E1["left = mid + 1"]
  D -- "nums[mid] > target" --> E2["right = mid - 1"]
  E1 --> B
  E2 --> B`;

const BINARY_SEARCH_DOC: NoteContentDoc = {
  type: "doc",
  plainText:
    "Binary Search Big-O O(log n) Python Linear Search ការស្វែងរកបែបទ្វេភាគ ល្បឿនក្បួនដោះស្រាយ Sorted Array",
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [
        {
          type: "text",
          text: "Binary Search — ការស្វែងរកបែបទ្វេភាគ",
        },
      ],
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "Binary Search divides a ",
        },
        {
          type: "text",
          marks: [{ type: "bold" }],
          text: "sorted array (បញ្ជីដែលបានតម្រៀបរួច)",
        },
        {
          type: "text",
          text: " in half on every iteration, achieving logarithmic time complexity ",
        },
        {
          type: "inlineMath",
          attrs: { latex: "O(\\log n)" },
        },
        {
          type: "text",
          text: ".",
        },
      ],
    },
    {
      type: "blockMath",
      attrs: {
        latex: "T(n) = T\\left(\\frac{n}{2}\\right) + O(1) \\implies O(\\log n)",
      },
    },
    {
      type: "heading",
      attrs: { level: 3 },
      content: [
        {
          type: "text",
          text: "Python Implementation",
        },
      ],
    },
    {
      type: "codeBlock",
      attrs: { language: "python" },
      content: [{ type: "text", text: BINARY_SEARCH_PYTHON }],
    },
    {
      type: "heading",
      attrs: { level: 3 },
      content: [
        {
          type: "text",
          text: "Execution Flowchart — ដ្យាក្រាមលំហូរការងារ",
        },
      ],
    },
    {
      type: "mermaidBlock",
      attrs: {
        code: BINARY_SEARCH_MERMAID,
        viewMode: "preview",
      },
    },
    {
      type: "heading",
      attrs: { level: 3 },
      content: [
        {
          type: "text",
          text: "Linear Search vs. Binary Search — ការប្រៀបធៀប",
        },
      ],
    },
    {
      type: "table",
      content: [
        {
          type: "tableRow",
          content: [
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Criteria / លក្ខណៈវិនិច្ឆ័យ" }] }],
            },
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Linear Search" }] }],
            },
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Binary Search" }] }],
            },
          ],
        },
        {
          type: "tableRow",
          content: [
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Time Complexity (Worst)" }] }],
            },
            {
              type: "tableCell",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "inlineMath", attrs: { latex: "O(n)" } }],
                },
              ],
            },
            {
              type: "tableCell",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "inlineMath", attrs: { latex: "O(\\log n)" } }],
                },
              ],
            },
          ],
        },
        {
          type: "tableRow",
          content: [
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Space Complexity (Iterative)" }] }],
            },
            {
              type: "tableCell",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "inlineMath", attrs: { latex: "O(1)" } }],
                },
              ],
            },
            {
              type: "tableCell",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "inlineMath", attrs: { latex: "O(1)" } }],
                },
              ],
            },
          ],
        },
        {
          type: "tableRow",
          content: [
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Precondition / លក្ខខណ្ឌ" }] }],
            },
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "None (Works on unsorted data)" }] }],
            },
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Must be sorted (ត្រូវតម្រៀបជាមុន)" }] }],
            },
          ],
        },
      ],
    },
  ],
};

function buildTeachingStarterFolders(now: number): Folder[] {
  return [
    {
      id: TEACHING_YEAR_ID,
      name: "2026–2027",
      type: "semester",
      parentId: null,
      workspace: "teaching",
      color: "#10b981",
      icon: "ChalkboardTeacher",
      createdAt: now - 4000,
    },
    {
      id: TEACHING_GRADE8_ICT_ID,
      name: "Grade 8 ICT",
      type: "subject",
      parentId: TEACHING_YEAR_ID,
      workspace: "teaching",
      color: "#06b6d4",
      icon: "TerminalWindow",
      createdAt: now - 3000,
    },
    {
      id: TEACHING_GRADE9_ENG_ID,
      name: "Grade 9 English",
      type: "subject",
      parentId: TEACHING_YEAR_ID,
      workspace: "teaching",
      color: "#f59e0b",
      icon: "Translate",
      createdAt: now - 2000,
    },
    {
      id: TEACHING_HOMEROOM_ID,
      name: "Homeroom",
      type: "subject",
      parentId: TEACHING_YEAR_ID,
      workspace: "teaching",
      color: "#8b5cf6",
      icon: "UsersThree",
      createdAt: now - 1000,
    },
  ];
}

function buildDemoRecords(now: number): { folders: Folder[]; notes: Note[] } {
  return {
    folders: [
      {
        id: DEMO_SEMESTER_ID,
        name: "Year 2 - Semester 1",
        type: "semester",
        parentId: null,
        workspace: "university",
        color: "#6366f1",
        icon: "GraduationCap",
        createdAt: now - 4000,
      },
      {
        id: DEMO_CRITICAL_THINKING_ID,
        name: "Critical Thinking",
        type: "subject",
        parentId: DEMO_SEMESTER_ID,
        workspace: "university",
        color: "#8b5cf6",
        icon: "Brain",
        createdAt: now - 3000,
      },
      {
        id: DEMO_DSA_ID,
        name: "Data Structures & Algorithms",
        type: "subject",
        parentId: DEMO_SEMESTER_ID,
        workspace: "university",
        color: "#3b82f6",
        icon: "Cpu",
        createdAt: now - 2000,
      },
    ],
    notes: [
      {
        id: DEMO_FALLACIES_NOTE_ID,
        title: "Logical Fallacies / កំហុសតក្កវិទ្យា",
        folderId: DEMO_CRITICAL_THINKING_ID,
        contentJSON: LOGICAL_FALLACIES_DOC,
        tags: ["critical-thinking", "fallacies", "កំហុសតក្កវិទ្យា", "exam-prep"],
        isPinned: true,
        createdAt: now - 1000,
        updatedAt: now,
      },
      {
        id: DEMO_BINARY_SEARCH_NOTE_ID,
        title: "Binary Search & Big-O",
        folderId: DEMO_DSA_ID,
        contentJSON: BINARY_SEARCH_DOC,
        tags: ["dsa", "python", "algorithms", "big-o"],
        isPinned: true,
        createdAt: now - 1500,
        updatedAt: now - 500,
      },
    ],
  };
}

let seedPromise: Promise<string | null> | null = null;

/**
 * Seeds the initial semester, two subjects, two rich bilingual demo notes, and default settings
 * ONLY when the IndexedDB database is completely empty.
 */
export function ensureInitialSeed(): Promise<string | null> {
  if (typeof window === "undefined") {
    return Promise.resolve(null);
  }

  if (!seedPromise) {
    seedPromise = db
      .transaction("rw", db.folders, db.notes, db.settings, async () => {
        const [folderCount, noteCount, settingsCount] = await Promise.all([
          db.folders.count(),
          db.notes.count(),
          db.settings.count(),
        ]);

        if (settingsCount === 0) {
          await db.settings.put(DEFAULT_SETTINGS);
        } else {
          const existing = await db.settings.get("default");
          const normalized = normalizeSettings(
            existing as unknown as Partial<Record<keyof AppSettings, unknown>>
          );
          await db.settings.put(normalized);
        }

        if (folderCount > 0 || noteCount > 0) {
          // Ensure starter Teaching folders exist once even on upgraded databases
          const teachingCount = await db.folders
            .where("workspace")
            .equals("teaching")
            .count();
          if (teachingCount === 0) {
            await db.folders.bulkPut(buildTeachingStarterFolders(Date.now()));
          }

          // Upgrade legacy starter folder icon slugs to Phase 7 2D Phosphor names
          const starterIconUpgrades: Record<string, string> = {
            [DEMO_SEMESTER_ID]: "GraduationCap",
            [DEMO_CRITICAL_THINKING_ID]: "Brain",
            [DEMO_DSA_ID]: "Cpu",
            [TEACHING_YEAR_ID]: "ChalkboardTeacher",
            [TEACHING_GRADE8_ICT_ID]: "TerminalWindow",
            [TEACHING_GRADE9_ENG_ID]: "Translate",
            [TEACHING_HOMEROOM_ID]: "UsersThree",
          };
          const legacySlugs = new Set([
            "graduation-cap",
            "brain",
            "binary",
            "code-2",
            "book-open",
            "sparkles",
          ]);
          for (const [id, nextIcon] of Object.entries(starterIconUpgrades)) {
            const folder = await db.folders.get(id);
            if (folder && legacySlugs.has(folder.icon)) {
              await db.folders.update(id, { icon: nextIcon });
            }
          }

          const latestNote = await db.notes.orderBy("updatedAt").last();
          return latestNote?.id ?? null;
        }

        const now = Date.now();
        const { folders, notes, welcomeNoteId } = buildStarterRecords(now);
        await db.folders.bulkAdd(folders);
        await db.notes.bulkAdd(notes);
        return welcomeNoteId;
      })
      .catch((error) => {
        seedPromise = null;
        throw error;
      });
  }

  return seedPromise;
}

function buildStarterRecords(now: number): {
  folders: Folder[];
  notes: Note[];
  welcomeNoteId: string;
} {
  const workspaceFolderId = "folder-starter-workspace";
  const myNotesFolderId = "folder-my-notes";
  const welcomeNoteId = "note-welcome-icetea";

  const folders: Folder[] = [
    {
      id: workspaceFolderId,
      name: "Workspace",
      type: "semester",
      parentId: null,
      workspace: "university",
      color: "#6366f1",
      icon: "GraduationCap",
      createdAt: now,
    },
    {
      id: myNotesFolderId,
      name: "My Notes",
      type: "subject",
      parentId: workspaceFolderId,
      workspace: "university",
      color: "#f59e0b",
      icon: "Notebook",
      createdAt: now + 1,
    },
  ];

  const welcomeDoc: JSONContent = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Welcome to ICE-TEA Note — your local-first, offline-capable bilingual English + Khmer notebook. Everything you write is saved automatically in your browser's IndexedDB.",
          },
        ],
      },
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "Quick Start Guide" }],
      },
      {
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [
                  { type: "text", marks: [{ type: "bold" }], text: "Insert blocks with / : " },
                  {
                    type: "text",
                    text: "Type / anywhere in the editor to insert headings, checklists, tables, code blocks, Mermaid diagrams, math formulas, callouts, or toggle blocks.",
                  },
                ],
              },
            ],
          },
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [
                  { type: "text", marks: [{ type: "bold" }], text: "Customize Khmer Fonts & Themes: " },
                  {
                    type: "text",
                    text: "Click Appearance in the top-right bar to pair Khmer and English fonts, adjust line height for subscripts, and switch between 6 themes.",
                  },
                ],
              },
            ],
          },
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [
                  { type: "text", marks: [{ type: "bold" }], text: "Export & JSON Backups: " },
                  {
                    type: "text",
                    text: "Use the Export menu in the top-right bar to download a full .json backup of your workspace, export Markdown (.md), or print to PDF.",
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  const welcomePlain =
    "Welcome to ICE-TEA Note — your local-first, offline-capable bilingual English + Khmer notebook. Everything you write is saved automatically in your browser's IndexedDB.\n\nQuick Start Guide\n- Insert blocks with / : Type / anywhere in the editor to insert headings, checklists, tables, code blocks, Mermaid diagrams, math formulas, callouts, or toggle blocks.\n- Customize Khmer Fonts & Themes: Click Appearance in the top-right bar to pair Khmer and English fonts, adjust line height for subscripts, and switch between 6 themes.\n- Export & JSON Backups: Use the Export menu in the top-right bar to download a full .json backup of your workspace, export Markdown (.md), or print to PDF.";

  const notes: Note[] = [
    {
      id: welcomeNoteId,
      title: "Welcome to ICE-TEA Note",
      folderId: myNotesFolderId,
      contentJSON: serializeTiptapToContentDoc(welcomeDoc, welcomePlain),
      tags: ["guide"],
      isPinned: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return { folders, notes, welcomeNoteId };
}

/**
 * Upserts the Phase 5 bilingual demo subjects and rich sample notes into IndexedDB
 * without deleting the user's existing personal notes.
 */
export async function loadDemoNotes(): Promise<string> {
  const { folders, notes } = buildDemoRecords(Date.now());
  await db.transaction("rw", db.folders, db.notes, async () => {
    for (const folder of folders) {
      const existing = await db.folders.get(folder.id);
      if (!existing) {
        await db.folders.put(folder);
      }
    }
    await db.notes.bulkPut(notes);
  });
  return DEMO_FALLACIES_NOTE_ID;
}

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function createNoteInFolder(
  folderId: string,
  initialTitle = "",
  options?: {
    contentJSON?: NoteContentDoc;
    tags?: string[];
  }
): Promise<Note> {
  const now = Date.now();
  const note: Note = {
    id: generateId("note"),
    title: initialTitle,
    folderId,
    contentJSON: options?.contentJSON ?? buildContentJSONFromText(""),
    tags: options?.tags ?? [],
    isPinned: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.notes.add(note);
  return note;
}

export async function createSubjectFolder(params: {
  name: string;
  parentId: string;
  workspace?: WorkspaceId;
  color: string;
  icon: string;
}): Promise<Folder> {
  const folder: Folder = {
    id: generateId("subj"),
    name: params.name.trim(),
    type: "subject",
    parentId: params.parentId,
    workspace: params.workspace ?? "university",
    color: params.color,
    icon: params.icon,
    createdAt: Date.now(),
  };
  await db.folders.add(folder);
  return folder;
}

export async function createSemesterFolder(params: {
  name: string;
  workspace?: WorkspaceId;
  color?: string;
}): Promise<Folder> {
  const workspace = params.workspace ?? "university";
  const folder: Folder = {
    id: generateId("sem"),
    name: params.name.trim(),
    type: "semester",
    parentId: null,
    workspace,
    color: params.color ?? (workspace === "teaching" ? "#10b981" : "#6366f1"),
    icon: workspace === "teaching" ? "ChalkboardTeacher" : "GraduationCap",
    createdAt: Date.now(),
  };
  await db.folders.add(folder);
  return folder;
}

export async function updateFolderFields(
  folderId: string,
  updates: Partial<Pick<Folder, "name" | "icon" | "color">>
): Promise<void> {
  await db.folders.update(folderId, updates);
}

export async function updateNoteFields(
  noteId: string,
  updates: Partial<
    Pick<Note, "title" | "contentJSON" | "tags" | "isPinned" | "folderId">
  >
): Promise<void> {
  await db.notes.update(noteId, {
    ...updates,
    updatedAt: Date.now(),
  });
}

export async function toggleNotePin(
  noteId: string,
  currentPinned: boolean
): Promise<void> {
  await db.notes.update(noteId, {
    isPinned: !currentPinned,
  });
}

export async function deleteNoteById(noteId: string): Promise<void> {
  await db.notes.delete(noteId);
}

export async function deleteFolderCascade(folderId: string): Promise<void> {
  await db.transaction("rw", db.folders, db.notes, async () => {
    const folder = await db.folders.get(folderId);
    if (!folder) return;

    if (folder.type === "semester") {
      const childSubjects = await db.folders
        .where("parentId")
        .equals(folderId)
        .toArray();
      const subjectIds = childSubjects.map((s) => s.id);
      if (subjectIds.length > 0) {
        await db.notes.where("folderId").anyOf(subjectIds).delete();
        await db.folders.bulkDelete(subjectIds);
      }
      await db.folders.delete(folderId);
    } else {
      await db.notes.where("folderId").equals(folderId).delete();
      await db.folders.delete(folderId);
    }
  });
}

export async function updateAppSettings(
  current: AppSettings,
  updates: Partial<Omit<AppSettings, "id">>
): Promise<AppSettings> {
  const next = normalizeSettings({
    ...current,
    ...updates,
    id: "default",
  });
  await db.settings.put(next);
  return next;
}

export async function resetAppSettings(): Promise<AppSettings> {
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

// ─────────────────────────────────────────────────────────────────────────────
// Teaching Hub: Daily Per-Class Lesson Logs, Homeroom Checklists & Follow-Ups
// ─────────────────────────────────────────────────────────────────────────────

export function getTodayDateISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function createTeachingLog(params: {
  date: string;
  period?: string;
  className: string;
  folderId?: string | null;
  lessonTitle: string;
  stoppedAt?: string;
  homework?: string;
  status?: TeachingLogStatus;
  notes?: string;
  noteId?: string | null;
}): Promise<TeachingLogEntry> {
  const now = Date.now();
  const entry: TeachingLogEntry = {
    id: generateId("tlog"),
    date: params.date || getTodayDateISO(),
    period: params.period?.trim() || "P1",
    className: params.className.trim(),
    folderId: params.folderId ?? null,
    lessonTitle: params.lessonTitle.trim(),
    stoppedAt: params.stoppedAt?.trim() ?? "",
    homework: params.homework?.trim() ?? "",
    status: params.status ?? "planned",
    notes: params.notes?.trim() ?? "",
    noteId: params.noteId ?? null,
    createdAt: now,
    updatedAt: now,
  };
  await db.teachingLogs.add(entry);
  return entry;
}

export async function updateTeachingLog(
  id: string,
  updates: Partial<Omit<TeachingLogEntry, "id" | "createdAt">>
): Promise<void> {
  await db.teachingLogs.update(id, {
    ...updates,
    updatedAt: Date.now(),
  });
}

export async function deleteTeachingLog(id: string): Promise<void> {
  await db.teachingLogs.delete(id);
}

export async function duplicateTeachingLogForClass(
  source: TeachingLogEntry,
  nextClassName: string,
  nextDate?: string
): Promise<TeachingLogEntry> {
  return createTeachingLog({
    date: nextDate ?? source.date,
    period: source.period,
    className: nextClassName,
    folderId: source.folderId,
    lessonTitle: source.lessonTitle,
    stoppedAt: source.stoppedAt,
    homework: source.homework,
    status: "planned",
    notes: source.notes,
    noteId: null,
  });
}

function buildStarterHomeroomChecklists(now: number): HomeroomChecklistItem[] {
  const items: Array<{ periodType: ChecklistPeriod; title: string }> = [
    // Daily (ប្រចាំថ្ងៃ)
    {
      periodType: "daily",
      title: "Morning Attendance / ស្រង់វត្តមានសិស្សពេលព្រឹក",
    },
    {
      periodType: "daily",
      title: "Classroom Cleanliness & Boards / ត្រួតពិនិត្យអនាម័យថ្នាក់ និងក្តារខៀន",
    },
    {
      periodType: "daily",
      title: "Uniform & Discipline Check / ត្រួតពិនិត្យឯកសណ្ឋាន និងវិន័យសិស្ស",
    },
    {
      periodType: "daily",
      title: "Absence Follow-Up Calls / ទាក់ទងអាណាព្យាបាលសិស្សអវត្តមាន",
    },
    // Weekly (ប្រចាំសប្តាហ៍)
    {
      periodType: "weekly",
      title: "Flag Ceremony & Assembly / ពិធីគោរពទង់ជាតិ និងប្រជុំប្រចាំសប្តាហ៍",
    },
    {
      periodType: "weekly",
      title: "Weekly Attendance Summary / បូកសរុបវត្តមានសិស្សប្រចាំសប្តាហ៍",
    },
    {
      periodType: "weekly",
      title: "Cleaning Duty Roster Check / ត្រួតពិនិត្យវេនសម្អាតថ្នាក់ប្រចាំសប្តាហ៍",
    },
    {
      periodType: "weekly",
      title: "Homeroom Announcements / ផ្សព្វផ្សាយសេចក្តីជូនដំណឹងថ្នាក់",
    },
    // Monthly (ប្រចាំខែ)
    {
      periodType: "monthly",
      title: "Monthly Score Sheet & Ranking / បូកសរុបតារាងពិន្ទុ និងចំណាត់ថ្នាក់ប្រចាំខែ",
    },
    {
      periodType: "monthly",
      title: "Parent Report Booklets / សៀវភៅតាមដានការសិក្សា និងមតិអាណាព្យាបាល",
    },
    {
      periodType: "monthly",
      title: "Monthly Class Meeting / ប្រជុំថ្នាក់ប្រចាំខែ និងដោះស្រាយបញ្ហាសិស្ស",
    },
    // Term (ប្រចាំឆមាស)
    {
      periodType: "term",
      title: "Semester Exam Preparation / រៀបចំបញ្ជីឈ្មោះ និងបន្ទប់ប្រឡងឆមាស",
    },
    {
      periodType: "term",
      title: "Semester Grades & Conduct Report / បូកសរុបពិន្ទុ និងវាយតម្លៃសីលធម៌ឆមាស",
    },
    {
      periodType: "term",
      title: "Classroom Inventory & Desk Check / ត្រួតពិនិត្យសម្ភារៈ និងតុកៅអីក្នុងថ្នាក់",
    },
  ];

  return items.map((item, idx) => ({
    id: `hr-starter-${item.periodType}-${idx + 1}`,
    periodType: item.periodType,
    title: item.title,
    isDone: false,
    lastCompletedDate: null,
    sortOrder: idx,
    createdAt: now + idx,
  }));
}

export async function ensureHomeroomStarterChecklists(): Promise<void> {
  const count = await db.homeroomChecklists.count();
  if (count === 0) {
    await db.homeroomChecklists.bulkPut(
      buildStarterHomeroomChecklists(Date.now())
    );
  }
}

export async function createHomeroomChecklistItem(params: {
  periodType: ChecklistPeriod;
  title: string;
}): Promise<HomeroomChecklistItem> {
  const existing = await db.homeroomChecklists
    .where("periodType")
    .equals(params.periodType)
    .toArray();
  const maxOrder = existing.reduce((max, i) => Math.max(max, i.sortOrder), -1);
  const item: HomeroomChecklistItem = {
    id: generateId("hrchk"),
    periodType: params.periodType,
    title: params.title.trim(),
    isDone: false,
    lastCompletedDate: null,
    sortOrder: maxOrder + 1,
    createdAt: Date.now(),
  };
  await db.homeroomChecklists.add(item);
  return item;
}

export async function toggleHomeroomChecklistItem(
  item: HomeroomChecklistItem
): Promise<void> {
  const nextDone = !item.isDone;
  await db.homeroomChecklists.update(item.id, {
    isDone: nextDone,
    lastCompletedDate: nextDone ? getTodayDateISO() : item.lastCompletedDate,
  });
}

export async function deleteHomeroomChecklistItem(id: string): Promise<void> {
  await db.homeroomChecklists.delete(id);
}

export async function resetHomeroomChecklistPeriod(
  periodType: ChecklistPeriod
): Promise<void> {
  await db.homeroomChecklists
    .where("periodType")
    .equals(periodType)
    .modify({ isDone: false });
}

export async function createStudentFollowUp(params: {
  date?: string;
  studentName: string;
  className: string;
  category: StudentFollowUpCategory;
  note: string;
  parentContacted?: boolean;
  actionTaken?: string;
}): Promise<StudentFollowUp> {
  const now = Date.now();
  const entry: StudentFollowUp = {
    id: generateId("sfu"),
    date: params.date || getTodayDateISO(),
    studentName: params.studentName.trim(),
    className: params.className.trim(),
    category: params.category,
    note: params.note.trim(),
    parentContacted: Boolean(params.parentContacted),
    actionTaken: params.actionTaken?.trim() ?? "",
    resolved: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.studentFollowUps.add(entry);
  return entry;
}

export async function updateStudentFollowUp(
  id: string,
  updates: Partial<Omit<StudentFollowUp, "id" | "createdAt">>
): Promise<void> {
  await db.studentFollowUps.update(id, {
    ...updates,
    updatedAt: Date.now(),
  });
}

export async function deleteStudentFollowUp(id: string): Promise<void> {
  await db.studentFollowUps.delete(id);
}
