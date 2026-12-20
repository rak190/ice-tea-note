import type { NoteContentDoc, WorkspaceId } from "@/types";

export type NoteTemplateId =
  | "daily-teaching-log"
  | "lesson-plan"
  | "homeroom-log"
  | "class-quiz"
  | "university-lecture";

export interface NoteTemplateDefinition {
  id: NoteTemplateId;
  name: string;
  subtitle: string;
  recommendedWorkspace: WorkspaceId;
  defaultTitle: string;
  defaultTags: string[];
  buildContent: () => NoteContentDoc;
}

function cell(text: string): Record<string, unknown> {
  return {
    type: "tableCell",
    content: [
      text
        ? { type: "paragraph", content: [{ type: "text", text }] }
        : { type: "paragraph" },
    ],
  };
}

function headerCell(text: string): Record<string, unknown> {
  return {
    type: "tableHeader",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  };
}

export const NOTE_TEMPLATES: NoteTemplateDefinition[] = [
  {
    id: "daily-teaching-log",
    name: "Daily Teaching Journal",
    subtitle: "Subject & Homeroom — Everyday class recap, stopped-at & tomorrow prep",
    recommendedWorkspace: "teaching",
    defaultTitle: `Daily Teaching Log / កំណត់ត្រាបង្រៀនប្រចាំថ្ងៃ (${new Date().toISOString().slice(0, 10)})`,
    defaultTags: ["daily-log", "teaching", "ប្រចាំថ្ងៃ"],
    buildContent: () => ({
      type: "doc",
      plainText:
        "Daily Teaching Journal កំណត់ត្រាបង្រៀនប្រចាំថ្ងៃ Classes Taught Today Stopped At Homework Homeroom Notes Tomorrow Prep",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [
            {
              type: "text",
              text: "Daily Teaching Journal / កំណត់ត្រាបង្រៀនប្រចាំថ្ងៃ",
            },
          ],
        },
        {
          type: "table",
          content: [
            {
              type: "tableRow",
              content: [
                headerCell("Period / ម៉ោង"),
                headerCell("Class / ថ្នាក់"),
                headerCell("Lesson / មេរៀន"),
                headerCell("Stopped At / ត្រឹមចំណុច"),
                headerCell("Homework / កិច្ចការផ្ទះ"),
              ],
            },
            {
              type: "tableRow",
              content: [
                cell("P1"),
                cell("8A"),
                cell(""),
                cell(""),
                cell(""),
              ],
            },
            {
              type: "tableRow",
              content: [
                cell("P2"),
                cell("8B"),
                cell(""),
                cell(""),
                cell(""),
              ],
            },
            {
              type: "tableRow",
              content: [
                cell("P3"),
                cell("9A"),
                cell(""),
                cell(""),
                cell(""),
              ],
            },
          ],
        },
        {
          type: "heading",
          attrs: { level: 3 },
          content: [
            {
              type: "text",
              text: "Homeroom & Student Notes — កំណត់សម្គាល់គ្រូបន្ទុកថ្នាក់",
            },
          ],
        },
        {
          type: "taskList",
          content: [
            {
              type: "taskItem",
              attrs: { checked: false },
              content: [
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      text: "Attendance recorded & absent parents notified / ស្រង់វត្តមាន និងទាក់ទងអាណាព្យាបាល",
                    },
                  ],
                },
              ],
            },
            {
              type: "taskItem",
              attrs: { checked: false },
              content: [
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      text: "Prepare slides / worksheets for tomorrow / រៀបចំឯកសារបង្រៀនសម្រាប់ថ្ងៃស្អែក",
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
                  marks: [{ type: "bold" }],
                  text: "Adjustments for Tomorrow (កែសម្រួលសម្រាប់ថ្ងៃស្អែក): ",
                },
                {
                  type: "text",
                  text: "Review tricky concepts from today's exercise before starting the next section.",
                },
              ],
            },
          ],
        },
      ],
    }),
  },
  {
    id: "lesson-plan",
    name: "Lesson Plan & Class Progress",
    subtitle: "Subject Teacher — Objectives, 8A/8B/8C tracker & teaching notes",
    recommendedWorkspace: "teaching",
    defaultTitle: "Lesson Plan / ផែនការបង្រៀន",
    defaultTags: ["lesson-plan", "teaching", "ផែនការបង្រៀន"],
    buildContent: () => ({
      type: "doc",
      plainText:
        "Lesson Plan ផែនការបង្រៀន Learning Objectives គោលបំណងមេរៀន Materials Class Progress Tracker 8A 8B 8C Teaching Notes Key Points",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Lesson Plan / ផែនការបង្រៀន" }],
        },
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
                  text: "Learning Objectives (គោលបំណងមេរៀន): ",
                },
                {
                  type: "text",
                  text: "សិស្សអាចពន្យល់គំនិតសំខាន់ៗនៃមេរៀន និងអនុវត្តលំហាត់ដោយខ្លួនឯងបានត្រឹមត្រូវ។",
                },
              ],
            },
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "Materials (សម្ភារៈបង្រៀន): ",
                },
                {
                  type: "text",
                  text: "Textbook, Slides / Projector, Worksheet",
                },
              ],
            },
          ],
        },
        {
          type: "heading",
          attrs: { level: 3 },
          content: [
            {
              type: "text",
              text: "Class Progress Tracker — តាមដានវឌ្ឍនភាពតាមថ្នាក់",
            },
          ],
        },
        {
          type: "table",
          content: [
            {
              type: "tableRow",
              content: [
                headerCell("Class (ថ្នាក់)"),
                headerCell("Date Taught (ថ្ងៃបង្រៀន)"),
                headerCell("Stopped At / Page (ត្រឹមទំព័រ/ចំណុច)"),
                headerCell("Homework (កិច្ចការផ្ទះ)"),
                headerCell("Done"),
              ],
            },
            {
              type: "tableRow",
              content: [
                cell("8A"),
                cell(""),
                cell("Page / ចំណុច ..."),
                cell(""),
                cell("☐"),
              ],
            },
            {
              type: "tableRow",
              content: [
                cell("8B"),
                cell(""),
                cell("Page / ចំណុច ..."),
                cell(""),
                cell("☐"),
              ],
            },
            {
              type: "tableRow",
              content: [
                cell("8C"),
                cell(""),
                cell("Page / ចំណុច ..."),
                cell(""),
                cell("☐"),
              ],
            },
          ],
        },
        {
          type: "heading",
          attrs: { level: 3 },
          content: [
            {
              type: "text",
              text: "Teaching Notes & Key Points — កំណត់សម្គាល់ការបង្រៀន",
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
                      text: "Warm-up / Review previous lesson (រំលឹកមេរៀនចាស់ ៥ នាទី)",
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
                      text: "Core explanation & examples (ពន្យល់មេរៀនថ្មី និងឧទាហរណ៍)",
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
                      text: "Class practice & wrap-up Q&A (លំហាត់អនុវត្ត និងសំណួរចម្លើយ)",
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    }),
  },
  {
    id: "homeroom-log",
    name: "Homeroom Weekly Log",
    subtitle: "Homeroom Teacher — Announcements, student follow-up & reminders",
    recommendedWorkspace: "teaching",
    defaultTitle: "Homeroom Weekly Log / កំណត់ត្រាថ្នាក់ប្រចាំសប្តាហ៍",
    defaultTags: ["homeroom", "weekly-log", "កំណត់ត្រាថ្នាក់"],
    buildContent: () => ({
      type: "doc",
      plainText:
        "Homeroom Weekly Log កំណត់ត្រាថ្នាក់ប្រចាំសប្តាហ៍ Weekly Announcements សេចក្តីជូនដំណឹង Student Follow-Up Observations Parent Contacted Action Taken Urgent Reminders ការងារបន្ទាន់",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [
            {
              type: "text",
              text: "Homeroom Weekly Log / កំណត់ត្រាថ្នាក់ប្រចាំសប្តាហ៍",
            },
          ],
        },
        {
          type: "heading",
          attrs: { level: 3 },
          content: [
            {
              type: "text",
              text: "Weekly Announcements (សេចក្តីជូនដំណឹង)",
            },
          ],
        },
        {
          type: "taskList",
          content: [
            {
              type: "taskItem",
              attrs: { checked: false },
              content: [
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      text: "Check weekly attendance & uniform (ពិនិត្យវត្តមាន និងឯកសណ្ឋានសិស្ស)",
                    },
                  ],
                },
              ],
            },
            {
              type: "taskItem",
              attrs: { checked: false },
              content: [
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      text: "Share upcoming exam / school event schedule (ជូនដំណឹងកាលវិភាគប្រឡង ឬកម្មវិធីសាលា)",
                    },
                  ],
                },
              ],
            },
            {
              type: "taskItem",
              attrs: { checked: false },
              content: [
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      text: "Collect permission slips / parent signatures (ប្រមូលលិខិតអនុញ្ញាតពីអាណាព្យាបាល)",
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "heading",
          attrs: { level: 3 },
          content: [
            {
              type: "text",
              text: "Student Follow-Up & Observations — ការតាមដានសិស្ស",
            },
          ],
        },
        {
          type: "table",
          content: [
            {
              type: "tableRow",
              content: [
                headerCell("Student Name (ឈ្មោះសិស្ស)"),
                headerCell("Note / Behavior (កំណត់សម្គាល់)"),
                headerCell("Parent Contacted?"),
                headerCell("Action Taken"),
              ],
            },
            {
              type: "tableRow",
              content: [cell(""), cell(""), cell("No / Yes"), cell("")],
            },
            {
              type: "tableRow",
              content: [cell(""), cell(""), cell("No / Yes"), cell("")],
            },
          ],
        },
        {
          type: "calloutBlock",
          attrs: { variant: "warning" },
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "Urgent Reminders / ការងារបន្ទាន់៖ ",
                },
                {
                  type: "text",
                  text: "កត់ត្រាការងារសំខាន់ៗដែលត្រូវដោះស្រាយ ឬរាយការណ៍ទៅការិយាល័យសិក្សាក្នុងសប្តាហ៍នេះ។",
                },
              ],
            },
          ],
        },
      ],
    }),
  },
  {
    id: "class-quiz",
    name: "Classroom Quiz / Review Sheet",
    subtitle: "3 collapsible Q&A Toggle blocks for live class reveal or PDF",
    recommendedWorkspace: "teaching",
    defaultTitle: "Class Review / សំណួររំលឹកមេរៀន",
    defaultTags: ["quiz", "review", "សំណួររំលឹក"],
    buildContent: () => ({
      type: "doc",
      plainText:
        "Class Review សំណួររំលឹកមេរៀន Question 1 សំណួរទី ១ Question 2 សំណួរទី ២ Question 3 សំណួរទី ៣",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [
            {
              type: "text",
              text: "Class Review / សំណួររំលឹកមេរៀន",
            },
          ],
        },
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Use ",
            },
            {
              type: "text",
              marks: [{ type: "bold" }],
              text: "Focus Mode",
            },
            {
              type: "text",
              text: " to project these questions on screen and reveal each answer one by one, or export to A4 PDF for classroom handouts.",
            },
          ],
        },
        {
          type: "toggleBlock",
          attrs: {
            summary: "Question 1 / សំណួរទី ១ — Write your first question here...",
            isOpen: false,
          },
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "Answer (ចម្លើយ): ",
                },
                {
                  type: "text",
                  text: "សរសេរចម្លើយ និងការពន្យល់ខ្លីៗនៅទីនេះ។",
                },
              ],
            },
          ],
        },
        {
          type: "toggleBlock",
          attrs: {
            summary: "Question 2 / សំណួរទី ២ — Write your second question here...",
            isOpen: false,
          },
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "Answer (ចម្លើយ): ",
                },
                {
                  type: "text",
                  text: "សរសេរចម្លើយ និងឧទាហរណ៍បញ្ជាក់នៅទីនេះ។",
                },
              ],
            },
          ],
        },
        {
          type: "toggleBlock",
          attrs: {
            summary: "Question 3 / សំណួរទី ៣ — Write your third question here...",
            isOpen: false,
          },
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  marks: [{ type: "bold" }],
                  text: "Answer (ចម្លើយ): ",
                },
                {
                  type: "text",
                  text: "សរសេរចម្លើយសង្ខេបសម្រាប់សិស្សកត់ត្រា។",
                },
              ],
            },
          ],
        },
      ],
    }),
  },
  {
    id: "university-lecture",
    name: "University Lecture Note",
    subtitle: "IT Study — Key concepts, code/diagram block & Exam Tip callout",
    recommendedWorkspace: "university",
    defaultTitle: "Lecture Notes / កំណត់ត្រាមេរៀន",
    defaultTags: ["lecture", "university", "មេរៀន"],
    buildContent: () => ({
      type: "doc",
      plainText:
        "Key Concepts គំនិតសំខាន់ៗ Code Diagram Example Exam Tip ចំណាំប្រឡង",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [
            {
              type: "text",
              text: "Key Concepts — គំនិតសំខាន់ៗ",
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
                      text: "Core Concept 1: ",
                    },
                    {
                      type: "text",
                      text: "ពន្យល់គំនិតសំខាន់ជាភាសាខ្មែរ និងអង់គ្លេស...",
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
                      text: "Core Concept 2: ",
                    },
                    {
                      type: "text",
                      text: "កត់ត្រាទំនាក់ទំនង ឬករណីប្រើប្រាស់ជាក់ស្តែង...",
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "heading",
          attrs: { level: 3 },
          content: [
            {
              type: "text",
              text: "Code / Diagram Example",
            },
          ],
        },
        {
          type: "codeBlock",
          attrs: { language: "python" },
          content: [
            {
              type: "text",
              text: "# Paste lecture code snippet or type /mermaid for a diagram\ndef example():\n    pass",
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
                  text: "កត់ត្រាចំណុចសំខាន់ដែលគ្រូបញ្ជាក់ថាចេញប្រឡង (Highlight key terms to quiz yourself in Study Mode)។",
                },
              ],
            },
          ],
        },
      ],
    }),
  },
];

export function getNoteTemplateById(
  id: NoteTemplateId
): NoteTemplateDefinition | undefined {
  return NOTE_TEMPLATES.find((t) => t.id === id);
}
