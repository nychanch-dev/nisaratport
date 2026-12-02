import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Award, Briefcase, Check, ChevronDown, Layers } from 'lucide-react';
import {
  ACHIEVEMENTS,
  CareerMilestone,
  CERTIFICATIONS,
  DIFFERENTIATORS,
  EDUCATION,
  Lang,
  SKILLS_AND_STACK,
} from '../data/portfolioData';

interface CapabilitiesAndExperienceProps {
  lang: Lang;
  milestones: CareerMilestone[];
}

type CredentialTab = 'all' | 'skills' | 'stack' | 'certifications';

export function CapabilitiesAndExperience({
  lang,
  milestones,
}: CapabilitiesAndExperienceProps) {
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(
    milestones[0]?.id ?? null
  );
  const [activeTab, setActiveTab] = useState<CredentialTab>('all');
  const prefersReducedMotion = useReducedMotion();

  const toggleMilestone = (id: string) => {
    setSelectedMilestoneId((prev) => (prev === id ? null : id));
  };

  return (
    <>
      {/* Section 1: Core Differentiators (Beyond Traditional Sales Execution) */}
      <section id="capabilities" className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2 pb-10">
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#EA580C]">
              {lang === 'th' ? 'จุดแข็งที่แตกต่าง' : 'Core Differentiators'}
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B1221]"
              style={{ textWrap: 'balance' }}
            >
              {lang === 'th'
                ? 'มากกว่างานขายแบบเดิม: ลงมือสร้างตั้งแต่โครงสร้างสินค้าจนถึงวันเปิดตัว'
                : 'Beyond Traditional Sales Execution'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
            {DIFFERENTIATORS.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.35,
                  delay: idx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`group rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-6 transition-transform duration-200 hover:-translate-y-1 ${
                  idx < 3
                    ? 'lg:col-span-2'
                    : idx === 3
                      ? 'lg:col-span-3'
                      : 'md:col-span-2 lg:col-span-3'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#EA580C] tabular-nums">
                      {item.index}
                    </span>
                    <span className="h-[1px] w-8 bg-slate-200 group-hover:bg-[#EA580C] transition-colors" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0B1221]">
                    {item.title[lang]}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.description[lang]}
                  </p>
                </div>

                <p className="pt-4 border-t border-slate-100 text-xs font-medium text-slate-500">
                  {item.metric[lang]}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Interactive 16-Year Career Trajectory & Track Record Table */}
      <section id="experience" className="py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-8 border-b border-slate-200">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#EA580C]">
                {lang === 'th' ? 'เส้นทางอาชีพ 16 ปี' : '16-Year Commercial Leadership Evolution'}
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B1221]"
                style={{ textWrap: 'balance' }}
              >
                {lang === 'th'
                  ? 'ประสบการณ์บริหารงานขายองค์กร CX, AI และ SaaS'
                  : 'Enterprise CX, AI & SaaS Track Record'}
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-slate-500">
              {lang === 'th'
                ? 'คลิกแต่ละช่วงเวลาเพื่อดูบทบาทและผลงานสำคัญ'
                : 'Select any milestone below to inspect role impact'}
            </p>
          </div>

          {/* Interactive Accordion Timeline */}
          <div className="space-y-3">
            {milestones.map((milestone) => {
              const isOpen = milestone.id === selectedMilestoneId;
              return (
                <div
                  key={milestone.id}
                  id={`milestone-${milestone.id}`}
                  className={`rounded-2xl border transition-colors duration-200 overflow-hidden ${
                    isOpen
                      ? 'border-[#0B1221] bg-[#F8FAFC] shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleMilestone(milestone.id)}
                    className={`w-full text-left px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#EA580C] ${
                      isOpen ? 'bg-[#0B1221] text-white' : 'bg-white text-[#0B1221] hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 min-w-0">
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            isOpen ? 'text-orange-300' : 'text-[#EA580C]'
                          }`}
                        >
                          {milestone.index}
                        </span>
                        <span
                          className={`font-mono text-xs tabular-nums ${
                            isOpen ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {milestone.period}
                        </span>
                        {milestone.isCurrent && (
                          <span
                            className={`text-[11px] font-semibold ${
                              isOpen ? 'text-orange-300' : 'text-[#EA580C]'
                            }`}
                          >
                            · {lang === 'th' ? 'ปัจจุบัน' : 'Current'}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-display text-base sm:text-lg font-bold truncate">
                          {milestone.company}
                        </h3>
                        <p
                          className={`text-xs sm:text-sm mt-0.5 ${
                            isOpen ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {milestone.role[lang]}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <span
                        className={`text-xs hidden md:inline ${
                          isOpen ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {milestone.focus}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-orange-300' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key={`panel-${milestone.id}`}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { height: 0, opacity: 0 }
                        }
                        animate={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { height: 'auto', opacity: 1 }
                        }
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { height: 0, opacity: 0 }
                        }
                        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="p-5 sm:p-7 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#F8FAFC]">
                          <div className="lg:col-span-5 space-y-4">
                            <div className="space-y-1.5">
                              <p className="text-xs font-semibold text-slate-500">
                                {lang === 'th'
                                  ? 'เทคโนโลยีและผลิตภัณฑ์ที่รับผิดชอบ'
                                  : 'Core Technologies & Focus'}
                              </p>
                              <p className="text-sm font-semibold text-[#0B1221]">
                                {milestone.focus}
                              </p>
                            </div>

                            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                              {milestone.summary[lang]}
                            </p>
                          </div>

                          <div className="lg:col-span-7 lg:pl-6 lg:border-l lg:border-slate-200 space-y-3">
                            <p className="text-xs font-semibold text-[#0B1221]">
                              {lang === 'th'
                                ? 'ความรับผิดชอบและผลงานหลัก'
                                : 'Key Responsibilities & Impact'}
                            </p>
                            <ul className="space-y-2.5">
                              {milestone.highlights[lang].map((point) => (
                                <li
                                  key={point}
                                  className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed"
                                >
                                  <Check
                                    className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>{point}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Enterprise Track Record Summary Table */}
          <div className="pt-4 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-[#0B1221] text-white text-xs font-semibold">
                  <th className="py-3.5 px-5">{lang === 'th' ? 'บริษัท' : 'Company'}</th>
                  <th className="py-3.5 px-5">{lang === 'th' ? 'ตำแหน่ง' : 'Role'}</th>
                  <th className="py-3.5 px-5">
                    {lang === 'th' ? 'เทคโนโลยีและโซลูชันหลัก' : 'Core Technologies & Focus'}
                  </th>
                  <th className="py-3.5 px-5 text-right">{lang === 'th' ? 'ช่วงเวลา' : 'Period'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white text-sm">
                {milestones.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => {
                      setSelectedMilestoneId(row.id);
                      document
                        .getElementById(`milestone-${row.id}`)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className={`transition-colors cursor-pointer ${
                      row.id === selectedMilestoneId ? 'bg-orange-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-4 px-5 font-semibold text-[#0B1221]">
                      {row.company}
                    </td>
                    <td className="py-4 px-5 text-slate-700">{row.role[lang]}</td>
                    <td className="py-4 px-5 text-slate-600">{row.focus}</td>
                    <td
                      className={`py-4 px-5 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                        row.isCurrent ? 'font-semibold text-[#EA580C]' : 'text-slate-500'
                      }`}
                    >
                      {row.period}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: Technical Stack, Skills, Achievements & 12 Verified Certifications */}
      <section id="credentials" className="py-16 lg:py-24 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#EA580C]">
                {lang === 'th'
                  ? 'ความสามารถและใบรับรองมาตรฐาน'
                  : 'Capabilities, Tech Stack & 12 Verified Credentials'}
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B1221]"
                style={{ textWrap: 'balance' }}
              >
                {lang === 'th'
                  ? 'ทักษะเชิงลึก แพลตฟอร์มองค์กร เครื่องมือ AI และใบรับรอง 12 รายการ'
                  : 'Hard Skills, Soft Skills, AI Mastery & 12 Certifications'}
              </h2>
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl self-start lg:self-auto"
              role="tablist"
              aria-label="Credentials tabs"
            >
              {[
                {
                  id: 'all' as CredentialTab,
                  label: { th: 'แสดงทั้งหมด', en: 'Show All' },
                },
                {
                  id: 'skills' as CredentialTab,
                  label: { th: 'ทักษะหลักและผลงาน', en: 'Skills & Achievements' },
                },
                {
                  id: 'stack' as CredentialTab,
                  label: { th: 'แพลตฟอร์มและ AI', en: 'AI & Enterprise Stack' },
                },
                {
                  id: 'certifications' as CredentialTab,
                  label: { th: '12 ใบรับรองและวุฒิการศึกษา', en: '12 Certifications & Edu' },
                },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive ? 'text-white' : 'text-slate-600 hover:text-[#0B1221]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="credentialsTabIndicator"
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                        className="absolute inset-0 bg-[#EA580C] rounded-lg shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label[lang]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-12">
            {(activeTab === 'all' || activeTab === 'skills') && (
              <motion.div
                key="skills"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#EA580C]">01</span>
                  <span className="h-[1px] w-5 bg-[#EA580C]" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-[#0B1221]">
                    {lang === 'th' ? 'ทักษะหลักและผลงานสำคัญ' : 'Skills & Achievements'}
                  </h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Hard Skills */}
                  <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 space-y-5">
                    <div className="flex items-center gap-2.5 text-[#0B1221]">
                      <Briefcase className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                      <h4 className="font-display text-lg font-bold">
                        {lang === 'th' ? 'Hard Skills' : 'Hard Skills'}
                      </h4>
                    </div>
                    <div className="space-y-4">
                      {SKILLS_AND_STACK.hardSkills.map((skill) => (
                        <div key={skill.name.en} className="space-y-1">
                          <p className="text-sm font-semibold text-[#0B1221]">
                            {skill.name[lang]}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {skill.detail[lang]}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Soft Skills */}
                  <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 space-y-5">
                    <div className="flex items-center gap-2.5 text-[#0B1221]">
                      <Layers className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                      <h4 className="font-display text-lg font-bold">
                        {lang === 'th' ? 'Soft Skills' : 'Soft Skills'}
                      </h4>
                    </div>
                    <div className="space-y-4">
                      {SKILLS_AND_STACK.softSkills.map((skill) => (
                        <div key={skill.name.en} className="space-y-1">
                          <p className="text-sm font-semibold text-[#0B1221]">
                            {skill.name[lang]}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {skill.detail[lang]}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Achievements */}
                  <div className="rounded-2xl bg-[#0B1221] text-white p-6 sm:p-7 space-y-5">
                    <div className="flex items-center gap-2.5">
                      <Award className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                      <h4 className="font-display text-lg font-bold">
                        {lang === 'th' ? 'รางวัลและความสำเร็จสำคัญ' : 'Achievements & Milestones'}
                      </h4>
                    </div>
                    <div className="space-y-4">
                      {ACHIEVEMENTS.map((ach) => (
                        <div key={ach.title.en} className="space-y-1 pb-4 border-b border-white/10 last:border-b-0 last:pb-0">
                          <p className="text-sm font-semibold text-orange-300">
                            {ach.title[lang]}
                          </p>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {ach.detail[lang]}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {(activeTab === 'all' || activeTab === 'stack') && (
              <motion.div
                key="stack"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#EA580C]">02</span>
                  <span className="h-[1px] w-5 bg-[#EA580C]" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-[#0B1221]">
                    {lang === 'th' ? 'แพลตฟอร์มองค์กรและเครื่องมือ AI' : 'AI & Enterprise Tech Stack'}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {SKILLS_AND_STACK.aiAndPlatforms.map((group) => (
                    <div
                      key={group.group}
                      className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
                    >
                      <h4 className="font-display text-base font-bold text-[#0B1221] pb-3 border-b border-slate-100">
                        {group.group}
                      </h4>
                      <ul className="space-y-2.5">
                        {group.items.map((tool) => (
                          <li
                            key={tool}
                            className="flex items-center gap-2 text-sm text-slate-700"
                          >
                            <Check className="w-3.5 h-3.5 text-[#EA580C] shrink-0" aria-hidden="true" />
                            <span>{tool}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {(activeTab === 'all' || activeTab === 'certifications') && (
              <motion.div
                key="certifications"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#EA580C]">03</span>
                  <span className="h-[1px] w-5 bg-[#EA580C]" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-[#0B1221]">
                    {lang === 'th' ? 'ใบรับรอง 12 รายการและประวัติการศึกษา' : '12 Verified Certifications & Education'}
                  </h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-6 sm:p-7">
                    <h4 className="font-display text-lg font-bold text-[#0B1221] pb-4 border-b border-slate-200">
                      {lang === 'th'
                        ? 'ใบรับรองความเชี่ยวชาญ 12 รายการ'
                        : '12 Verified Certifications'}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 pt-5">
                      {CERTIFICATIONS.map((cert) => (
                        <div key={cert.index} className="space-y-0.5">
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-[#EA580C] tabular-nums">
                              {cert.index}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{cert.category}</span>
                          </div>
                          <p className="text-sm font-medium text-[#0B1221]">
                            {cert.title}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 space-y-5">
                    <h4 className="font-display text-lg font-bold text-[#0B1221] pb-4 border-b border-slate-200">
                      {lang === 'th' ? 'ประวัติการศึกษา' : 'Education'}
                    </h4>
                    <div className="space-y-5">
                      {EDUCATION.map((edu) => (
                        <div key={edu.school} className="space-y-1">
                          <p className="font-mono text-xs font-semibold text-[#EA580C] tabular-nums">
                            {edu.period}
                          </p>
                          <p className="text-sm font-bold text-[#0B1221]">
                            {edu.school}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {edu.program[lang]}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
