import manifest from './designScreens.json';

export interface DesignStep {
  src: string;
  title: string;
}

export interface DesignSet {
  name: string;
  mockup: string;
  version: number;
  steps: DesignStep[];
}

const DESIGNS: Record<string, DesignSet> = manifest;

/** จับคู่ Requirement กับแบบหน้าจอด้วยรหัส DSD (BR-xx-xx-xx) ในชื่อหัวข้อ */
export function findDesignSet(title: string): DesignSet | null {
  const code = title.match(/BR-\d{2}-\d{2}-\d{2}/)?.[0];
  return code ? (DESIGNS[code] ?? null) : null;
}
