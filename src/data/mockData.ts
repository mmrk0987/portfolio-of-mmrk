import { Project, ExperienceItem, UserProfile } from '../types';

export const initialProfile: UserProfile = {
  name: "Md Mahfujur Rahman Khan",
  title: "AI-Powered Full-Stack Developer & Power Generation Engineer",
  tagline: "Bridging heavy industrial energy systems with high-performance Android applications and modern full-stack web platforms.",
  bio: "Experienced Power Generation Engineer and Full-Stack Developer specializing in industrial SCADA telemetry, gas turbine plant maintenance (JMS 420, CAT generators), Android application development (Car Hisab, Momspire), and modern web architecture.",
  location: "Global / Remote",
  email: "mdmahfuj0987@gmail.com",
  phone: "+880 1606-665209",
  github: "https://github.com",
  linkedin: "https://linkedin.com",
  twitter: "https://twitter.com",
  avatarUrl: "/public/assets/aistudio/Screenshot_20261201_041832_1f859006.png",
  resumeUrl: "#",
  skills: [
    "Android Development", "Jetpack Compose", "React & TypeScript", "Node.js & Express", 
    "Firebase Firestore & Auth", "Power Plant SCADA", "Turbine Maintenance", "Thermodynamic Modeling"
  ],
  services: [
    "Full-Stack Web App Development", "Android Mobile App Engineering", 
    "Industrial Plant SCADA & Maintenance Systems", "AI & Machine Learning Integration"
  ]
};

