'use client';

import React from 'react';
import { ExternalLink, MonitorPlay } from 'lucide-react';
import type { DesignSet } from '@/lib/designScreens';

/** แสดงภาพขั้นตอนการทำงาน (มีคำอธิบายสำหรับ Dev อยู่ใต้ภาพ) ของ Requirement หนึ่งข้อ */
export default function DesignScreensPanel({ design }: { design: DesignSet }) {
  const anchor = (i: number) => `design-step-${i + 1}`;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-line bg-sky-50/60 p-4 flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-bold text-slate-900">{design.name}</div>
          <div className="text-sm text-slate-600">
            {design.steps.length} ขั้นตอน · ข้อมูลในภาพเป็นข้อมูลตัวอย่าง จุดที่ยังรอยืนยันอยู่ในแถบสีเหลืองใต้ภาพ
          </div>
        </div>
        <a href={design.mockup} target="_blank" rel="noopener noreferrer" className="btn-primary">
          <MonitorPlay className="w-4 h-4" aria-hidden />
          เปิด Mockup
        </a>
      </div>

      <nav className="flex flex-wrap gap-2" aria-label="เลือกขั้นตอน">
        {design.steps.map((step, i) => (
          <button
            key={step.src}
            type="button"
            title={step.title || `Step ${i + 1}`}
            onClick={() => document.getElementById(anchor(i))?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="h-9 min-w-9 px-2 rounded-lg border border-line bg-white text-sm font-semibold text-slate-700 hover:border-jiffy-blue hover:text-jiffy-blue"
          >
            {i + 1}
          </button>
        ))}
      </nav>

      {design.steps.map((step, i) => {
        const src = `${step.src}?v=${design.version}`;
        const label = `Step ${i + 1}/${design.steps.length}${step.title ? ` · ${step.title}` : ''}`;
        return (
          <figure key={step.src} id={anchor(i)} className="space-y-1.5">
            <figcaption className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-800">{label}</span>
              <a
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-semibold text-jiffy-blue hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                เปิดภาพขนาดจริง
              </a>
            </figcaption>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={label} loading="lazy" className="w-full h-auto min-h-40 rounded-xl border border-line bg-slate-100" />
          </figure>
        );
      })}
    </div>
  );
}
