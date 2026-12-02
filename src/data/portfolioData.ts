export type Lang = 'th' | 'en';

export type PortfolioCategory = 'all' | 'product' | 'branding' | 'campaigns' | 'events';

export interface BilingualText {
  th: string;
  en: string;
}

export interface PortfolioDeliverable {
  label: BilingualText;
  detail: BilingualText;
}

export interface PortfolioMediaItem {
  src: string;
  type?: 'image' | 'video';
  poster?: string;
  caption: BilingualText;
}

export interface PortfolioProject {
  id: string;
  index: string;
  category: Exclude<PortfolioCategory, 'all'>;
  categoryLabel: BilingualText;
  client: string;
  year: string;
  title: BilingualText;
  summary: BilingualText;
  impact: BilingualText;
  coverImage: string;
  coverType?: 'image' | 'video';
  coverPoster?: string;
  images: PortfolioMediaItem[];
  deliverables: PortfolioDeliverable[];
  gridSpan: 'featured' | 'tall' | 'standard';
}

export interface CareerMilestone {
  id: string;
  index: string;
  period: string;
  company: string;
  role: BilingualText;
  focus: string;
  summary: BilingualText;
  highlights: { th: string[]; en: string[] };
  isCurrent?: boolean;
}

export interface Differentiator {
  id: string;
  index: string;
  title: BilingualText;
  description: BilingualText;
  metric: BilingualText;
}

export const PROFILE = {
  name: {
    th: 'นิสารัตน์ เฉ่งทอง',
    en: 'Nisarat Chengthong',
  },
  shortBrand: 'Nisarat Chengthong',
  role: {
    th: 'Sales Account Manager · นักพัฒนาผลิตภัณฑ์ 0-to-1 และกลยุทธ์ B2B Tech',
    en: 'Sales Account Manager · Senior B2B Tech Sales & 0-to-1 Product Builder',
  },
  headline: {
    th: 'ขับเคลื่อนยอดขาย B2B และสร้างผลิตภัณฑ์เทคโนโลยีจากศูนย์สู่ตลาดจริง',
    en: 'Driving B2B Commercial Growth & Building Tech Products From 0 to 1',
  },
  lead: {
    th: 'ประสบการณ์กว่า 16 ปีในสายงานขายเชิงกลยุทธ์ และ 7 ปีในกลุ่มเทคโนโลยี CX, AI และ SaaS ผสานทักษะตั้งแต่การออกแบบผลิตภัณฑ์ สร้างระบบ AppSheet CRM งานแบรนดิ้ง ไปจนถึงการปิดดีลระดับองค์กรแบบครบวงจร',
    en: '16+ years leading commercial growth and 7+ years specializing in CX, AI, and SaaS: combining 0-to-1 product architecture, custom AppSheet CRM engineering, brand design, and enterprise deal closing.',
  },
  location: {
    th: 'กรุงเทพมหานคร, ประเทศไทย',
    en: 'Bangkok, Thailand',
  },
  phone: '062-396-8880',
  email: 'nisa.che@hotmail.com',
  portrait: '/assets/portfolio/portrait.png',
  cvPdf: '/assets/aistudio/CV_Miss_Nisarat_Chengthong20260824-1-1-1_4bf01909.pdf',
};

export const KPI_METRICS = [
  {
    value: '16+',
    numericEnd: 16,
    suffix: '+',
    label: {
      th: 'ปีในสายงาน B2B Sales และผู้นำเชิงพาณิชย์',
      en: 'Years in B2B Sales & Commercial Leadership',
    },
  },
  {
    value: '7+',
    numericEnd: 7,
    suffix: '+',
    label: {
      th: 'ปีที่เชี่ยวชาญด้าน CX, AI และ SaaS',
      en: 'Years Specializing in CX, AI & SaaS',
    },
  },
  {
    value: '360°',
    numericEnd: 360,
    suffix: '°',
    label: {
      th: 'การลงมือทำครบวงจร Product, CRM, Design & Procurement',
      en: 'Product, CRM, Design & Procurement Execution',
    },
  },
  {
    value: '12',
    numericEnd: 12,
    suffix: '',
    label: {
      th: 'ใบรับรองด้าน AI, AWS และภาวะผู้นำ',
      en: 'Verified AI, AWS & Leadership Credentials',
    },
  },
];

export const DIFFERENTIATORS: Differentiator[] = [
  {
    id: 'product-builder',
    index: '01',
    title: {
      th: '0-to-1 Product Builder',
      en: '0-to-1 Product Builder',
    },
    description: {
      th: 'วางโครงสร้างแพ็กเกจซอฟต์แวร์ SaaS และ AI Vision จากศูนย์ พร้อมกำหนดโมเดลราคาและโปรโมชันที่ตอบโจทย์ตลาดจริง',
      en: 'Conceived AI Vision and HR SaaS products from scratch, defining feature tiers, commercial pricing, and go-to-market launches.',
    },
    metric: {
      th: 'EC VisionMark & EC AI-HR',
      en: 'EC VisionMark & EC AI-HR',
    },
  },
  {
    id: 'crm-architect',
    index: '02',
    title: {
      th: 'AppSheet CRM Architect',
      en: 'AppSheet CRM Architect',
    },
    description: {
      th: 'ออกแบบและสร้างระบบ Sales CRM ด้วย AppSheet พร้อมฐานข้อมูล 5 ตารางเชื่อมโยง และแดชบอร์ด KPI แบบเรียลไทม์',
      en: 'Engineered an operational sales CRM from scratch with 5 relational data tables and executive KPI revenue dashboards.',
    },
    metric: {
      th: '5 Relational Tables · Live KPI',
      en: '5 Relational Tables · Live KPI',
    },
  },
  {
    id: 'brand-procurement',
    index: '03',
    title: {
      th: 'Brand & Event Procurement',
      en: 'Brand & Event Procurement',
    },
    description: {
      th: 'ออกแบบโลโก้ โบรชัวร์ โรลอัพ สื่อโปรโมต และวิดีโอแนะนำสินค้า ควบคู่กับการคัดเลือกซัพพลายเออร์และจัดบูธแสดงสินค้า',
      en: 'Designed brand identities, roll-up banners, brochures, and video reels while managing exhibition booth vendor procurement.',
    },
    metric: {
      th: 'End-to-End Launch Ownership',
      en: 'End-to-End Launch Ownership',
    },
  },
  {
    id: 'system-qa',
    index: '04',
    title: {
      th: 'Hands-On System QA & Coaching',
      en: 'Hands-On System QA & Coaching',
    },
    description: {
      th: 'ทดสอบระบบจริง (UAT) ก่อนส่งมอบ ควบคู่การสาธิตโซลูชันให้ลูกค้าองค์กร และโค้ชชิ่งทีมขาย B2B ให้ปิดดีลได้อย่างมั่นใจ',
      en: 'Conducted direct UAT testing, live enterprise client demos, and mentored B2B sales teams across the full pipeline.',
    },
    metric: {
      th: '100% Self-Sourced Pipeline',
      en: '100% Self-Sourced Pipeline',
    },
  },
  {
    id: 'workflow-ui-mockup',
    index: '05',
    title: {
      th: 'Business Workflow Design & UI Mockup',
      en: 'Business Workflow Design & UI Mockup',
    },
    description: {
      th: 'ออกแบบสถาปัตยกรรมเวิร์กโฟลว์การทำงานจริงจาก Pain Point ทางธุรกิจอย่างครบวงจร ทั้งการแปลงตรรกะระบบเป็นภาพ Mockup ด้วยเครื่องมือ AI และประสานงานร่วมกับนักพัฒนาในการปรับแต่งโค้ดใช้งานจริง',
      en: 'Independently architecting end-to-end operational workflows from real business pain points, translating logic into visual mockups via AI tools and collaborating with developers on technical execution.',
    },
    metric: {
      th: 'Self-Initiated R&D · End-to-End ERP',
      en: 'Self-Initiated R&D · End-to-End ERP',
    },
  },
];