export const initialProjects: Project[] = [
  {
    id: "proj-car-hisab",
    title: "Car Hisab - Income & Expense Manager",
    slug: "car-hisab",
    category: "android",
    summary: "Secure & reliable digital income-expense accounts and trip calculation app for vehicle owners.",
    description: "Developed Car Hisab (v5.2.0), a feature-rich Android mobile application for tracking vehicle earnings, maintenance costs, fuel expenses, and real-time net profit calculation with Firebase cloud data backup sync and built-in calculator.",
    techStack: ["Android SDK", "Java/Kotlin", "Firebase Firestore", "SQLite", "Material UI"],
    metrics: ["100% Secure Cloud Backup", "Real-time Trip Profit Analytics"],
    imageUrl: "/public/assets/aistudio/Screenshot_20261201_041835_com.aistudio.carhisab.dxvtr_f3658beb.jpg",
    galleryImages: [
      "/public/assets/aistudio/Screenshot_20261201_041844_com.aistudio.carhisab.dxvtr_a3a5c84d.jpg",
      "/public/assets/aistudio/Screenshot_20261201_041914_com.aistudio.carhisab.dxvtr_c08026b0.jpg",
      "/public/assets/aistudio/Screenshot_20261201_041900_com.aistudio.carhisab.dxvtr_5a0cd882.jpg",
      "/public/assets/aistudio/Screenshot_20261201_041850_com.aistudio.carhisab.dxvtr_6d5db59e.jpg",
      "/public/assets/aistudio/Screenshot_20261201_041907_com.aistudio.carhisab.dxvtr_3f914cac.jpg"
    ],
    githubUrl: "https://github.com",
    apkUrl: "https://example.com",
    featured: true,
    order: 1,
    createdAt: Date.now() - 86400000 * 5
  },
  {
    id: "proj-maintex",
    title: "Maintex - Plant Operations & SCADA Web",
    slug: "maintex-plant-ops",
    category: "web",
    summary: "Industrial plant operations, asset hierarchy, and scheduled maintenance tracking platform.",
    description: "Engineered Maintex web platform for Ishraq Cotton Mill and heavy industrial facilities. Features include real-time equipment breakdown monitoring, 2k/hourly scheduled maintenance countdowns for JMS 420 generators, spare parts inventory, and super admin governance.",
    techStack: ["React 19", "TypeScript", "Node.js", "Express", "Tailwind CSS", "WebSockets"],
    metrics: ["Zero Unplanned Downtime", "Real-time JMS 420 Telemetry Sync"],
    imageUrl: "/public/assets/aistudio/Screenshot_20261201_041701_com.android.chrome_7b5bb6e7.jpg",
    galleryImages: [
      "/public/assets/aistudio/Screenshot_20261201_041715_com.android.chrome_716d6752.jpg",
      "/public/assets/aistudio/Screenshot_20261201_041706_com.android.chrome_a4c0a55f.jpg",
      "/public/assets/aistudio/Screenshot_20261201_041722_com.android.chrome_257f071b.jpg"
    ],
    githubUrl: "https://github.com",
    liveUrl: "https://example.com",
    featured: true,
    order: 2,
    createdAt: Date.now() - 86400000 * 10
  },
  {
    id: "proj-power-gen",
    title: "Industrial Power Generation & Plant Overhaul",
    slug: "industrial-power-gen",
    category: "engineering",
    summary: "Commissioning, operation, and maintenance of heavy-duty CAT and Jenbacher gas generator sets.",
    description: "Professional engineering oversight of combined gas engine power plants (including JMS 420 and Caterpillar CAT generator skids). Managed mechanical overhauls, combustion tuning, safety interlocks, and thermal efficiency optimization.",
    techStack: ["SCADA Systems", "PLC Controls", "Thermodynamics", "Engine Diagnostics"],
    metrics: ["15% Lower Emissions", "High Availability 850MW Plants"],
    imageUrl: "/public/assets/aistudio/1796077463559_2aba3bd4.jpg",
    galleryImages: [
      "/public/assets/aistudio/1796077454785_9051bfb1.jpg",
      "/public/assets/aistudio/1796077474732_1ccecac5.jpg",
      "/public/assets/aistudio/1796077463558_f15821ac.jpg"
    ],
    featured: true,
    order: 3,
    createdAt: Date.now() - 86400000 * 15
  },
  {
    id: "proj-momspire",
    title: "Momspire - Fitness & Wellness App",
    slug: "momspire-fitness",
    category: "android",
    summary: "Custom Android fitness application for health, daily workouts, and hydration tracking.",
    description: "Designed and developed Momspire Android app interface and core workflows focusing on personal wellness, yoga routines, and quick core workout sessions.",
    techStack: ["Android SDK", "Kotlin", "Material Design", "Firebase"],
    metrics: ["30+ Custom Workout Modules", "Intuitive Dark UI Experience"],
    imageUrl: "/public/assets/aistudio/1796077437038_02b9a706.jpg",
    githubUrl: "https://github.com",
    featured: false,
    order: 4,
    createdAt: Date.now() - 86400000 * 20
  },
  {
    id: "proj-interplan",
    title: "Interplan - Mobile UI/UX Portfolio",
    slug: "interplan-ui",
    category: "android",
    summary: "Comprehensive finance and wallet mobile app UI/UX design containing 50+ screens.",
    description: "Created full design system and UI prototype for Interplan mobile wallet covering purse management, automated transactions, charts, and statistics.",
    techStack: ["Figma", "Adobe XD", "Photoshop", "Illustrator"],
    metrics: ["50+ Production-Ready Screens", "10-Week Complete UI System"],
    imageUrl: "/public/assets/aistudio/1796077415994_2c00b3b8.jpg",
    liveUrl: "https://example.com",
    featured: false,
    order: 5,
    createdAt: Date.now() - 86400000 * 25
  },
  {
    id: "proj-hova",
    title: "Hova Rental - Property App UI",
    slug: "hova-rental-ui",
    category: "android",
    summary: "Residential and commercial property rental mobile application design.",
    description: "Designed 30+ screens for Hova Rental platform connecting tenants and landlords with secure mobile verification and leasing workflows.",
    techStack: ["Figma", "UI/UX Design", "Prototyping"],
    metrics: ["30+ Screens", "Complete User Journey Mapping"],
    imageUrl: "/public/assets/aistudio/1796077429581_6b1b1d16.jpg",
    liveUrl: "https://example.com",
    featured: false,
    order: 6,
    createdAt: Date.now() - 86400000 * 30
  }
];

export const initialExperience: ExperienceItem[] = [
  {
    id: "exp-1",
    role: "Lead Full-Stack & Android Developer",
    company: "MMRK Innovations & Independent Tech",
    period: "2021 - Present",
    location: "Global / Remote",
    category: "development",
    description: [
      "Engineered Car Hisab v5.2.0, providing vehicle owners with real-time income, expense, and trip profit analytics.",
      "Developed Maintex industrial SCADA and plant maintenance web application for Ishraq Cotton Mill.",
      "Built custom Android mobile applications and web dashboards integrating Firebase Auth and Firestore cloud sync."
    ]
  },
  {
    id: "exp-2",
    role: "Power Generation & Plant Operations Engineer",
    company: "Heavy Industrial & Power Facilities",
    period: "2016 - 2021",
    location: "On-Site / Plant Operations",
    category: "engineering",
    description: [
      "Supervised operation and scheduled overhauls of combined-cycle gas engine generator sets (JMS 420 & CAT).",
      "Maintained automated PLC safety interlocks, telemetry logs, and plant asset hierarchy systems.",
      "Optimized heat rate efficiency and minimized thermal stress during plant startup and shutdown sequences."
    ]
  }
];
