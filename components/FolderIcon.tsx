"use client";

import {
  Atom,
  BookBookmark,
  Brain,
  Calculator,
  Chalkboard,
  ChalkboardTeacher,
  Code,
  Cpu,
  Database,
  Flask,
  FolderSimple,
  Globe,
  GraduationCap,
  Notebook,
  Star,
  TerminalWindow,
  Translate,
  UsersThree,
  type IconProps,
} from "@phosphor-icons/react";

export const SUBJECT_ICON_OPTIONS = [
  { id: "Brain", label: "Critical / AI" },
  { id: "Code", label: "Programming" },
  { id: "Cpu", label: "DSA / Hardware" },
  { id: "Database", label: "Database" },
  { id: "Globe", label: "Web / Network" },
  { id: "BookBookmark", label: "Course / Book" },
  { id: "Translate", label: "Languages" },
  { id: "Calculator", label: "Math" },
  { id: "Chalkboard", label: "Classroom" },
  { id: "UsersThree", label: "Homeroom" },
  { id: "Flask", label: "Lab / Science" },
  { id: "TerminalWindow", label: "ICT / CLI" },
  { id: "Atom", label: "Physics / Core" },
  { id: "Notebook", label: "Notebook" },
  { id: "FolderSimple", label: "Folder" },
  { id: "Star", label: "Elective" },
] as const;

export const SUBJECT_COLOR_OPTIONS = [
  { value: "#3b82f6", label: "Blue" },
  { value: "#8b5cf6", label: "Violet" },
  { value: "#06b6d4", label: "Cyan" },
  { value: "#10b981", label: "Emerald" },
  { value: "#f59e0b", label: "Amber" },
  { value: "#f43f5e", label: "Rose" },
  { value: "#6366f1", label: "Indigo" },
  { value: "#ec4899", label: "Pink" },
] as const;

interface FolderIconProps extends IconProps {
  iconName: string;
}

export function FolderIcon({
  iconName,
  weight = "duotone",
  ...props
}: FolderIconProps) {
  switch (iconName) {
    case "GraduationCap":
    case "graduation-cap":
      return <GraduationCap weight={weight} {...props} />;
    case "ChalkboardTeacher":
      return <ChalkboardTeacher weight={weight} {...props} />;
    case "Brain":
    case "brain":
      return <Brain weight={weight} {...props} />;
    case "Code":
    case "code-2":
      return <Code weight={weight} {...props} />;
    case "Cpu":
    case "cpu":
    case "binary":
      return <Cpu weight={weight} {...props} />;
    case "Database":
    case "database":
      return <Database weight={weight} {...props} />;
    case "Globe":
    case "globe":
      return <Globe weight={weight} {...props} />;
    case "BookBookmark":
    case "book-open":
      return <BookBookmark weight={weight} {...props} />;
    case "Translate":
      return <Translate weight={weight} {...props} />;
    case "Calculator":
      return <Calculator weight={weight} {...props} />;
    case "Chalkboard":
      return <Chalkboard weight={weight} {...props} />;
    case "UsersThree":
      return <UsersThree weight={weight} {...props} />;
    case "Flask":
      return <Flask weight={weight} {...props} />;
    case "TerminalWindow":
    case "terminal":
      return <TerminalWindow weight={weight} {...props} />;
    case "Atom":
      return <Atom weight={weight} {...props} />;
    case "Notebook":
      return <Notebook weight={weight} {...props} />;
    case "Star":
    case "sparkles":
      return <Star weight={weight} {...props} />;
    case "FolderSimple":
    default:
      return <FolderSimple weight={weight} {...props} />;
  }
}

interface FolderIconBadgeProps {
  iconName: string;
  color: string;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Colorful 2D duotone icon inside a soft-tinted rounded-lg badge
 * designed for high contrast in both Dark and Light Theme Studio themes.
 */
export function FolderIconBadge({
  iconName,
  color,
  size = "sm",
  className = "",
}: FolderIconBadgeProps) {
  const boxSize = size === "md" ? "h-8 w-8 rounded-xl" : "h-6 w-6 rounded-lg";
  const iconSize = size === "md" ? 18 : 14;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border ${boxSize} ${className}`}
      style={{
        backgroundColor: `${color}1e`,
        borderColor: `${color}3d`,
        color,
      }}
    >
      <FolderIcon iconName={iconName} size={iconSize} weight="duotone" />
    </span>
  );
}