export const OMNICHANNEL_WORKFLOW_PROJECT: PortfolioProject = {
  id: 'omnichannel-erp-workflow',
  index: '09',
  category: 'product',
  categoryLabel: {
    th: 'Original Workflow Design • AI UI Mockup • Self-Initiated R&D',
    en: 'Original Workflow Design • AI UI Mockup • Self-Initiated R&D',
  },
  client: 'Self-Initiated R&D',
  year: '2026',
  title: {
    th: 'End-to-End B2B/B2C Omnichannel Commerce & ERP Workflow',
    en: 'End-to-End B2B/B2C Omnichannel Commerce & ERP Workflow',
  },
  summary: {
    th: 'ริเริ่มคิดค้นและออกแบบสถาปัตยกรรมเวิร์กโฟลว์ธุรกิจแบบครบวงจรเพื่อแก้ปัญหาคอขวดในการปฏิบัติงานจริง ครอบคลุมหน้าร้านออนไลน์ B2B/B2C, ระบบขายหน้าร้าน POS, ไปป์ไลน์ลูกค้าองค์กร B2B, คลังสินค้าหลายช่องทาง, การจัดซื้อและใบสั่งซื้อ (PO), การจัดส่งและเอกสาร 100x150mm / Packing List, ระบบบัญชีและภาษีอัตโนมัติ (E-Tax และหัก ณ ที่จ่าย 50 ทวิ) รวมถึงการควบคุมสิทธิ์ตามบทบาท (RBAC) โดยใช้เครื่องมือ AI สร้าง UI Mockup จากตรรกะการทำงานที่ออกแบบเอง และร่วมมือกับนักพัฒนาในการปรับแต่งโค้ด',
    en: 'Independently conceptualized and designed end-to-end business workflows to solve real operational bottlenecks, covering B2B/B2C e-commerce storefronts, POS terminals, B2B corporate lead pipelines, multi-channel inventory, procurement & POs, courier fulfillment (100x150mm shipping labels & packing lists), accounting/tax automation (E-Tax & WHT 50 Tawi), and role-based access control (RBAC). Used AI tools to generate visual UI mockups from my workflow logic and collaborated with a developer for code refinement.',
  },
  impact: {
    th: '12 หน้าจอเวิร์กโฟลว์ครบวงจร · Storefront, POS, CRM, คลัง, PO, จัดส่ง, E-Tax, 50 ทวิ และ RBAC',
    en: '12 End-to-End Screens · Storefront, POS, CRM, Inventory, PO, Shipping, E-Tax & RBAC',
  },
  coverImage: '/assets/workflow/01_storefront.png',
  images: [
    {
      src: '/assets/workflow/01_storefront.png',
      caption: {
        th: 'หน้าร้านออนไลน์ (B2B & B2C): รองรับทั้งลูกค้าบุคคลและคำสั่งซื้อองค์กร เชื่อมสต็อก ERP แบบเรียลไทม์พร้อมออกใบกำกับภาษี E-Tax อัตโนมัติ',
        en: 'Customer Storefront (B2B & B2C): Supports individual and corporate orders with real-time ERP inventory sync and automated E-Tax invoicing.',
      },
    },
    {
      src: '/assets/workflow/02_dashboard.png',
      caption: {
        th: 'แดชบอร์ดผู้บริหาร: ภาพรวมรายได้ ต้นทุน กำไรสุทธิ และสัดส่วนยอดขายแยกตามช่องทาง (B2B องค์กร, POS หน้าร้าน, อีคอมเมิร์ซ) แบบเรียลไทม์',
        en: 'Executive Dashboard: Real-time overview of revenue, costs, net profit, and channel distribution (B2B Corporate, POS, Online E-Commerce).',
      },
    },
    {
      src: '/assets/workflow/03_crm.png',
      caption: {
        th: 'ระบบ CRM ลูกค้าองค์กร (B2B): บริหาร Sales Pipeline พร้อมคาดการณ์รายได้ถ่วงน้ำหนัก ส่วนลดตามระดับองค์กร และติดตามระยะเวลาปิดดีล',
        en: 'B2B Corporate CRM: Sales pipeline management featuring weighted revenue forecasting, custom tier discounts, and sales cycle tracking.',
      },
    },
    {
      src: '/assets/workflow/04_pos.png',
      caption: {
        th: 'ระบบขายหน้าร้าน Omnichannel POS: รองรับการขายปลีกและองค์กร เชื่อมตัดสต็อกคลังหลักทันทีพร้อมออกใบกำกับภาษีเต็มรูปแบบ',
        en: 'Omnichannel POS Terminal: Retail & corporate point-of-sale synced with main inventory and full tax invoice generation.',
      },
    },
    {
      src: '/assets/workflow/05_accounting.png',
      caption: {
        th: 'เวิร์กโฟลว์บัญชีและภาษี: บันทึกค่าใช้จ่าย คำนวณภาษีซื้ออัตโนมัติ และออกหนังสือรับรองหัก ณ ที่จ่าย (50 ทวิ) ครบจบในระบบ',
        en: 'Accounting & Tax Workflow: Expense tracking with automated Input VAT calculation and Withholding Tax (50 Tawi) certificate generation.',
      },
    },
    {
      src: '/assets/workflow/06_rbac.png',
      caption: {
        th: 'ระบบจัดการพนักงานและสิทธิ์ (RBAC): กำหนดสิทธิ์เข้าถึงข้อมูลระดับโมดูลครอบคลุม 9 โมดูลหลักของ ERP เพื่อความปลอดภัยข้อมูลองค์กร',
        en: 'Staff & Permission Control (RBAC): Granular role-based access governance across 9 ERP modules for organizational data security.',
      },
    },
    {
      src: '/assets/workflow/07_inventory.png',
      caption: {
        th: 'การควบคุมสต็อกหลายช่องทาง (WMS): จัดสรรสต็อกระหว่างคลังกลาง คลัง B2B หน้าร้าน POS และออนไลน์แบบเรียลไทม์ พร้อมแจ้งเตือนจุดสั่งซื้อซ้ำอัตโนมัติ',
        en: 'Multi-Channel Inventory & Stock Control: Real-time stock pool allocation across Central, B2B Reserve, POS Retail, and E-Commerce with auto reorder alerts.',
      },
    },
    {
      src: '/assets/workflow/08_procurement.png',
      caption: {
        th: 'ระบบจัดซื้อและใบสั่งซื้อ (PO): คำนวณรายการสินค้าถึงจุดสั่งซื้ออัตโนมัติ ออก PO ถึงซัพพลายเออร์ และลงบัญชีเจ้าหนี้พร้อมภาษีซื้อ (Input VAT) ทันทีเมื่อรับของ',
        en: 'Procurement, Purchase Orders (PO) & Suppliers: Auto-calculated reorder recommendations, vendor PO issuance, and automated AP & Input VAT posting.',
      },
    },
    {
      src: '/assets/workflow/09_shipping_rma.png',
      caption: {
        th: 'ระบบจัดส่ง ขนส่ง และเคลมสินค้า (RMA): เชื่อมต่อขนส่ง (DHL, Kerry, Flash) อัปเดตเลข Tracking แจ้งเตือนลูกค้าผ่าน LINE OA และสั่งพิมพ์ใบปะหน้า/ใบจัดส่งในจุดเดียว',
        en: 'Shipping, Couriers & RMA Dispatch: Unified carrier tracking (DHL, Kerry, Flash), automated LINE OA alerts, and one-click label & packing generation.',
      },
    },
    {
      src: '/assets/workflow/10_shipping_label.png',
      caption: {
        th: 'พิมพ์ใบปะหน้าพัสดุ 100×150mm: สร้างบาร์โค้ดจัดส่ง ข้อมูลผู้ส่ง/ผู้รับองค์กร จำนวนกล่อง น้ำหนัก และเลขที่เอกสาร E-Tax อัตโนมัติพร้อมสั่งพิมพ์หรือ PDF',
        en: '100×150mm Shipping Label Generation: Automated thermal dispatch labels with barcode, consignee details, carton weight, and linked E-Tax reference.',
      },
    },
    {
      src: '/assets/workflow/11_packing_list.png',
      caption: {
        th: 'ใบจัดเตรียมสินค้าและใบส่งของ (A4 Packing List): เอกสารตรวจนับ SKU ก่อนปล่อยรถขนส่ง ระบุจุดกระจายสินค้า ข้อมูลขนส่ง และช่องลงนามผู้ส่ง-ผู้รับครบถ้วน',
        en: 'A4 Packing List & Delivery Note: Structured warehouse dispatch document featuring SKU QC checklists, freight metadata, and receiver sign-off.',
      },
    },
    {
      src: '/assets/workflow/12_etax_invoice.png',
      caption: {
        th: 'ใบกำกับภาษีและใบเสร็จรับเงินอิเล็กทรอนิกส์ (E-Tax Invoice): ออกเอกสาร B2B/B2C อัตโนมัติพร้อมเลขประจำตัวผู้เสียภาษี คำนวณ VAT 7% และลงบัญชี GL ทันที',
        en: 'Automated E-Tax Invoice & Receipt: Instant electronic tax invoice output with buyer Tax ID, net payment terms, 7% VAT breakdown, and direct GL posting.',
      },
    },
  ],
  deliverables: [
    {
      label: { th: 'Workflow Architecture', en: 'Workflow Architecture' },
      detail: {
        th: 'ออกแบบตรรกะเชื่อมโยง Storefront, POS, CRM, คลัง-จัดซื้อ-จัดส่ง และระบบบัญชี-ภาษีแก้คอขวดจริง',
        en: 'Architected unified Storefront, POS, CRM, WMS/PO, logistics & tax logic solving operational bottlenecks',
      },
    },
    {
      label: { th: 'AI UI Mockup', en: 'AI UI Mockup' },
      detail: {
        th: 'แปลง Flow การทำงานที่วางเองเป็นหน้าจอ UI Mockup และเอกสารระบบครบ 12 หน้าจอด้วยเครื่องมือ AI',
        en: 'Translated workflow logic into 12 high-fidelity UI mockups & operational documents using AI tools',
      },
    },
    {
      label: { th: 'Dev Collaboration', en: 'Dev Collaboration' },
      detail: {
        th: 'ร่วมมือกับนักพัฒนาในการปรับแต่งโค้ด กฎภาษี E-Tax/50 ทวิ เอกสารจัดส่ง และสิทธิ์ RBAC 9 โมดูล',
        en: 'Collaborated with a developer to refine implementation across E-Tax, WHT 50 Tawi, logistics & 9-module RBAC',
      },
    },
  ],
  gridSpan: 'featured',
};

