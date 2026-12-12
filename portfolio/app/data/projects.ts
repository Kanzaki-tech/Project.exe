import type { Project } from "../types/project";

export const projects: Project[] = [
  {
    id: "calendar",
    date: "2026.12 — RELEASED",
    label: "PROJECT 01 — RELEASED 2026.12",
    title: "CALENDAR APP",

    summary:
      "AIによる予定入力とリマインダー機能を備えた、クラウド対応のカレンダーアプリケーション。",

    description:
      "予定の作成・編集・管理を直感的に行えるカレンダーアプリ。AIによる自然言語からの予定入力やリマインダー機能を実装しました。",

    image: {
      src: "/calendar-app.png",
      alt: "Calendar Appの画面",
      width: 1536,
      height: 1024,
    },

    summaryTechnologies: [
      "React",
      "Next.js",
      "TypeScript",
      "Supabase",
    ],

    technologies: [
      "React",
      "Next.js",
      "TypeScript",
      "Supabase",
      "Gemini API",
    ],

    features: [
      "月表示と予定の作成・編集",
      "Supabaseによるユーザー認証・予定データ管理",
      "自然言語から予定を作成するAIモード",
      "リマインダー・通知機能",
    ],

    links: [
      {
        label: "GITHUB",
        href: "https://github.com/Kanzaki-tech/Project.exe/tree/main/calendar-app",
      },
      {
        label: "LIVE DEMO",
        href: "https://vela-nova.vercel.app/",
      },
    ],

    animation: "reveal-left",
    enableImagePreview: true,
  },

  {
    id: "hackathon",
    date: "2026.09",
    label: "PROJECT 02",
    title: "Hackathon — Audience Award",

    summary:
      "3人チームで地方創生をテーマにしたWebアプリケーションを開発。Supabaseを用いたバックエンド開発を担当。\nオーディエンス賞を受賞。",

    description:
      "3人チームで地方創生をテーマにしたWebアプリケーションを開発。Supabaseを用いたバックエンド開発を担当し、オーディエンス賞を受賞しました。",

    image: {
      src: "/Hackathon.JPG",
      alt: "ハッカソンの写真",
      width: 1200,
      height: 800,
    },

    technologies: ["Next.js", "Supabase"],
    animation: "reveal-right",
  },

  {
    id: "reizouko",
    date: "2026.11",
    label: "PROJECT 03 — 2026.11",
    title: "Hackathon — Grand Prize",

    summary:
      "「みんなの冷蔵庫」をチームで開発。気分に合わせてレシピを提案するWebアプリケーション。\n最優秀賞を受賞。",

    description:
      "「初めてを後押し」をテーマに、気分に合わせてレシピを提案するWebアプリケーション「みんなの冷蔵庫」をチームで開発しました。",

    image: {
      src: "/reizouko.jpg",
      alt: "みんなの冷蔵庫のアプリ画面",
      width: 1200,
      height: 800,
    },

    roles: [
      "アイデア・機能の提案",
      "UIの改善",
      "技術選定",
      "チームの進行管理",
      "プレゼンテーション",
    ],

    award: "🏆 ハッカソン最優秀賞",
    animation: "reveal-left",
  },
];