export const GAMIFICATION_PLATFORM_PROJECT: PortfolioProject = {
  id: 'digital-agency-gamification',
  index: '10',
  category: 'product',
  categoryLabel: {
    th: 'Website Design • Interactive Gamification • Self-Initiated R&D',
    en: 'Website Design • Interactive Gamification • Self-Initiated R&D',
  },
  client: 'Self-Initiated R&D',
  year: '2026',
  title: {
    th: 'Corporate Website Design, Admin CMS & Interactive Gamification',
    en: 'Corporate Website Design, Admin CMS & Interactive Gamification',
  },
  summary: {
    th: 'ริเริ่มออกแบบและสร้างต้นแบบเว็บไซต์องค์กรแบบครบวงจร ตั้งแต่หน้าแรก (Hero Section) ที่ใช้มาสคอต 3D และรองรับ 2 ภาษา (TH/EN), หน้าแสดงบริการแบบการ์ดโต้ตอบ, ระบบหลังบ้านเว็บไซต์ (Admin CMS) สำหรับดูสถิติผู้เข้าชมและจัดการ Lead ไปจนถึงฟีเจอร์จำลอง Gamification สุ่มรับสิทธิพิเศษบนหน้าเว็บเพื่อดึงดูดและเก็บข้อมูลลูกค้าเป้าหมาย',
    en: 'Independently conceptualized and designed a full corporate website prototype, featuring a bilingual (TH/EN) 3D mascot Hero section, interactive expandable service cards, a built-in Website Admin CMS for visitor analytics and callback lead management, and an interactive Gamification spin-to-win web campaign.',
  },
  impact: {
    th: 'เว็บไซต์ 2 ภาษา · หน้าแรก Hero, การ์ดบริการ, เว็บแอดมิน CMS และจำลอง Gamification',
    en: 'Bilingual Website · Landing Hero, Service Deck, Admin CMS & Web Gamification',
  },
  coverImage: '/assets/gamification/01_hero.png',
  coverType: 'image',
  images: [
    {
      src: '/assets/gamification/01_hero.png',
      caption: {
        th: 'หน้าแรกเว็บไซต์ (Landing Hero): ออกแบบหน้าเว็บองค์กรสองภาษา (TH/EN) พร้อมมาสคอต 3D แถบเมนูนำทาง และสรุป 3 กลุ่มบริการหลักบนหน้าแรกอย่างชัดเจน',
        en: 'Website Landing Hero: Bilingual (TH/EN) corporate website header and hero section featuring 3D mascot storytelling and 3 core service highlights.',
      },
    },
    {
      src: '/assets/gamification/02_services_cards.png',
      caption: {
        th: 'หน้าแสดงบริการบนเว็บไซต์ (Interactive Service Cards): การ์ดแสดงรายละเอียดบริการแบบขยายเมื่อเลือก/ชี้เมาส์ พร้อมตัวกรองหมวดหมู่สำหรับเว็บไซต์ แอป และระบบธุรกิจ',
        en: 'Interactive Website Service Section: Filterable, expandable service cards allowing visitors to inspect Web, Mobile App, UX/UI, ERP, and CRM offerings directly on the page.',
      },
    },
    {
      src: '/assets/gamification/03_admin_portal.png',
      caption: {
        th: 'ระบบหลังบ้านเว็บไซต์ (Website CMS & Analytics Portal): จัดการเนื้อหาหน้าเว็บ (Services CMS, Site & SEO) ดูสถิติผู้เข้าชม Callback Leads และข้อมูลแคมเปญ Gamification พร้อม Export CSV',
        en: 'Website Admin CMS & Analytics Portal: Integrated backend dashboard for managing website content, SEO settings, visitor analytics, callback leads, and gamification records.',
      },
    },
    {
      src: '/assets/gamification/04_gamification.mp4',
      type: 'video',
      poster: '/assets/gamification/04_gamification.jpg',
      caption: {
        th: 'จำลอง Gamification บนหน้าเว็บไซต์ (วิดีโอสาธิต): เกมสุ่มรับสิทธิพิเศษบนหน้าเว็บเพื่อกระตุ้นการมีส่วนร่วม เชื่อมสู่ฟอร์มกรอกข้อมูลขอรับสิทธิ์และบันทึกลงระบบหลังบ้านทันที',
        en: 'Web Gamification Campaign Simulation (Video Demo): Interactive spin-to-win web mini-game engaging website visitors and capturing corporate lead voucher claims.',
      },
    },
  ],
  deliverables: [
    {
      label: { th: 'Website UX/UI Design', en: 'Website UX/UI Design' },
      detail: {
        th: 'ออกแบบโครงสร้างหน้าเว็บไซต์สองภาษา หน้าแรก Hero และการ์ดบริการแบบโต้ตอบ',
        en: 'Designed bilingual website UI, 3D mascot Hero layout & interactive service card deck',
      },
    },
    {
      label: { th: 'Web Gamification', en: 'Web Gamification' },
      detail: {
        th: 'จำลองเกมสุ่มรับรางวัลบนหน้าเว็บไซต์เชื่อมฟอร์มเก็บ Lead และออกโค้ดโปรโมชัน',
        en: 'Simulated spin-to-win web game converting visitors into qualified corporate leads',
      },
    },
    {
      label: { th: 'Website CMS Backend', en: 'Website CMS Backend' },
      detail: {
        th: 'วางระบบหลังบ้านเว็บไซต์เพื่อแก้ไขคอนเทนต์ SEO และดูสถิติผู้เข้าชมพร้อมส่งออก CSV',
        en: 'Structured web admin CMS for live site editing, SEO, analytics & CSV lead exports',
      },
    },
  ],
  gridSpan: 'standard',
};

export const PORTFOLIO_SHOWCASES: PortfolioProject[] = [
  {
    id: 'appsheet-crm',
    index: '01',
    category: 'product',
    categoryLabel: {
      th: 'ระบบ CRM และข้อมูล',
      en: 'Product & CRM',
    },
    client: 'Ecloudtec (Thailand)',
    year: '2026',
    title: {
      th: 'Custom AppSheet CRM & Executive KPI Dashboard',
      en: 'Custom AppSheet CRM & Executive KPI Dashboard',
    },
    summary: {
      th: 'พัฒนาระบบ Sales CRM ใช้งานจริงภายในองค์กรด้วย AppSheet ตั้งแต่โครงสร้างฐานข้อมูล 5 ตารางไปจนถึงแดชบอร์ดติดตามรายได้และบันทึกการโทรของทีมขายแบบเรียลไทม์',
      en: 'Built an operational sales CRM from scratch on AppSheet and defined all executive dashboard KPIs for real-time team visibility.',
    },
    impact: {
      th: 'โครงสร้างข้อมูล 5 ตารางเชื่อมโยง · ติดตาม Pipeline และ Call Logs แบบเรียลไทม์',
      en: '5 relational tables · Real-time lead stage & call logging',
    },
    coverImage: '/assets/portfolio/crm_dashboard.png',
    images: [
      {
        src: '/assets/portfolio/crm_schema_blurred.png',
        caption: {
          th: 'โครงสร้างฐานข้อมูล 5 ตารางเชื่อมโยง (Call_Logs, Customers, Products, Quotations, Users) ใน AppSheet',
          en: 'Backend Schema: 5 relational data tables (Call_Logs, Customers, Products, Quotations, Users) built from scratch in AppSheet',
        },
      },
      {
        src: '/assets/portfolio/crm_dashboard.png',
        caption: {
          th: 'แดชบอร์ด KPI ผู้บริหาร แสดง Total Revenue, Status Chart, Product, Opportunities, Call Count และ Lead Source',
          en: 'Executive KPI Dashboard: Total Revenue, Status Chart, Product breakdown, Opportunities, Call Count & Lead Source',
        },
      },
      {
        src: '/assets/portfolio/crm_pipeline_blurred.png',
        caption: {
          th: 'มุมมอง Sales Pipeline ติดตามความคืบหน้าลูกค้าองค์กรและผู้รับผิดชอบแบบเรียลไทม์ (เบลอข้อมูลลูกค้าเพื่อความปลอดภัย)',
          en: 'Live Pipeline View: End-to-end stage tracking across enterprise prospects (client data redacted)',
        },
      },
      {
        src: '/assets/portfolio/crm_calllogs_blurred.png',
        caption: {
          th: 'หน้าจอบันทึก Call Logs รายวัน พร้อม Log ID, Outcome และวันที่ติดตาม (เบลอชื่อลูกค้าและบันทึกสำคัญ)',
          en: 'Call Logs Timeline: Instant activity logging, outcomes and follow-up dates (client details redacted)',
        },
      },
    ],
    deliverables: [
      {
        label: { th: 'Backend Schema', en: 'Backend Schema' },
        detail: {
          th: 'ออกแบบโครงสร้าง 5 ตารางข้อมูลเชื่อมโยงกันอย่างเป็นระบบ',
          en: 'Built 5 relational data tables from scratch',
        },
      },
      {
        label: { th: 'Executive KPIs', en: 'Executive KPIs' },
        detail: {
          th: 'ออกแบบกราฟรายได้ สถานะ Pipeline และสถิติการโทรเพื่อการตัดสินใจ',
          en: 'Designed revenue, status & call performance charts',
        },
      },
      {
        label: { th: 'Pipeline & Logs', en: 'Pipeline & Logs' },
        detail: {
          th: 'ติดตามสเตจลูกค้าและประวัติการติดต่อของทีมขายได้แบบเรียลไทม์',
          en: 'Real-time lead stage progression & call tracking',
        },
      },
    ],
    gridSpan: 'featured',
  },
  {
    id: 'product-branding',
    index: '02',
    category: 'branding',
    categoryLabel: {
      th: 'แบรนดิ้งและสื่อสิ่งพิมพ์',
      en: 'Branding & Print',
    },
    client: 'EC VisionMark & EC AI-HR',
    year: '2026',
    title: {
      th: 'Product Branding, Brochures & Roll-Up Banners',
      en: 'Product Branding, Brochures & Roll-Up Banners',
    },
    summary: {
      th: 'สร้างอัตลักษณ์แบรนด์อย่างเป็นทางการ ออกแบบโลโก้ โบรชัวร์การขาย โรลอัพประจำบูธ และแคมเปญโปรโมชันสำหรับผลิตภัณฑ์ EC VisionMark และ EC AI-HR',
      en: 'Created official brand identities, print collateral, and promotional offers for EC VisionMark & EC AI-HR.',
    },
    impact: {
      th: 'ออกแบบ 2 แบรนด์หลัก · โบรชัวร์และโรลอัพพร้อมโปรโมชัน 15-for-12 เดือน',
      en: '2 product identities · 15-for-12 month & 10% booth offers',
    },
    coverImage: '/assets/aistudio/1796132257431_0c13b9ff.png',
    images: [
      {
        src: '/assets/aistudio/1796132257431_0c13b9ff.png',
        caption: {
          th: 'โบรชัวร์ EC VisionMark Behavior Foot Traffic สำหรับสื่อสารคุณค่าทางธุรกิจ',
          en: 'EC VisionMark Behavior Foot Traffic sales brochure & value proposition sheet',
        },
      },
      {
        src: '/assets/aistudio/1796132296964_9c398d34.jpg',
        caption: {
          th: 'ป้าย Roll-Up แสดงสินค้า EC VisionMark สำหรับงานแสดงสินค้าและบูธองค์กร',
          en: 'EC VisionMark exhibition roll-up banner highlighting Heatmap & Dwell Time',
        },
      },
      {
        src: '/assets/aistudio/1796132313852_22250065.jpg',
        caption: {
          th: 'ใบปลิว EC AI-HR ระบบ HR ครบวงจรบน LINE OA พร้อมโปรโมชันจ่าย 12 ใช้ 15 เดือน และส่วนลด 10% หน้าบูธ',
          en: 'EC AI-HR promotional flyer featuring LINE OA workflow, 15-for-12 month & 10% booth offers',
        },
      },
      {
        src: '/assets/aistudio/1796132263087_81802762.png',
        caption: {
          th: 'ป้าย Roll-Up EC AI-HR แสดงฟีเจอร์เช็กอิน GPS ลา-OT อนุมัติผ่าน LINE และ AI Assistant',
          en: 'EC AI-HR event roll-up showcasing mobile attendance, payroll & AI Assistant',
        },
      },
    ],
    deliverables: [
      {
        label: { th: 'Logo & Identity', en: 'Logo & Identity' },
        detail: {
          th: 'ออกแบบโลโก้และทิศทางภาพลักษณ์ของ EC VisionMark และ EC AI-HR',
          en: 'Designed EC VisionMark & EC AI-HR official logos',
        },
      },
      {
        label: { th: 'Print Collateral', en: 'Print Collateral' },
        detail: {
          th: 'ออกแบบโบรชัวร์และป้าย Roll-Up สำหรับทีมขายและการออกบูธ',
          en: 'Designed sales brochures & exhibition roll-up banners',
        },
      },
      {
        label: { th: 'Promo Strategy', en: 'Promo Strategy' },
        detail: {
          th: 'คิดแคมเปญจ่าย 12 เดือนใช้งานได้ 15 เดือน และส่วนลด 10% หน้าบูธ',
          en: 'Crafted 15-for-12 month & 10% booth launch offers',
        },
      },
    ],
    gridSpan: 'tall',
  },
  {
    id: 'product-architecture-events',
    index: '03',
    category: 'events',
    categoryLabel: {
      th: 'สถาปัตยกรรมสินค้าและอีเวนต์',
      en: 'Product & Events',
    },
    client: 'Ecloudtec Exhibition',
    year: '2026',
    title: {
      th: '0-to-1 Product Architecture & Event Procurement',
      en: '0-to-1 Product Architecture & Event Procurement',
    },
    summary: {
      th: 'รับผิดชอบตั้งแต่การกำหนดฟีเจอร์และ User Workflow ของระบบ SaaS ทดสอบ UAT ด้วยตนเอง ไปจนถึงการเจรจาจัดหาซัพพลายเออร์และติดตั้งบูธแสดงสินค้าจริง',
      en: 'Owned product specification, hands-on QA testing, and full event booth procurement from budget to launch.',
    },
    impact: {
      th: 'จัดซื้อและติดตั้งบูธครบวงจร · ทดสอบ UAT และสาธิตระบบสดให้ผู้เข้าชมงาน',
      en: 'Budget-to-launch booth delivery · Live UAT & client demos',
    },
    coverImage: '/assets/aistudio/1796126730044_d2521dcd.jpg',
    images: [
      {
        src: '/assets/aistudio/1796126730044_d2521dcd.jpg',
        caption: {
          th: 'EC VisionMark Dashboard Workflow & AI Analytics: ผังการทำงาน 6 ขั้นตอนตั้งแต่ Data Capture จนถึงระบบ API เชื่อม POS/CRM (Update by: Ice)',
          en: 'EC VisionMark Dashboard Workflow & AI Analytics: 6-stage product architecture from camera capture to conversion funnel & API integration (Update by: Ice)',
        },
      },
      {
        src: '/assets/aistudio/1796125650788_98c943ff.jpg',
        caption: {
          th: 'EC AI-HR Intermediate Dashboard (Starter): ผังโครงสร้างสิทธิ์การใช้งานและข้อจำกัดแพ็กเกจ (Disabled Features, Attendance, Leave & OT, Payroll, AI Assistant Token Quota)',
          en: 'EC AI-HR Intermediate Dashboard (Starter): System function & usage restriction specification across Attendance, Leave/OT, Payroll & AI Assistant quota',
        },
      },
      {
        src: '/assets/aistudio/1796128199292_6635e495.jpg',
        caption: {
          th: 'EC AI-HR UAT & UX Optimization Workflow: กระบวนการทดสอบระบบ Pre-Demo, แก้ปัญหา Onboarding & Navigation Latency, ซ่อน Debug Logs และตรวจสอบ GPS/TH-EN ก่อนส่งทีมขาย (Update by: Ice)',
          en: 'EC AI-HR UAT & UX Optimization Workflow: 6-step pre-demo QA, onboarding flow & latency resolution, debug hygiene, and engineering handoff (Update by: Ice)',
        },
      },
      {
        src: '/assets/portfolio/booth_demo_cropped.jpg',
        caption: {
          th: 'การติดตั้งกล้อง AI Vision และสถานีคอมพิวเตอร์สำหรับทดสอบระบบ UAT และสาธิตสดหน้าบูธ eCloudTec',
          en: 'Live AI Vision camera rig and dual-laptop UAT & client demonstration station at the eCloudTec booth',
        },
      },
      {
        src: '/assets/portfolio/booth_setup_blurred.jpg',
        caption: {
          th: 'ภาพรวมบูธจัดแสดงสินค้า eCloudTec พร้อมป้าย Roll-Up EC VisionMark & EC AI-HR และจอสาธิตระบบครบชุด',
          en: 'Full eCloudTec exhibition booth setup featuring EC VisionMark & EC AI-HR roll-up banners and live demo display',
        },
      },
      {
        src: '/assets/portfolio/booth_crowd_blurred.jpg',
        caption: {
          th: 'ผู้เข้าชมงานให้ความสนใจเข้าชมการสาธิตเทคโนโลยี AI Vision วิเคราะห์ Behavior Foot Traffic หน้าบูธจริง',
          en: 'High visitor turnout experiencing real-time Behavior Foot Traffic & EC AI-HR demos at the exhibition',
        },
      },
      {
        src: '/assets/portfolio/booth_walkthrough_blurred.jpg',
        caption: {
          th: 'การนำเสนอโซลูชันและแจกโบรชัวร์ให้คำปรึกษาผู้ประกอบการและลูกค้าองค์กรที่เข้ามาเยี่ยมชมบูธ',
          en: 'On-site consultative walkthroughs and brochure handoffs with prospective enterprise clients',
        },
      },
    ],
    deliverables: [
      {
        label: { th: 'Product Building', en: 'Product Building' },
        detail: {
          th: 'กำหนดแพ็กเกจฟีเจอร์ SaaS และ Flow การใช้งานจริงร่วมกับทีมพัฒนา',
          en: 'Defined SaaS feature tiers & end-to-end user workflows',
        },
      },
      {
        label: { th: 'Event Procurement', en: 'Event Procurement' },
        detail: {
          th: 'คัดเลือกซัพพลายเออร์ ต่อรองราคา และควบคุมงบประมาณจัดบูธแสดงสินค้า',
          en: 'Sourced exhibition booths & negotiated vendor contracts',
        },
      },
      {
        label: { th: 'Live System Demos', en: 'Live System Demos' },
        detail: {
          th: 'ทดสอบระบบ UAT และสาธิตการใช้งานสดให้ผู้ประกอบการภายในงาน',
          en: 'Conducted UAT testing & live client walkthroughs',
        },
      },
    ],
    gridSpan: 'standard',
  },
  {
    id: 'social-media-ads',
    index: '04',
    category: 'campaigns',
    categoryLabel: {
      th: 'คอนเทนต์และแคมเปญโซเชียล',
      en: 'Social Content & Campaigns',
    },
    client: 'EC AI-HR Facebook',
    year: '2026',
    title: {
      th: 'Social Media Content Strategy & Artwork',
      en: 'Social Media Content Strategy & Artwork',
    },
    summary: {
      th: 'วางแผนปฏิทินคอนเทนต์ เขียน Copywriting เชิงโน้มน้าว และออกแบบภาพอาร์ตเวิร์กโปรโมตครบทุกแคมเปญสำหรับเพจ EC AI-HR ทั้งคอนเทนต์ Pain-point และแคมเปญตามเทศกาล',
      en: 'Planned social media content calendars, wrote persuasive copy, and designed promotional artwork & videos for EC AI-HR.',
    },
    impact: {
      th: 'ดูแลเพจครบวงจร · 8+ ชุดคอนเทนต์แคมเปญ Pain-point, LINE OA และ Halloween',
      en: 'Full Facebook ownership · Seasonal & pain-point campaigns',
    },
    coverImage: '/assets/aistudio/1796131501111_339cf916.png',
    images: [
      {
        src: '/assets/aistudio/1796131513055_c83616e4.png',
        caption: {
          th: 'ภาพหน้าปกเพจ EC AI-HR: ลา · OT · เช็คอิน · สลิป · ตารางงาน จบในแชท LINE ที่ทีมคุณใช้ทุกวัน',
          en: 'EC AI-HR Facebook cover banner: Leave, OT, check-in, payslip & scheduling unified on LINE',
        },
      },
      {
        src: '/assets/aistudio/1796131501111_339cf916.png',
        caption: {
          th: 'โพสต์เจาะกลุ่ม Pain-point "เหนื่อยกับ HR งานงอก?" ยกระดับ HR บน LINE จบในที่เดียว พร้อม GPS+IP ป้องกันโกง',
          en: 'Pain-point post targeting HR paperwork overload, highlighting 3-second LINE leave & GPS+IP verification',
        },
      },
      {
        src: '/assets/aistudio/1796131513011_df9cb982.png',
        caption: {
          th: 'โพสต์แนะนำโซลูชัน "เหนื่อยมั้ยกับงานเอกสาร HR?" ป้องกันการโกงเวลา 100% และอนุมัติผ่าน Flex Card ทันที',
          en: 'Solution post showcasing paperless HR workflows, anti-buddy-punching & instant LINE Flex Card approvals',
        },
      },
      {
        src: '/assets/aistudio/1796131502154_8fcaeb03.png',
        caption: {
          th: 'คอนเทนต์เปิดตัว 2 นวัตกรรม EC VisionMark และ EC AI-HR ที่งาน Mega AI Skill Fest',
          en: 'Event launch post introducing EC VisionMark & EC AI-HR at Mega AI Skill Fest',
        },
      },
      {
        src: '/assets/aistudio/1796131502111_9fdb2916.png',
        caption: {
          th: 'โพสต์แก้ปัญหา "ลางาน" ที่ยุ่งยาก ให้จบทุกขั้นตอนใน 3 วินาที บน LINE OA',
          en: 'Workflow solution post simplifying leave approvals in 3 seconds via LINE OA',
        },
      },
      {
        src: '/assets/aistudio/1796131499279_5e496aef.png',
        caption: {
          th: 'แคมเปญไวรัล "ด่วน! รับสมัครผู้ช่วย HR 1 อัตรา" นำเสนอ AI Assistant ทำงาน 24 ชม. จับโกงตอกบัตรแม่น 100%',
          en: 'Viral recruitment-style campaign introducing the 24/7 HR AI Assistant',
        },
      },
      {
        src: '/assets/aistudio/1796131500103_f182c9e2.png',
        caption: {
          th: 'วิดีโอคอนเทนต์ฮุกอารมณ์คนทำงาน HR "เคยไหม...ทำงานจนหัวฟู เอกสารก็หาย วิ่งวุ่นทั้งวัน"',
          en: 'Relatable video hook dramatizing HR document overload before switching to EC AI-HR',
        },
      },
      {
        src: '/assets/aistudio/1796131498220_7f49003a.png',
        caption: {
          th: 'แคมเปญตามเทศกาล Halloween "ฮาโลวีนนี้... ไม่ต้องกลัวงานหลอน!" จัดการตารางงาน OT และลาในที่เดียว',
          en: 'Seasonal Halloween themed campaign turning shift-clash & payroll anxiety into engagement',
        },
      },
    ],
    deliverables: [
      {
        label: { th: 'Viral & Seasonal', en: 'Viral & Seasonal' },
        detail: {
          th: 'สร้างคอนเทนต์ฮุกจับใจ ธีมฮาโลวีน และโพสต์แก้ Pain-point ลูกค้า',
          en: 'Created witty hooks, Halloween themes & pain-point posts',
        },
      },
      {
        label: { th: 'Visual & Video', en: 'Visual & Video' },
        detail: {
          th: 'ออกแบบปกเพจ ภาพอธิบายฟีเจอร์ และทีเซอร์วิดีโอสั้น',
          en: 'Designed page covers, feature graphics & video teasers',
        },
      },
      {
        label: { th: 'Page Ownership', en: 'Page Ownership' },
        detail: {
          th: 'เขียนคอนเทนต์และบริหารการโพสต์บน Facebook Page อย่างต่อเนื่อง',
          en: 'Authored & managed daily Facebook page content',
        },
      },
    ],
    gridSpan: 'standard',
  },
  {
    id: 'ec-aihr-deck',
    index: '05',
    category: 'events',
    categoryLabel: {
      th: 'พรีเซนเทชันและโครงสร้างราคา',
      en: 'Sales Deck & Pricing',
    },
    client: 'EC AI-HR',
    year: '2026',
    title: {
      th: 'EC AI-HR Sales Deck & Subscription Pricing',
      en: 'EC AI-HR Sales Deck & Subscription Pricing',
    },
    summary: {
      th: 'จัดทำ Pitch Deck องค์กร แผนภาพ Ecosystem การทำงานแบบ End-to-End และวางโครงสร้างราคา SaaS แบบ 3 ระดับ (Starter, Growth, Professional) เพื่อเร่งอัตราการปิดดีล',
      en: 'Authored corporate pitch decks, structured 3-tier SaaS pricing, and designed high-converting promotional packages.',
    },
    impact: {
      th: 'แพ็กเกจ 3 ระดับ (Starter · Growth · Professional) · ตารางเทียบ ROI ก่อน-หลังใช้งาน',
      en: '3-tier SaaS packaging (Starter to Pro) · Ecosystem & ROI slides',
    },
    coverImage: '/assets/aistudio/1796125925006_f09c8389.jpg',
    images: [
      {
        src: '/assets/portfolio/deck_hr_23.jpg',
        caption: {
          th: 'หน้าปก Company Profile ของ eCloudTec สำหรับนำเสนอลูกค้าองค์กร',
          en: 'eCloudTec corporate company profile cover slide',
        },
      },
      {
        src: '/assets/portfolio/deck_hr_24.jpg',
        caption: {
          th: 'สถาปัตยกรรม End-to-End HR Ecosystem เชื่อม Employee Self-Service, Core System และ AI Assistant',
          en: 'End-to-End HR Ecosystem diagram connecting LINE, Core HR & AI Automation',
        },
      },
      {
        src: '/assets/portfolio/deck_hr_25.jpg',
        caption: {
          th: 'สไลด์เปรียบเทียบกระบวนการทำงานแบบ Manual เทียบกับการใช้ EC AI-HR',
          en: 'Before vs. After workflow comparison demonstrating operational time savings',
        },
      },
      {
        src: '/assets/aistudio/1796125925006_f09c8389.jpg',
        caption: {
          th: 'EC AI-HR Pricing & Packaging Architecture: โครงสร้างแพ็กเกจ 3 ระดับ: Starter (ไม่เกิน 20 คน), Growth (ไม่เกิน 50 คน), Professional (ไม่เกิน 100 คน) พร้อมตารางเทียบฟีเจอร์ E-Payroll, Analytics, AI Assistant และ API Access',
          en: 'EC AI-HR Pricing & Packaging Architecture: 3-Tier Subscription Plans (Starter, Growth & Professional) scaled by headcount and capability tiers',
        },
      },
    ],
    deliverables: [
      {
        label: { th: 'Pitch Deck', en: 'Pitch Deck' },
        detail: {
          th: 'ออกแบบสไลด์แนะนำบริษัทและแผนภาพ Ecosystem ของระบบ HR',
          en: 'Designed company profile & system ecosystem slides',
        },
      },
      {
        label: { th: '3-Tier Pricing', en: '3-Tier Pricing' },
        detail: {
          th: 'วางโครงสร้างแพ็กเกจ Starter, Growth และ Professional ตามขนาดองค์กร',
          en: 'Architected Starter, Growth & Pro subscription plans',
        },
      },
      {
        label: { th: 'Promo Packaging', en: 'Promo Packaging' },
        detail: {
          th: 'ออกแบบดีลพิเศษจ่าย 12 เดือนแถม 3 เดือน และแพ็กเกจปิดดีลหน้างาน',
          en: 'Created 15-for-12 month & exhibition closing deals',
        },
      },
    ],
    gridSpan: 'standard',
  },
  {
    id: 'ec-visionmark-pricing',
    index: '06',
    category: 'product',
    categoryLabel: {
      th: 'กลยุทธ์ราคา AI Vision',
      en: 'Product & Pricing',
    },
    client: 'EC VisionMark',
    year: '2026',
    title: {
      th: 'EC VisionMark Pricing & Promotional Strategy',
      en: 'EC VisionMark Pricing & Promotional Strategy',
    },
    summary: {
      th: 'ออกแบบโมเดลธุรกิจและตารางราคาสำหรับโซลูชันวิเคราะห์พื้นที่ค้าปลีกด้วย AI Vision ทั้งแบบ Subscription รายปี (Tier S–XL) และแพ็กเกจเช่าระยะสั้นสำหรับงานอีเวนต์',
      en: 'Architected commercial pricing models, retail analytics packages, and launch promotions for EC VisionMark AI Vision.',
    },
    impact: {
      th: 'โมเดลราคา 2 รูปแบบ (SaaS Tier S–XL & Event Express–Mega) พร้อม Upsell AI Add-Ons',
      en: 'Dual commercial model: Tier S–XL SaaS, Event Express–Mega & AI Add-Ons',
    },
    coverImage: '/assets/portfolio/deck_vm_28.jpg',
    images: [
      {
        src: '/assets/portfolio/deck_vm_27.jpg',
        caption: {
          th: 'หน้าปกนำเสนอ EC VisionMark: The Smart Physical Space & Marketing Solution',
          en: 'EC VisionMark positioning slide: Smart Physical Space & Marketing Solution',
        },
      },
      {
        src: '/assets/portfolio/deck_vm_28.jpg',
        caption: {
          th: 'การนำเสนอ Offline Analytics, In-Store Heatmap และ Dwell Time Analysis สำหรับธุรกิจค้าปลีก',
          en: 'Offline Analytics & In-Store Heatmap visualization for retail optimization',
        },
      },
      {
        src: '/assets/aistudio/1796126475055_7afe2417.jpg',
        caption: {
          th: 'EC VisionMark Pricing & Packaging Architecture: โครงสร้างแพ็กเกจ SaaS รายปี (Tier S–XL), แพ็กเกจเช่าระยะสั้น Event & Exhibition (Express–Mega) และกลยุทธ์ Upsell Premium AI Add-Ons (Vehicle & Parking, Smart Inventory, Dynamic DOOH, System API)',
          en: 'EC VisionMark Pricing & Packaging Architecture: GTM Subscription Tiers (S–XL), Event & Exhibition Rental (Express–Mega), and Premium AI Add-Ons upsell strategy',
        },
      },
    ],
    deliverables: [
      {
        label: { th: 'SaaS Tiers S–XL', en: 'SaaS Tiers S–XL' },
        detail: {
          th: 'คำนวณต้นทุนและตั้งราคาขายตามจำนวนกล้อง AI ตั้งแต่ 1–50 ตัว',
          en: 'Designed Tier S–XL camera-quota pricing models',
        },
      },
      {
        label: { th: 'Event Packages', en: 'Event Packages' },
        detail: {
          th: 'สร้างแพ็กเกจเช่าระยะสั้น 1–30 วัน เพื่อเปิดตลาดงานอีเวนต์และศูนย์การค้า',
          en: 'Created short-term rental plans (Express to Mega)',
        },
      },
      {
        label: { th: 'Solution Framing', en: 'Solution Framing' },
        detail: {
          th: 'สื่อสารคุณค่า Foot Traffic, Heatmap และ Dwell Time ให้ผู้บริหารเข้าใจง่าย',
          en: 'Framed Foot Traffic, Heatmap & Dwell Time ROI value',
        },
      },
    ],
    gridSpan: 'standard',
  },
  {
    id: 'video-reels',
    index: '07',
    category: 'campaigns',
    categoryLabel: {
      th: 'วิดีโอและการเล่าเรื่อง',
      en: 'Video & Motion Reels',
    },
    client: 'EC VisionMark & EC AI-HR',
    year: '2026',
    title: {
      th: 'Video Content Production & Promotional Reels',
      en: 'Video Content Production & Promotional Reels',
    },
    summary: {
      th: 'เขียนสคริปต์ วางสตอรีบอร์ด และตัดต่อวิดีโอโปรโมตแนว B2B ทั้งคลิปสั้นสำหรับ Facebook/TikTok Reels และวิดีโอสาธิตระบบสำหรับฉายบนจอในงานแสดงสินค้า',
      en: 'Scripted, produced, and edited engaging promotional videos and product demo reels for social media and event booths.',
    },
    impact: {
      th: '6 วิดีโอโปรดักชันจริง · Reels โปรโมต AI Vision, EC AI-HR และจอบูธ BITEC',
      en: '6 real video reels · AI Vision, EC AI-HR promos & BITEC booth loops',
    },
    coverImage: '/assets/videos/reel_01.mp4',
    coverType: 'video',
    coverPoster: '/assets/videos/reel_01.jpg',
    images: [
      {
        src: '/assets/videos/reel_01.mp4',
        type: 'video',
        poster: '/assets/videos/reel_01.jpg',
        caption: {
          th: 'EC VisionMark AI Smart Physical Space: วิดีโอพรีเซนเตอร์สาธิตระบบวิเคราะห์ค้าปลีกแบบ Real-time',
          en: 'EC VisionMark AI Smart Physical Space: Presenter & holographic retail analytics demo',
        },
      },
      {
        src: '/assets/videos/reel_02.mp4',
        type: 'video',
        poster: '/assets/videos/reel_02.jpg',
        caption: {
          th: 'EC AI-HR Office Comedy Reel: คลิปสั้นเล่าเรื่องงาน HR ล้นมือและวิธีแก้ด้วย LINE OA',
          en: 'EC AI-HR Office Comedy Reel: Short-form skit solving payroll & HR overload',
        },
      },
      {
        src: '/assets/videos/reel_03.mp4',
        type: 'video',
        poster: '/assets/videos/reel_03.jpg',
        caption: {
          th: 'EC VisionMark Mall & DOOH Analytics: วิดีโอโชว์ระบบป้ายอัจฉริยะ Heatmap และแจ้งเตือนสต็อก',
          en: 'EC VisionMark Mall & DOOH Analytics: Smart signage targeting, heatmap & stock alert reel',
        },
      },
      {
        src: '/assets/videos/reel_04.mp4',
        type: 'video',
        poster: '/assets/videos/reel_04.jpg',
        caption: {
          th: 'EC AI-HR Pain-Point Video: คลิปเล่าปัญหาหาแฟ้มเอกสารและตามลายเซ็นก่อนเปลี่ยนสู่ AI',
          en: 'EC AI-HR Pain-Point Video: Storytelling reel dramatizing manual HR paperwork',
        },
      },
      {
        src: '/assets/videos/reel_05.mp4',
        type: 'video',
        poster: '/assets/videos/reel_05.jpg',
        caption: {
          th: 'EC AI-HR Vertical TikTok & Reels Teaser: คลิปแนวตั้งโชว์การ์ดอนุมัติลางานบน LINE OA',
          en: 'EC AI-HR Vertical TikTok & Reels Teaser: Mobile-first LINE leave approval workflow',
        },
      },
      {
        src: '/assets/videos/reel_06.mp4',
        type: 'video',
        poster: '/assets/videos/reel_06.jpg',
        caption: {
          th: 'eCloudTec Grand Product Launch BITEC Bangna: วิดีโอลูปเปิดงานเปิดตัว EC VisionMark & EC AI-HR',
          en: 'eCloudTec Grand Product Launch BITEC Bangna: Exhibition display loop for Nov 30 launch',
        },
      },
    ],
    deliverables: [
      {
        label: { th: 'Storyboarding', en: 'Storyboarding' },
        detail: {
          th: 'ออกแบบบทเปิดคลิปที่จับ Pain-point และสื่อสารคุณค่า B2B อย่างชัดเจน',
          en: 'Crafted pain-point hooks & clear B2B value messaging',
        },
      },
      {
        label: { th: 'Video & Motion', en: 'Video & Motion' },
        detail: {
          th: 'ตัดต่อวิดีโอสั้นสำหรับ Reels, TikTok และ Facebook Page โดยใช้เครื่องมือ AI ช่วยผลิต',
          en: 'Produced short-form Reels, TikTok & Facebook promo videos',
        },
      },
      {
        label: { th: 'Event Demo Loops', en: 'Event Demo Loops' },
        detail: {
          th: 'ผลิตวิดีโอลูปความละเอียดสูงสำหรับดึงดูดผู้ชมหน้าบูธนิทรรศการ',
          en: 'Created screen-display demo loops for exhibition booths',
        },
      },
    ],
    gridSpan: 'standard',
  },
  {
    id: 'ec-aihr-market-research',
    index: '08',
    category: 'product',
    categoryLabel: {
      th: 'วิจัยตลาดและกลยุทธ์คู่แข่ง',
      en: 'Market Research & GTM',
    },
    client: 'EC AI-HR',
    year: '2026',
    title: {
      th: 'EC AI-HR Market Research, Competitive Strategy & GTM Battlecards',
      en: 'EC AI-HR Market Research, Competitive Strategy & GTM Battlecards',
    },
    summary: {
      th: 'วิเคราะห์ภูมิทัศน์ตลาดและจุดอ่อนคู่แข่ง 2 กลุ่มหลัก (แพ็กเกจราคาถูกที่บวกเพิ่มตามจำนวนคน และระบบ HRD ดั้งเดิมที่ระบบปิด) เพื่อกำหนด 5 จุดแข็งเชิงกลยุทธ์และจัดทำ Head-to-Head Battlecards พร้อมบทสคริปต์รับมือข้อโต้แย้งให้ทีมขายใช้ปิดดีลจริง',
      en: 'Mapped market landscape & competitor pain points across low-cost price-war tools and closed legacy HRD suites, defining 5 strategic differentiators and GTM Sales Enablement Battlecards.',
    },
    impact: {
      th: 'วิเคราะห์คู่แข่ง 2 กลุ่ม · 5 จุดแข็งเชิงกลยุทธ์ · GTM Battlecards & Pitch Scripts',
      en: 'Competitor landscape audit · 5 strategic differentiators · GTM Battlecards',
    },
    coverImage: '/assets/aistudio/1796129024463_4453dc93.jpg',
    images: [
      {
        src: '/assets/aistudio/1796129024463_4453dc93.jpg',
        caption: {
          th: 'EC AI-HR Market Research & Competitive Strategy: วิเคราะห์ Pain Points คู่แข่ง (Group A & B), 5 จุดแข็งหลัก (Fixed-Rate Pricing, 100% LINE Adoption, AI Analytics, Automation, Open API) และ GTM Battlecards (Update by: Ice)',
          en: 'EC AI-HR Market Research & Competitive Strategy: Competitor pain-point audit, 5 strategic differentiators, and Sales Enablement GTM Battlecards (Update by: Ice)',
        },
      },
    ],
    deliverables: [
      {
        label: { th: 'Competitor Audit', en: 'Competitor Audit' },
        detail: {
          th: 'เจาะลึกปัญหาแฝงของคู่แข่งสาย SME ราคาประหยัดและระบบ HRD แบบปิด',
          en: 'Benchmarked Low-Cost SME traps vs. closed Legacy HRD suites',
        },
      },
      {
        label: { th: '5 Differentiators', en: '5 Differentiators' },
        detail: {
          th: 'วางจุดขาย Fixed-Rate ราคาคงที่, LINE 100%, AI Insights และ Open API',
          en: 'Defined Fixed-Rate, 100% LINE, AI Insights, Automation & Open API pillars',
        },
      },
      {
        label: { th: 'GTM Battlecards', en: 'GTM Battlecards' },
        detail: {
          th: 'แปลผลวิจัยตลาดเป็น Battlecards เทียบคู่แข่งและสคริปต์ตอบข้อโต้แย้งทีมขาย',
          en: 'Built Head-to-Head Battlecards & objection-handling pitch scripts',
        },
      },
    ],
    gridSpan: 'standard',
  },
  OMNICHANNEL_WORKFLOW_PROJECT,
  GAMIFICATION_PLATFORM_PROJECT,
];

export const CAREER_TIMELINE: CareerMilestone[] = [
  {
    id: 'ecloudtec',
    index: '06',
    period: 'June 2026 – Present',
    company: 'Ecloudtec (Thailand) Co., Ltd.',
    role: {
      th: 'Sales Account Manager & Commercial Lead',
      en: 'Sales Account Manager & Commercial Lead',
    },
    focus: 'AI Vision · HR SaaS · EC VisionMark · AppSheet CRM',
    summary: {
      th: 'นำทีมขาย B2B ดูแลบัญชีลูกค้ารายสำคัญ วางโครงสร้างผลิตภัณฑ์และราคา SaaS จากศูนย์ สร้างระบบ AppSheet CRM พร้อมบริหารงานการตลาด อีเวนต์ และจัดหาซัพพลายเออร์ครบวงจร',
      en: 'Led and mentored the B2B sales team while owning 0-to-1 product packaging, pricing strategy, AppSheet CRM engineering, social media campaigns, and exhibition booth procurement.',
    },
    highlights: {
      th: [
        'บริหารกระบวนการขายครบวงจรตั้งแต่ Prospecting, Pitching, ต่อรองสัญญา จนถึงการรักษาฐานลูกค้า',
        'พัฒนาแพ็กเกจผลิตภัณฑ์และโครงสร้างราคาสำหรับ EC VisionMark และ EC AI-HR',
        'สร้างระบบ AppSheet CRM (5 ตารางข้อมูล) เพื่อติดตาม Pipeline และสถิติทีมขายแบบเรียลไทม์',
        'ทำ Market Research วิเคราะห์คู่แข่ง กำหนด 5 จุดแข็งเชิงกลยุทธ์ และจัดทำ GTM Battlecards ให้ทีมขาย',
        'ผลิตสื่อโปรโมต โบรชัวร์ โรลอัพ วิดีโอ และประสานงานจัดบูธแสดงสินค้า',
      ],
      en: [
        'Managed full B2B sales cycle from self-sourced prospecting to enterprise contract closing',
        'Architected pricing structures and commercial launch tiers for AI Vision & HR SaaS',
        'Built custom AppSheet CRM enabling live call logging, stage tracking & executive KPIs',
        'Conducted market research & competitor benchmarking to build GTM Battlecards and pitch scripts',
        'Directed social media pages, designed promotional collateral, and procured event booths',
      ],
    },
    isCurrent: true,
  },
  {
    id: 'dosetech-consult',
    index: '05',
    period: 'August 2025 – May 2026',
    company: 'Dosetech Co., Ltd.',
    role: {
      th: 'Strategic Sales Consultant (Freelance)',
      en: 'Strategic Sales Consultant (Freelance)',
    },
    focus: 'CDP · CRM · Omni-Chat · Website · OCR',
    summary: {
      th: 'ให้คำปรึกษาเชิงกลยุทธ์ระดับผู้บริหารเพื่อออกแบบและยกระดับระบบกระบวนการขายให้วัดผลได้ พร้อมวิเคราะห์ความต้องการเชิงเทคนิคของลูกค้าองค์กร',
      en: 'Operated as a strategic consultant optimizing measurable sales processes, advising on complex enterprise deals, and facilitating technical requirement scoping.',
    },
    highlights: {
      th: [
        'ออกแบบและปรับปรุงกระบวนการขายให้มีประสิทธิภาพและวัดผล KPI ได้ชัดเจน',
        'ให้คำปรึกษาการปิดดีลซอฟต์แวร์เฉพาะทางด้าน CRM, CDP และ Omni-Chat System',
        'จัดทำ Market Intelligence วิเคราะห์แนวโน้มอุตสาหกรรมและคู่แข่งเพื่อวางแผนระยะยาว',
      ],
      en: [
        'Built and optimized measurable B2B sales process systems and team enablement workflows',
        'Facilitated high-level client meetings to align CRM & Chatbot specs with business goals',
        'Delivered competitor intelligence and industry benchmarks for strategic planning',
      ],
    },
  },
  {
    id: 'realsmart',
    index: '04',
    period: 'May 2024 – July 2025',
    company: 'RealSmart Pub Co., Ltd.',
    role: {
      th: 'Business Development Manager',
      en: 'Business Development Manager',
    },
    focus: 'Agentic AI · Social Listening · Omni-Chat · Social Monitoring',
    summary: {
      th: 'ขยายธุรกิจโซลูชัน Agentic AI และ Social Listening จัดทำ Competitive Benchmark ให้ผู้บริหาร และปิดดีลลูกค้ารายใหม่และรายเดิมได้เกินเป้าหมายอย่างต่อเนื่อง',
      en: 'Spearheaded competitive intelligence benchmarks, managed account expansion reviews, and consistently exceeded sales targets for Agentic AI & Social Listening solutions.',
    },
    highlights: {
      th: [
        'ริเริ่มการวิเคราะห์คู่แข่งและกำหนดตัวชี้วัดกลยุทธ์เพื่อส่งต่อให้ผู้บริหารระดับสูง',
        'ทบทวนบัญชีลูกค้าเพื่อต่อยอด Upsell และขยายโอกาสทางธุรกิจใหม่ๆ',
        'จัดทำรายงานคาดการณ์ยอดขาย (Forecasting) แม่นยำส่งตรงถึง Business Development Director',
      ],
      en: [
        'Established competitive benchmarks and market insights influencing organizational strategy',
        'Prospected, negotiated, and closed new & expansion deals consistently above quota',
        'Delivered executive sales activity reports and revenue forecasts to the BD Director',
      ],
    },
  },
  {
    id: 'dosetech-corp',
    index: '03',
    period: 'March 2022 – April 2024',
    company: 'Dosetech Co., Ltd.',
    role: {
      th: 'Corporate Sales Manager',
      en: 'Corporate Sales Manager',
    },
    focus: 'Enterprise POS · CDP · CRM · Chatbot · OCR',
    summary: {
      th: 'สร้างและนำทีมขายองค์กร วางระบบ Pipeline ที่วัดผลได้ ประสานงานทีมพัฒนาภายในและลูกค้าองค์กรเพื่อส่งมอบโซลูชัน POS, CDP และ CRM ที่ตรงตามสเปก',
      en: 'Built a high-performing corporate sales team and measurable sales pipeline while bridging enterprise client specifications with internal engineering teams.',
    },
    highlights: {
      th: [
        'สร้างทีมขายองค์กรและระบบติดตามกระบวนการขายตั้งแต่ต้นน้ำจนจบการส่งมอบ',
        'เข้าพบลูกค้าเพื่อเก็บ Requirement เชิงลึกสำหรับโซลูชัน Enterprise POS, CDP และ Chatbot',
        'ประสานงานระหว่างทีมพัฒนาภายในและผู้มีส่วนได้ส่วนเสียภายนอกอย่างราบรื่น',
      ],
      en: [
        'Built and mentored the corporate sales team with structured, measurable KPI tracking',
        'Scoped enterprise software requirements across POS, CDP, CRM, and Omni-Chat',
        'Coordinated closely with internal dev and ops teams for seamless solution delivery',
      ],
    },
  },
  {
    id: 'buzzebees',
    index: '02',
    period: 'September 2019 – December 2021',
    company: 'Buzzebees Co., Ltd.',
    role: {
      th: 'Sales & Marketing (POS, CRM & E-Payment)',
      en: 'Sales & Marketing (POS, CRM & E-Payment)',
    },
    focus: 'POS Hardware/Software · Loyalty CRM · E-Payment',
    summary: {
      th: 'นำเสนอโซลูชันแบบครบวงจรทั้งฮาร์ดแวร์ POS และซอฟต์แวร์ CRM Loyalty/E-Payment พร้อมบริการติดตั้งระบบหน้างานและดูแลหลังการขายเพื่อสร้างความภักดีของลูกค้า',
      en: 'Pitched integrated POS hardware and loyalty CRM/E-Payment software solutions, handling on-site system configuration, installation, and after-sales account retention.',
    },
    highlights: {
      th: [
        'ขายโซลูชันครบชุดทั้งเครื่อง POS และระบบบริหารสมาชิก/คลังสินค้า/การชำระเงิน',
        'ติดตั้งและตั้งค่าระบบ POS ณ สถานที่ลูกค้าพร้อมอบรมการใช้งาน',
        'ดูแลบริการหลังการขายอย่างรวดเร็วเพื่อรักษาลูกค้าและต่อยอดธุรกิจ',
      ],
      en: [
        'Sold bundled POS hardware and loyalty/inventory software tailored to retail clients',
        'Performed on-site POS installation, configuration, and operational troubleshooting',
        'Maintained high customer retention through responsive after-sales advisory',
      ],
    },
  },
  {
    id: 'foundation',
    index: '01',
    period: 'July 2009 – January 2018',
    company: 'Unicorn Thailand (Ocha POS) · Net Design Host · Supalai',
    role: {
      th: 'Sales, QA & Customer Success Foundation',
      en: 'Sales, QA & Customer Success Foundation',
    },
    focus: 'Ocha POS · Now Food Delivery · Hosting Renewals · Real Estate',
    summary: {
      th: 'วางรากฐาน 9 ปีแรกทั้งงานขาย B2C/B2B งานบัญชีต่ออายุสัญญา และบทบาทสำคัญที่ Unicorn Thailand ทั้ง Sales & Marketing, QA Representative และ Ambassador Team สำหรับ Ocha POS และ Now Food Delivery',
      en: 'Built a 9-year multi-disciplinary foundation across real estate sales (Supalai), account renewals (Net Design Host), and POS Sales, QA & Customer Success at Unicorn Thailand.',
    },
    highlights: {
      th: [
        'Unicorn Thailand (2017–2018): บริหารอีเวนต์ ตรวจสอบ QA และช่วยร้านค้าเพิ่มยอด GMV บน Now Food Delivery',
        'Net Design Host (2014–2017): ดูแลบัญชีลูกค้า ต่ออายุสัญญา และออกเอกสารภาษีอย่างครบถ้วน',
        'Supalai Pub Co., Ltd. (2009–2013): นำเสนอโครงการอสังหาริมทรัพย์ พาชมห้องตัวอย่าง และปิดการขาย',
      ],
      en: [
        'Unicorn Thailand (2017–2018): Managed offline events, QA audits & GMV growth for Ocha POS & Now Food',
        'Net Design Host (2014–2017): Account officer managing renewals, tax invoices & client retention',
        'Supalai Pub Co., Ltd. (2009–2013): Contract sales, project tours & closing procedures',
      ],
    },
  },
];

export const SKILLS_AND_STACK = {
  hardSkills: [
    {
      name: { th: '0-to-1 Product & GTM Strategy', en: '0-to-1 Product & GTM Strategy' },
      detail: {
        th: 'ออกแบบแพ็กเกจ SaaS & AI โมเดลราคา และกลยุทธ์เปิดตัวสู่ตลาด',
        en: 'SaaS & AI packaging, pricing architecture, and launch execution',
      },
    },
    {
      name: { th: 'Market Research & Competitive Battlecards', en: 'Market Research & Competitive Battlecards' },
      detail: {
        th: 'วิจัยตลาด วิเคราะห์จุดอ่อนคู่แข่ง กำหนดจุดต่างผลิตภัณฑ์ และสร้างสคริปต์ปิดดีล',
        en: 'Competitor benchmarking, value positioning & sales enablement battlecards',
      },
    },
    {
      name: { th: 'Enterprise B2B Sales & Account Growth', en: 'Enterprise B2B Sales & Account Growth' },
      detail: {
        th: 'เจรจาปิดดีลองค์กร บริหาร Pipeline และขยายฐานลูกค้าแบบยั่งยืน',
        en: 'Full-cycle enterprise closing, pipeline forecasting, and key account retention',
      },
    },
    {
      name: { th: 'Custom AppSheet CRM Builder', en: 'Custom AppSheet CRM Builder' },
      detail: {
        th: 'ออกแบบ Schema ฐานข้อมูลเชิงสัมพันธ์และแดชบอร์ด KPI ผู้บริหาร',
        en: 'Relational database schema design and live executive KPI dashboards',
      },
    },
    {
      name: { th: 'ERP, Accounting & Procurement', en: 'ERP, Accounting & Procurement' },
      detail: {
        th: 'ใช้งาน FlowAccount, Express, Winspeed, Mac5 และจัดซื้อจัดจ้างงานอีเวนต์',
        en: 'FlowAccount, Express, Winspeed, Mac5 & vendor procurement management',
      },
    },
  ],
  softSkills: [
    {
      name: { th: 'Executive ROI Pitching', en: 'Executive ROI Pitching' },
      detail: {
        th: 'สื่อสารคุณค่าเทคโนโลยีซับซ้อน (AI, CDP, CX) ให้ผู้บริหารเข้าใจเชิงผลลัพธ์',
        en: 'Consultative ROI storytelling translating complex AI/CX tech for executives',
      },
    },
    {
      name: { th: 'Sales Leadership & Mentoring', en: 'Sales Leadership & Mentoring' },
      detail: {
        th: 'สร้างทีมขาย โค้ชชิ่งรายบุคคล และวางมาตรฐานการติดตามงาน',
        en: 'Team building, daily sales coaching, and structured performance reviews',
      },
    },
    {
      name: { th: 'Cross-Functional Alignment', en: 'Cross-Functional Alignment' },
      detail: {
        th: 'เชื่อมโยงทีมพัฒนา (Dev) การตลาด และซัพพลายเออร์ให้ส่งมอบงานตรงเวลา',
        en: 'Bridging engineering, marketing, operations, and external vendors',
      },
    },
    {
      name: { th: 'Rapid AI Adoption & Problem Solving', en: 'Rapid AI Adoption & Problem Solving' },
      detail: {
        th: 'ปรับตัวไว นำเครื่องมือ AI ยุคใหม่มาเพิ่มความเร็วในการทำงานจริง',
        en: 'Fast adoption of emerging AI tools to accelerate sales & creative output',
      },
    },
  ],
  aiAndPlatforms: [
    { group: 'GenAI & Productivity', items: ['Claude', 'Gemini', 'ChatGPT', 'Google AI Studio'] },
    { group: 'AI Video & Creative', items: ['Google Flow', 'HeyGen', 'Canva', 'Adobe Photoshop'] },
    { group: 'CRM & No-Code', items: ['AppSheet (Builder)', 'Salesforce', 'HubSpot', 'Pipedrive'] },
    { group: 'Work & Accounting', items: ['Monday.com', 'ClickUp', 'Notion', 'Skype', 'MS Office Suite', 'FlowAccount', 'Express', 'Winspeed', 'Mac5'] },
  ],
};

export const CERTIFICATIONS = [
  { index: '01', category: 'AI & Cloud', title: 'Gemini Certified Educator' },
  { index: '02', category: 'AI & Cloud', title: 'Tools for Building Serverless Data Lakes with the AWS Cloud' },
  { index: '03', category: 'Sales & CRM', title: 'Customer Retention Strategy with CRM' },
  { index: '04', category: 'Sales & CRM', title: 'Professional Consultative Selling' },
  { index: '05', category: 'Marketing', title: 'B2B Marketing Foundations' },
  { index: '06', category: 'Marketing', title: 'Digital Marketing' },
  { index: '07', category: 'Leadership', title: 'Demonstrating Accountability as a Leader' },
  { index: '08', category: 'Leadership', title: 'Top 10 Rules for Highly Effective Leadership' },
  { index: '09', category: 'Problem Solving', title: 'Systematic Problem Solving' },
  { index: '10', category: 'CX Mindset', title: 'Customer-Centric Service Mindset' },
  { index: '11', category: 'Mindset', title: 'Growth Mindset' },
  { index: '12', category: 'Mindset', title: 'Emotions Quotient at Work' },
];

export const EDUCATION = [
  {
    period: 'Currently Studying',
    school: 'Sahapanich Business Technological College',
    program: {
      th: 'ประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.) สาขาวิชาการจัดการ',
      en: 'High Vocational Certificate, Management Department',
    },
  },
  {
    period: '2009',
    school: 'La Salle School',
    program: {
      th: 'มัธยมศึกษาปีที่ 6 (GPA 2.77)',
      en: 'Senior High School (GPA 2.77)',
    },
  },
];

export const ACHIEVEMENTS = [
  {
    title: { th: 'Successful CRM Implementation', en: 'Successful CRM Implementation' },
    detail: {
      th: 'นำทีมบูรณาการระบบ CRM ใหม่ ยกระดับการติดตามกระบวนการขายและการดูแลลูกค้าอย่างเป็นระบบ',
      en: 'Led integration of a new CRM system, enhancing sales process tracking and customer engagement.',
    },
  },
  {
    title: { th: 'Client Feedback Expansion', en: 'Client Feedback Expansion' },
    detail: {
      th: 'รวบรวมเสียงสะท้อนจากลูกค้าองค์กรจนนำไปสู่การขยายไลน์อุปกรณ์และโซลูชันรองรับความต้องการจริง',
      en: 'Gathered actionable client insights directly leading to product and equipment range expansion.',
    },
  },
  {
    title: { th: 'Customer Retention Milestone', en: 'Customer Retention Milestone' },
    detail: {
      th: 'วางกลยุทธ์การดูแลลูกค้าต่อเนื่อง ส่งผลให้ความพึงพอใจและการกลับมาซื้อซ้ำเติบโตอย่างชัดเจน',
      en: 'Developed customer engagement strategies driving sustained satisfaction and repeat business.',
    },
  },
];
