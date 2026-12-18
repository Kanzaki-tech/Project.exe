"use client";

import { shipporiMincho } from "./fonts";
import { useEffect, useLayoutEffect, useState, useRef } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { useLocalDraft, type DraftStatus } from "../lib/useLocalDraft";

type AiSchedule = {
  date: string;
  title: string;
  memo: string;
  goal: string;
  event_time: string;
  end_time: string;
};

type Reminder = {
  unit: "days" | "hours" | "minutes";
  value: number;
  time?: string | null;
};

type RecordDraft = {
  title: string;
  memo: string;
  goal: string;
  status: string;
  eventTime: string;
  endTime: string;
  reminders: Reminder[];
  pendingReminder: {
    unit: string | null;
    value: number | null;
    time: string;
  } | null;
};

type AiDraft = { input: string; schedules: AiSchedule[] };
type FeedbackDraft = {
  category: "bug" | "feature" | "other";
  message: string;
};

type EffectMode = "auto" | "spring" | "summer" | "autumn" | "winter" | "none";

type EffectSettings = {
  mode: EffectMode;
  count: number;
  speed: number;
  size: number;
  opacity: number;
};

const DEFAULT_CALENDAR_COLORS = {
  background: "#080808",
  cell: "#080808",
  border: "#222222",
  text: "#f5f5f5",
  accent: "#ffffff",
};

type CalendarColors = typeof DEFAULT_CALENDAR_COLORS;

const CALENDAR_COLOR_FIELDS = [
  { key: "background", label: "背景" },
  { key: "cell", label: "日付のマス" },
  { key: "border", label: "枠線" },
  { key: "text", label: "文字" },
  { key: "accent", label: "アクセント" },
] as const;

function colorLuminance(hex: string) {
  const rgb = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}

function colorContrast(a: string, b: string) {
  const x = colorLuminance(a);
  const y = colorLuminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const DEFAULT_EFFECT_SETTINGS: EffectSettings = {
  mode: "auto",
  count: 60,
  speed: 1,
  size: 1,
  opacity: 1,
};

function getRecordReminders(record: {
  reminders: Reminder[] | null;
  reminder_unit: string | null;
  reminder_value: number | null;
  reminder_time: string | null;
}): Reminder[] {
  if (record.reminders !== null) {
    return record.reminders;
  }

  const unit = record.reminder_unit;
  const value = record.reminder_value;

  if (
    (unit !== "days" && unit !== "hours" && unit !== "minutes") ||
    value === null
  ) {
    return [];
  }

  return [
    {
      unit,
      value,
      time: record.reminder_time,
    },
  ];
}

function AiTimeWheel({
  count,
  value,
  onChange,
  label,
}: {
  count: number;
  value: number;
  onChange: (value: number) => void;
  label: string;
}) {
  const wheelRef = useRef<HTMLDivElement>(null);
  const initialValue = useRef(value);

  useEffect(() => {
    if (wheelRef.current) {
      wheelRef.current.scrollTop = initialValue.current * 40;
    }
  }, []);

  return (
    <div className="ai-wheel">
      <div
        ref={wheelRef}
        className="ai-wheel-track"
        aria-label={label}
        tabIndex={0}
        onScroll={(e) => {
          const index = Math.round(e.currentTarget.scrollTop / 40);

          onChange(Math.max(0, Math.min(count - 1, index)));
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <button
            type="button"
            key={i}
            className={`ai-wheel-option ${value === i ? "active" : ""}`}
            onClick={() => {
              wheelRef.current?.scrollTo({
                top: i * 40,
                behavior: "auto",
              });
              onChange(i);
            }}
          >
            {String(i).padStart(2, "0")}
          </button>
        ))}
      </div>
    </div>
  );
}

function DraftNotice({ status, onDiscard }: {
  status: DraftStatus;
  onDiscard: () => void;
}) {
  if (!status) return null;
  return (
    <div className="draft-notice">
      <span role="status" className={status === "error" ? "draft-error" : ""}>
        {status === "saved"
          ? "✓ 下書きを自動保存しました"
          : "下書きを端末に保存できませんでした"}
      </span>
      <button type="button" onClick={() => {
        if (window.confirm("下書きを破棄しますか？")) onDiscard();
      }}>
        下書きを破棄
      </button>
    </div>
  );
}

export default function Home() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const [activeHoverDay, setActiveHoverDay] = useState<string | null>(null);
  const [activeHoverRecordId, setActiveHoverRecordId] = useState<string | null>(
    null,
  );
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [title, setTitle] = useState("");
  const [memo, setMemo] = useState("");
  const [goal, setGoal] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isDeadlineOpen, setIsDeadlineOpen] = useState(false);
  const [deadlineNoiseLines, setDeadlineNoiseLines] = useState<
    {
      top: number;
      left: number;
      width: number;
      height: number;
      delay: number;
      duration: number;
      opacity: number;
    }[]
  >([]);
  const [monthNoiseLines, setMonthNoiseLines] = useState<
    typeof deadlineNoiseLines
  >([]);
  const [aiNoiseLines, setAiNoiseLines] = useState<typeof deadlineNoiseLines>(
    [],
  );
  const [dayNoiseLines, setDayNoiseLines] = useState<typeof deadlineNoiseLines>(
    [],
  );
  const [previewNoiseLines, setPreviewNoiseLines] = useState<
    typeof deadlineNoiseLines
  >([]);

  const [previewNoiseRun, setPreviewNoiseRun] = useState(0);
  const [isNoiseEnabled, setIsNoiseEnabled] = useState(true);
  const [isEffectSettingsOpen, setIsEffectSettingsOpen] = useState(false);
  const [isEffectSettingsClosing, setIsEffectSettingsClosing] = useState(false);
  const effectDialogRef = useRef<HTMLDialogElement>(null);

  const [calendarColors, setCalendarColors] = useState<CalendarColors>(
    { ...DEFAULT_CALENDAR_COLORS },
  );

  const [calendarColorsLoaded, setCalendarColorsLoaded] = useState(false);
  const [calendarColorSaveError, setCalendarColorSaveError] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vela-nova-calendar-colors");

      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CalendarColors> | null;
        const next = { ...DEFAULT_CALENDAR_COLORS };

        for (const { key } of CALENDAR_COLOR_FIELDS) {
          const value = parsed?.[key];

          if (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)) {
            next[key] = value.toLowerCase();
          }
        }

        setCalendarColors(next);
      }
    } catch {
      console.error("カラー設定の読み込みに失敗しました");
    } finally {
      setCalendarColorsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!calendarColorsLoaded) return;

    try {
      localStorage.setItem(
        "vela-nova-calendar-colors",
        JSON.stringify(calendarColors),
      );
      setCalendarColorSaveError(false);
    } catch {
      setCalendarColorSaveError(true);
    }
  }, [calendarColors, calendarColorsLoaded]);

  const hasCustomCalendarColors = CALENDAR_COLOR_FIELDS.some(
    ({ key }) => calendarColors[key] !== DEFAULT_CALENDAR_COLORS[key],
  );

  const calendarAccentText =
    colorContrast(calendarColors.accent, "#000000") >=
    colorContrast(calendarColors.accent, "#ffffff")
      ? "#000000" : "#ffffff";

  const lowCalendarContrast =
    colorContrast(calendarColors.text, calendarColors.background) < 4.5 ||
    colorContrast(calendarColors.text, calendarColors.cell) < 4.5;

  const calendarThemeStyle = {
    "--calendar-bg": calendarColors.background,
    "--calendar-cell": calendarColors.cell,
    "--calendar-border": calendarColors.border,
    "--calendar-text": calendarColors.text,
    "--calendar-accent": calendarColors.accent,
    "--calendar-accent-text": calendarAccentText,
  } as React.CSSProperties;

  useEffect(() => {
    const dialog = effectDialogRef.current;

    if (!dialog) return;

    if (isEffectSettingsOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isEffectSettingsOpen && dialog.open) {
      dialog.close();
    }
  }, [isEffectSettingsOpen]);

  const [effectSettings, setEffectSettings] = useState<EffectSettings>(
    DEFAULT_EFFECT_SETTINGS,
  );
  const closeEffectSettings = () => {
    if (isEffectSettingsClosing) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsEffectSettingsOpen(false);
      return;
    }

    setIsEffectSettingsClosing(true);
  };

  useEffect(() => {
    if (!isEffectSettingsClosing) return;

    const timer = window.setTimeout(() => {
      setIsEffectSettingsOpen(false);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [isEffectSettingsClosing]);
  const [isEffectSettingsLoaded, setIsEffectSettingsLoaded] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("vela-nova-effects");

      if (!saved) return;

      const parsed: Partial<EffectSettings> = JSON.parse(saved);

      if (!parsed || typeof parsed !== "object") return;

      const validModes: EffectMode[] = [
        "auto",
        "spring",
        "summer",
        "autumn",
        "winter",
        "none",
      ];

      const clamp = (
        value: unknown,
        min: number,
        max: number,
        fallback: number,
      ) =>
        typeof value === "number" && Number.isFinite(value)
          ? Math.min(max, Math.max(min, value))
          : fallback;

      setEffectSettings({
        mode:
          parsed.mode && validModes.includes(parsed.mode)
            ? parsed.mode
            : "auto",
        count: Math.round(clamp(parsed.count, 10, 150, 60)),
        speed: clamp(parsed.speed, 0.5, 2, 1),
        size: clamp(parsed.size, 0.5, 3, 1),
        opacity: clamp(parsed.opacity, 0.1, 1, 1),
      });
    } catch {
      console.error("演出設定の読み込みに失敗しました");
    } finally {
      setIsEffectSettingsLoaded(true);
    }
  }, []);
  useEffect(() => {
    if (!isEffectSettingsLoaded) return;

    try {
      localStorage.setItem("vela-nova-effects", JSON.stringify(effectSettings));
    } catch {
      console.error("演出設定の保存に失敗しました");
    }
  }, [effectSettings, isEffectSettingsLoaded]);
  const [snowflakes, setSnowflakes] = useState<
    {
      left: number;
      size: number;
      duration: number;
      delay: number;
      opacity: number;
      drift: number;
    }[]
  >([]);

  useEffect(() => {
    if (!isNoiseEnabled) {
      setSnowflakes([]);
      return;
    }

    setSnowflakes(
      Array.from({ length: effectSettings.count }, () => ({
        left: Math.random() * 100,
        size: 1 + Math.random() * 3,
        duration: 8 + Math.random() * 12,
        delay: Math.random() * -20,
        opacity: 0.15 + Math.random() * 0.65,
        drift: Math.random() * 60 - 30,
      })),
    );
  }, [isNoiseEnabled, effectSettings.count]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vela-nova-noise");

      if (saved !== null) {
        setIsNoiseEnabled(saved === "true");
      }
    } catch {
      console.error("演出設定の読み込みに失敗しました");
    }
  }, []);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiPrivacyAccepted, setAiPrivacyAccepted] = useState(false);
  const [aiSchedules, setAiSchedules] = useState<AiSchedule[]>([]);
  const [isDeadlineClosing, setIsDeadlineClosing] = useState(false);
  const [isModalClosing, setIsModalClosing] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [showLoginIntro, setShowLoginIntro] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [isResetMode, setIsResetMode] = useState(false);
  const [isResetSending, setIsResetSending] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isRecordSaving, setIsRecordSaving] = useState(false);
  const [isRecordDeleting, setIsRecordDeleting] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [feedbackNoiseLines, setFeedbackNoiseLines] = useState<
    typeof deadlineNoiseLines
  >([]);
  const [feedbackCategory, setFeedbackCategory] = useState<
    "bug" | "feature" | "other"
  >("bug");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [isFeedbackSending, setIsFeedbackSending] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  const [tutorialTarget, setTutorialTarget] = useState<{
    selector: string;
    top: number;
    left: number;
    width: number;
    height: number;
    atBottom: boolean;
  } | null>(null);

  useEffect(() => {
    if (!isNotificationOpen) return;

    const handleOutsideClick = (event: PointerEvent) => {
      if (
        event.target instanceof Element &&
        !event.target.closest(".notification-menu")
      ) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [isNotificationOpen]);
  const [emailPreference, setEmailPreference] = useState<{
    userId: string;
    enabled: boolean;
  } | null>(null);
  const [isEmailPreferenceSaving, setIsEmailPreferenceSaving] = useState(false);
  const [isAiSaving, setIsAiSaving] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiError, setAiError] = useState("");
  const isLoggedIn = user !== null;

  useLayoutEffect(() => {
    if (!isLoggedIn || !hasCustomCalendarColors) return;

    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = calendarColors.background;

    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, [isLoggedIn, hasCustomCalendarColors, calendarColors.background]);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [exitingReminders, setExitingReminders] = useState<Reminder[]>([]);

  const isClearingReminders =
    reminders.length === 0 && exitingReminders.length > 0;

  useEffect(() => {
    if (exitingReminders.length === 0) return;

    const timer = setTimeout(() => {
      setExitingReminders([]);
    }, 350);

    return () => clearTimeout(timer);
  }, [exitingReminders]);
  const [monthDirection, setMonthDirection] = useState<"prev" | "next" | null>(
    null,
  );
  useEffect(() => {
    if (!isLoggedIn || !showLoginIntro) return;

    const timer = setTimeout(() => {
      setShowLoginIntro(false);
    }, 3300);

    return () => clearTimeout(timer);
  }, [isLoggedIn, showLoginIntro]);
  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        setShowLoginIntro(!!user);
        setUser(user);
      } catch (error) {
        console.error("認証確認エラー:", error);
      } finally {
        setIsAuthReady(true);
      }
    };

    getCurrentUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const [status, setStatus] = useState("未着手");

  const [eventTime, setEventTime] = useState("");

  const [endTime, setEndTime] = useState("");

  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);

  const [isEndTimePickerOpen, setIsEndTimePickerOpen] = useState(false);

  const [isReminderPickerOpen, setIsReminderPickerOpen] = useState(false);

  const [reminderUnit, setReminderUnit] = useState<string | null>(null);
  const [reminderValue, setReminderValue] = useState<number | null>(null);
  const [reminderTime, setReminderTime] = useState("09:00");

  const [reminderDays, setReminderDays] = useState<number | null>(null);

  useEffect(() => {
    let isActive = true;

    const fetchRecords = async () => {
      if (!user) {
        setRecords({});
        return;
      }

      const PAGE_SIZE = 500;

      const fetchPage = (afterId?: string) => {
        const query = supabase
          .from("records")
          .select("*")
          .eq("user_id", user.id)
          .order("id", { ascending: true })
          .limit(PAGE_SIZE);

        return afterId === undefined ? query : query.gt("id", afterId);
      };

      // 最初の500件を取得
      const { data, error } = await fetchPage();

      if (!isActive) return;

      if (error || !data) {
        console.error("予定取得エラー:", error?.message);
        return;
      }

      let page = data;

      // まだ取得していない予定があれば繰り返す
      while (page.length === PAGE_SIZE) {
        const lastId = page[page.length - 1].id;

        const { data: nextPage, error: nextError } = await fetchPage(lastId);

        if (!isActive) return;

        if (nextError || !nextPage) {
          console.error("予定取得エラー:", nextError?.message);
          return;
        }

        data.push(...nextPage);
        page = nextPage;
      }

      const convertedRecords: Record<
        string,
        {
          id: string;
          title: string;
          memo: string;
          goal: string;
          status: string;
          reminder_days: number | null;
          event_time: string | null;
          reminder_unit: string | null;
          reminder_value: number | null;
          reminder_time: string | null;
          reminders: Reminder[] | null;
          end_time: string | null;
        }[]
      > = {};

      data.forEach((record) => {
        if (!convertedRecords[record.date]) {
          convertedRecords[record.date] = [];
        }

        convertedRecords[record.date].push({
          id: record.id,
          title: record.title,
          memo: record.memo,
          goal: record.goal,
          status: record.status,
          reminder_days: record.reminder_days,
          event_time: record.event_time,
          end_time: record.end_time,
          reminder_unit: record.reminder_unit,
          reminder_value: record.reminder_value,
          reminder_time: record.reminder_time,
          reminders: record.reminders ?? null,
        });
      });

      setRecords(convertedRecords);
    };

    fetchRecords();

    return () => {
      isActive = false;
    };
  }, [user]);

  useEffect(() => {
    if (selectedDay !== null) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedDay]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("Service Worker登録エラー:", error);
    });
  }, []);

  const notificationUserId = user?.id;

  useEffect(() => {
    if (!notificationUserId) return;

    let cancelled = false;

    const fetchEmailPreference = async () => {
      const { data, error } = await supabase
        .from("notification_preferences")
        .select("email_enabled")
        .eq("user_id", notificationUserId)
        .maybeSingle();

      if (error) {
        console.error("メール通知設定取得エラー:", error.message);
        return;
      }

      if (!cancelled) {
        setEmailPreference({
          userId: notificationUserId,
          enabled: data?.email_enabled ?? false,
        });
      }
    };

    fetchEmailPreference();

    return () => {
      cancelled = true;
    };
  }, [notificationUserId]);

  const tutorialSteps = [
    {
      icon: "✦",
      title: "Welcome to Vela・Nova",
      description: "あなたの予定管理を、もっとスマートに。",
      target: null,
    },
    {
      icon: "＋",
      title: "CREATE SCHEDULE",
      description: "カレンダーの日付を押して、予定を登録・編集できます。",
      target: ".calendar-day:not(.empty-day) > span:first-child",
    },
    {
      icon: "◷",
      title: "REMINDERS",
      description:
        "ベルマークから通知を有効にできます。予定の編集画面では複数のリマインダーを設定できます。",
      target: ".notification-icon-button",
    },
    ...(process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_AI_PUBLIC_ENABLED === "true"
      ? [
          {
            icon: "✧",
            title: "AI SCHEDULE",
            description: "文章を入力するだけで、AIが予定を自動生成します。",
            target: ".ai-button",
          },
        ]
      : []),
    {
      icon: "▤",
      title: "DEADLINES",
      description: "予定の期限や進捗状況をまとめて確認できます。",
      target: ".deadline-button:not(.feedback-button)",
    },
  ];
  const tutorialTargetSelector = tutorialSteps[tutorialStep]?.target ?? null;

  const activeTutorialTarget = tutorialTargetSelector ? tutorialTarget : null;

  useLayoutEffect(() => {
    if (!isTutorialOpen || !tutorialTargetSelector) return;

    const target = document.querySelector<HTMLElement>(tutorialTargetSelector);

    if (!target) {
      setTutorialTarget(null);
      return;
    }

    const updatePosition = () => {
      const rect = target.getBoundingClientRect();

      setTutorialTarget({
        selector: tutorialTargetSelector,
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        atBottom: rect.top + rect.height / 2 > window.innerHeight / 2,
      });
    };

    target.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    const observer = new ResizeObserver(updatePosition);
    observer.observe(target);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      observer.disconnect();
    };
  }, [isTutorialOpen, tutorialTargetSelector]);

  const tutorialUserId = user?.id;

  useEffect(() => {
    if (!isAuthReady || !tutorialUserId || showLoginIntro) {
      setIsTutorialOpen(false);
      return;
    }

    const key = `vela-nova-tutorial-${tutorialUserId}`;

    try {
      const completed = localStorage.getItem(key);

      setTutorialStep(0);
      setIsTutorialOpen(completed !== "true");
    } catch {
      setTutorialStep(0);
      setIsTutorialOpen(true);
    }
  }, [isAuthReady, tutorialUserId, showLoginIntro]);

  const finishTutorial = () => {
    if (tutorialUserId) {
      try {
        localStorage.setItem(`vela-nova-tutorial-${tutorialUserId}`, "true");
      } catch {
        console.error("閲覧状態を保存できませんでした");
      }
    }

    setIsTutorialOpen(false);
  };

  const [records, setRecords] = useState<
    Record<
      string,
      {
        id: string;
        title: string;
        memo: string;
        goal: string;
        status: string;
        reminder_days: number | null;
        event_time: string | null;
        reminder_unit: string | null;
        reminder_value: number | null;
        reminder_time: string | null;
        reminders: Reminder[] | null;
        end_time: string | null;
      }[]
    >
  >({});

  const draftUserId = user?.id;
  const latestDraftUser = useRef(draftUserId);
  const recordDraft = useLocalDraft<RecordDraft>(draftUserId, {
    title, memo, goal, status, eventTime, endTime, reminders,
    pendingReminder: isReminderPickerOpen
      ? { unit: reminderUnit, value: reminderValue, time: reminderTime }
      : null,
  });
  const aiDraft = useLocalDraft<AiDraft>(draftUserId, {
    input: aiInput, schedules: aiSchedules,
  });
  const feedbackDraft = useLocalDraft<FeedbackDraft>(draftUserId, {
    category: feedbackCategory, message: feedbackMessage,
  });

  const applyRecordDraft = (draft: RecordDraft) => {
    setTitle(draft.title);
    setMemo(draft.memo);
    setGoal(draft.goal);
    setStatus(draft.status);
    setEventTime(draft.eventTime);
    setEndTime(draft.endTime);
    setReminders(draft.reminders);
    setExitingReminders([]);
    setReminderUnit(draft.pendingReminder?.unit ?? null);
    setReminderValue(draft.pendingReminder?.value ?? null);
    setReminderTime(draft.pendingReminder?.time ?? "09:00");
    setIsReminderPickerOpen(draft.pendingReminder !== null);
  };

  useLayoutEffect(() => {
    latestDraftUser.current = draftUserId;
    setSelectedDay(null);
    setSelectedRecordId(null);
    setIsModalClosing(false);
    setIsTimePickerOpen(false);
    setIsEndTimePickerOpen(false);
    setIsReminderPickerOpen(false);
    setIsAiOpen(false);
    setAiInput("");
    setAiSchedules([]);
    setAiPrivacyAccepted(false);
    setIsFeedbackOpen(false);
    setFeedbackMessage("");
    setFeedbackCategory("bug");
    setRecords({});
  }, [draftUserId]);

  const addReminder = () => {
    if (
      (reminderUnit !== "days" &&
        reminderUnit !== "hours" &&
        reminderUnit !== "minutes") ||
      reminderValue === null
    ) {
      return;
    }

    if (reminders.length >= 5) {
      alert("通知は最大5件まで設定できます");
      return;
    }

    const newReminder: Reminder = {
      unit: reminderUnit,
      value: reminderValue,
      time: reminderUnit === "days" ? reminderTime : null,
    };

    const isDuplicate = reminders.some(
      (reminder) =>
        reminder.unit === newReminder.unit &&
        reminder.value === newReminder.value &&
        (reminder.time?.slice(0, 5) ?? null) ===
          (newReminder.time?.slice(0, 5) ?? null),
    );

    if (isDuplicate) {
      alert("この通知タイミングは設定済みです");
      return;
    }

    setReminders((prev) => [...prev, newReminder]);
    setIsReminderPickerOpen(false);
  };

  const saveRecord = async () => {
    if (selectedDay === null || isRecordSaving || isModalClosing) return;

    for (const reminder of reminders) {
      if (!Number.isInteger(reminder.value) || reminder.value < 1) {
        alert("通知までの数値は1以上の整数で入力してください");
        return;
      }

      if (
        (reminder.unit === "hours" || reminder.unit === "minutes") &&
        !eventTime
      ) {
        alert("予定の開始時刻を設定してください");
        return;
      }

      if (reminder.unit === "days" && !reminder.time) {
        alert("通知する時刻を設定してください");
        return;
      }
    }
    setIsRecordSaving(true);

    try {
      // 現在ログインしているユーザーを取得
      // 現在ログインしているユーザーを取得
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user || user.id !== draftUserId) {
        console.error("ユーザーを取得できません:", userError);
        return;
      }

      console.log("ログイン中のユーザーID:", user.id);

      const dateKey = getDateKey(selectedDay);

      const recordData = {
        user_id: user.id,
        date: dateKey,
        title,
        memo,
        goal,
        status,
        reminder_days: null,
        event_time: eventTime || null,
        end_time: endTime || null,
        reminder_unit: null,
        reminder_value: null,
        reminder_time: null,
        reminders: reminders,
      };

      const { data, error } =
        selectedRecordId === null
          ? await supabase.from("records").insert(recordData).select().single()
          : await supabase
              .from("records")
              .update(recordData)
              .eq("id", selectedRecordId)
              .eq("user_id", user.id)
              .select()
              .single();

      if (error) {
        console.error("保存エラー:", error.message);

        if (error.code === "PT429") {
          alert(error.message);
        } else {
          alert("予定の保存に失敗しました");
        }

        return;
      }

      if (!data || latestDraftUser.current !== draftUserId) return;

      setRecords((prev) => {
        const dayRecords = prev[dateKey] ?? [];

        const updatedRecords =
          selectedRecordId === null
            ? [...dayRecords, data]
            : dayRecords.map((record) =>
                record.id === data.id ? data : record,
              );

        return {
          ...prev,
          [dateKey]: updatedRecords,
        };
      });

      recordDraft.finish();
      if (latestDraftUser.current === draftUserId) closeModal();
    } catch (error) {
      console.error("保存エラー:", error);
      alert("予定の保存に失敗しました");
    } finally {
      setIsRecordSaving(false);
    }
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const autoSeason =
    month >= 2 && month <= 4
      ? "spring"
      : month >= 5 && month <= 7
        ? "summer"
        : month >= 8 && month <= 10
          ? "autumn"
          : "winter";

  const season =
    effectSettings.mode === "auto" ? autoSeason : effectSettings.mode;
  const getDateKey = (day: number) => {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };
  const today = new Date();

  const isToday = (day: number) => {
    return (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    );
  };
  const getDaysLeftByDate = (date: string) => {
    const [y, m, d] = date.split("-").map(Number);

    const targetDate = Date.UTC(y, m - 1, d);

    const todayDate = Date.UTC(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );

    return (targetDate - todayDate) / (1000 * 60 * 60 * 24);
  };

  const getDaysLeft = (day: number) => {
    return getDaysLeftByDate(getDateKey(day));
  };

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days = Array.from({ length: daysInMonth }, (_, index) => index + 1);

  const totalRows = Math.ceil((firstDay + daysInMonth) / 7);

  const getRippleDelay = (index: number) => {
    const row = Math.floor(index / 7);
    const col = index % 7;

    const centerRow = (totalRows - 1) / 2;
    const centerCol = 3;

    const distance = Math.hypot(row - centerRow, col - centerCol);

    return `${1.5 + distance * 0.18}s`;
  };

  const createNoiseLines = () => {
    if (!isNoiseEnabled) return [];

    return Array.from({ length: 100 }, () => ({
      top: Math.random() * 100,
      left: Math.random() * 100,
      width: 2 + Math.random() * 20,
      height: 1 + Math.random(),
      delay: Math.random() * 0.3,
      duration: 0.2 + Math.random() * 0.3,
      opacity: 0.2 + Math.random() * 0.5,
    }));
  };
  const openRecordPreview = (date: string, recordId: string | null = null) => {
    setPreviewNoiseLines(createNoiseLines());
    setPreviewNoiseRun((prev) => prev + 1);

    setActiveHoverRecordId(recordId);
    setActiveHoverDay(date);
  };
  const toggleNoise = () => {
    const next = !isNoiseEnabled;

    setIsNoiseEnabled(next);

    if (!next) {
      setDeadlineNoiseLines([]);
      setMonthNoiseLines([]);
      setAiNoiseLines([]);
      setDayNoiseLines([]);
      setPreviewNoiseLines([]);
      setFeedbackNoiseLines([]);
    }

    try {
      localStorage.setItem("vela-nova-noise", String(next));
    } catch {
      console.error("演出設定の保存に失敗しました");
    }
  };
  const previousMonth = () => {
    setMonthNoiseLines(createNoiseLines());

    setActiveHoverDay(null);
    setMonthDirection("prev");
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setMonthNoiseLines(createNoiseLines());

    setActiveHoverDay(null);
    setMonthDirection("next");
    setCurrentDate(new Date(year, month + 1, 1));
  };

  useEffect(() => {
    if (monthNoiseLines.length === 0) return;

    const timer = window.setTimeout(() => {
      setMonthNoiseLines([]);
    }, 850);

    return () => window.clearTimeout(timer);
  }, [monthNoiseLines]);

  const deleteRecord = async () => {
    if (selectedDay === null || selectedRecordId === null || !user) {
      return;
    }

    const isConfirmed = window.confirm("選択した予定を削除しますか？");

    if (!isConfirmed) return;

    setIsRecordDeleting(true);

    try {
      const dateKey = getDateKey(selectedDay);

      const { error } = await supabase
        .from("records")
        .delete()
        .eq("id", selectedRecordId)
        .eq("user_id", user.id);

      if (error) {
        console.error("削除エラー:", error);
        return;
      }

      if (latestDraftUser.current !== draftUserId) return;
      setRecords((prev) => ({
        ...prev,
        [dateKey]: (prev[dateKey] ?? []).filter(
          (record) => record.id !== selectedRecordId,
        ),
      }));

      recordDraft.finish();
      if (latestDraftUser.current === draftUserId) closeModal();
    } catch (error) {
      console.error("削除エラー:", error);
      alert("予定の削除に失敗しました");
    } finally {
      setIsRecordDeleting(false);
    }
  };

  const openDay = (
    day: number, dateKey = getDateKey(day), recordId?: string | null,
  ) => {
    setActiveHoverDay(null);
    const dayRecords = records[dateKey] ?? [];
    const record = recordId === null
      ? undefined
      : recordId !== undefined
        ? dayRecords.find((item) => item.id === recordId)
        : recordDraft.hasDraft(`record:${dateKey}:new`)
          ? undefined : dayRecords[0];

    if (recordId && !record) return;

    setSelectedRecordId(record?.id ?? null);
    applyRecordDraft(recordDraft.start(
      `record:${dateKey}:${record?.id ?? "new"}`,
      {
        title: record?.title ?? "",
        memo: record?.memo ?? "",
        goal: record?.goal ?? "",
        status: record?.status ?? "未着手",
        eventTime: record?.event_time ?? "",
        endTime: record?.end_time ?? "",
        reminders: record ? getRecordReminders(record) : [],
        pendingReminder: null,
      },
    ));
    setDayNoiseLines(createNoiseLines());
    setSelectedDay(day);
  };

  const openAiModal = () => {
    const draft = aiDraft.start("ai", { input: "", schedules: [] });
    setAiInput(draft.input);
    setAiSchedules(draft.schedules);
    setAiPrivacyAccepted(false);
    setAiError("");
    setAiNoiseLines(createNoiseLines());
    setIsAiOpen(true);
  };

  const openFeedbackModal = () => {
    const draft = feedbackDraft.start("feedback", {
      category: "bug", message: "",
    });
    setFeedbackCategory(draft.category);
    setFeedbackMessage(draft.message);
    setFeedbackError("");
    setFeedbackSuccess(false);
    setFeedbackNoiseLines(createNoiseLines());
    setIsFeedbackOpen(true);
  };

  const sendFeedback = async () => {
    if (isFeedbackSending) return;

    setFeedbackError("");
    setFeedbackSuccess(false);

    const message = feedbackMessage.trim();

    if (!message) {
      setFeedbackError("内容を入力してください。");
      return;
    }

    if (message.length > 2000) {
      setFeedbackError("2000文字以内で入力してください。");
      return;
    }

    setIsFeedbackSending(true);

    try {
      const { error } = await supabase.from("app_feedback").insert({
        category: feedbackCategory,
        message: message,
      });

      if (error) {
        if (error.code === "PT429") {
          setFeedbackError(
            "投稿は1日5件まで、60秒以上の間隔を空けて送信してください。",
          );
          return;
        }

        throw error;
      }

      if (latestDraftUser.current !== draftUserId) return;
      feedbackDraft.finish();
      setFeedbackSuccess(true);
      setFeedbackMessage("");
    } catch {
      setFeedbackError("送信に失敗しました。もう一度お試しください。");
    } finally {
      setIsFeedbackSending(false);
    }
  };

  const openDeadlinePanel = () => {
    setDeadlineNoiseLines(createNoiseLines());
    setIsDeadlineOpen(true);
  };

  const closeDeadlinePanel = () => {
    setIsDeadlineClosing(true);

    setTimeout(() => {
      setIsDeadlineOpen(false);
      setIsDeadlineClosing(false);
    }, 350);
  };
  const openDeadlineRecord = (date: string, recordId: string) => {
    if (isDeadlineClosing) return;

    const [targetYear, targetMonth] = date.split("-").map(Number);

    setMonthDirection(null);
    setCurrentDate(new Date(targetYear, targetMonth - 1, 1));

    openRecordPreview(date, recordId);
  };
  const activeDeadlineRecords = Object.entries(records)
    .flatMap(([date, dayRecords]) =>
      dayRecords.map((record) => ({ date, record })),
    )
    .filter(
      ({ date, record }) =>
        record.status !== "完了" && getDaysLeftByDate(date) >= 0,
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  const overdueDeadlineRecords = Object.entries(records)
    .flatMap(([date, dayRecords]) =>
      dayRecords.map((record) => ({ date, record })),
    )
    .filter(
      ({ date, record }) =>
        record.status !== "完了" && getDaysLeftByDate(date) < 0,
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const completedDeadlineRecords = Object.entries(records)
    .flatMap(([date, dayRecords]) =>
      dayRecords.map((record) => ({
        date,
        record,
      })),
    )
    .filter(({ record }) => record.status === "完了")
    .sort((a, b) => b.date.localeCompare(a.date));

  const generateAiSchedule = async () => {
    if (isAiGenerating || isAiSaving) return;

    if (!aiInput.trim()) {
      setAiError("予定の内容を入力してください");
      return;
    }

    setIsAiGenerating(true);
    setAiError("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session || session.user.id !== draftUserId) {
        setAiError("ログインしてください");
        return;
      }

      const response = await fetch("/api/ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          text: aiInput,
          privacyAccepted: aiPrivacyAccepted,
        }),
      });

      const data = await response.json();
      if (latestDraftUser.current !== draftUserId) return;

      if (!response.ok || !Array.isArray(data.schedules)) {
        setAiError(data.error || "予定の生成に失敗しました");
        return;
      }

      if (data.schedules.length === 0) {
        setAiError("日付や予定の内容をより詳しく入力してください");
        return;
      }

      setAiSchedules(data.schedules);
    } catch (error) {
      console.error("AI生成エラー:", error);
      setAiError("通信エラーが発生しました");
    } finally {
      setIsAiGenerating(false);
    }
  };

  const updateAiSchedule = (
    index: number,
    field: keyof AiSchedule,
    value: string,
  ) => {
    if (isAiSaving || isAiGenerating) return;

    setAiSchedules((prev) =>
      prev.map((schedule, i) =>
        i === index ? { ...schedule, [field]: value } : schedule,
      ),
    );
  };

  const removeAiSchedule = (index: number) => {
    if (isAiSaving || isAiGenerating) return;

    setAiSchedules((prev) => prev.filter((_, i) => i !== index));
  };

  const saveAiSchedules = async () => {
    if (aiSchedules.length === 0 || isAiSaving || isAiGenerating) return;
    if (
      aiSchedules.some(
        (schedule) =>
          !schedule.title.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(schedule.date),
      )
    ) {
      setAiError("タイトルと日付を正しく入力してください");
      return;
    }

    setAiError("");
    setIsAiSaving(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user || user.id !== draftUserId) {
        throw new Error("ユーザーを取得できません");
      }

      const recordData = aiSchedules.map((schedule) => ({
        user_id: user.id,
        date: schedule.date,
        title: schedule.title,
        memo: schedule.memo,
        goal: schedule.goal,
        status: "未着手",
        event_time: schedule.event_time || null,
        end_time: schedule.end_time || null,
        reminder_days: null,
        reminder_unit: null,
        reminder_value: null,
        reminder_time: null,
      }));

      const { data, error } = await supabase
        .from("records")
        .insert(recordData)
        .select();

      if (error) throw error;

      if (!data) throw new Error("保存結果を取得できません");
      if (latestDraftUser.current !== draftUserId) return;

      setRecords((prev) => {
        const next = { ...prev };

        data.forEach((record) => {
          next[record.date] = [...(next[record.date] ?? []), record];
        });

        return next;
      });

      aiDraft.finish();
      setAiSchedules([]);
      setAiInput("");
      setIsAiOpen(false);
    } catch (error) {
      console.error("AI予定の保存エラー:", error);
      alert("予定の保存に失敗しました");
    } finally {
      setIsAiSaving(false);
    }
  };

  const selectedDayRecords =
    selectedDay === null ? [] : (records[getDateKey(selectedDay)] ?? []);

  const closeModal = () => {
    setIsModalClosing(true);

    setTimeout(() => {
      setSelectedDay(null);
      setIsModalClosing(false);
    }, 350);
  };
  const sendPasswordReset = async () => {
    if (isResetSending) return;

    setAuthError("");
    setAuthMessage("");

    if (!email.trim()) {
      setAuthError("メールアドレスを入力してください");
      return;
    }

    setIsResetSending(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        },
      );

      if (error) {
        setAuthError(
          error.status === 429
            ? "送信回数の上限に達しました。時間を空けてお試しください"
            : "メールの送信に失敗しました",
        );
        return;
      }

      setAuthMessage(
        "登録済みのメールアドレスであれば、再設定メールが届きます。迷惑メールフォルダもご確認ください。",
      );
    } catch {
      setAuthError("通信エラーが発生しました");
    } finally {
      setIsResetSending(false);
    }
  };
  const signUp = async () => {
    setAuthError("");
    setAuthMessage("");

    if (!password || !confirmPassword) {
      setAuthError("パスワードを入力してください");
      return;
    }

    if (password !== confirmPassword) {
      setAuthError("パスワードが一致していません");
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        emailRedirectTo: window.location.origin + "/",
      },
    });

    if (error) {
      console.error("新規登録エラー:", error);

      setAuthError("アカウントの作成に失敗しました");
      setAuthMessage("");
      return;
    }
    setAuthError("");
    setAuthMessage(
      "確認メールを送信しました。届かない場合は、迷惑メールフォルダもご確認ください。",
    );

    console.log("新規登録成功:", data);
  };

  const signIn = async () => {
    if (showLoginIntro) return;

    setShowLoginIntro(true);
    setAuthError("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        setShowLoginIntro(false);
        setAuthError("メールアドレスまたはパスワードが違います");
        return;
      }

      setUser(data.user);

      console.log("ログイン成功");
    } catch (error) {
      setShowLoginIntro(false);
      setAuthError("通信エラーが発生しました");
    }
  };
  const signOut = async () => {
    let pushCleanupFailed = false;

    try {
      if (user && "serviceWorker" in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();

        const subscription = await registration?.pushManager?.getSubscription();

        if (subscription) {
          const { error } = await supabase
            .from("push_subscriptions")
            .delete()
            .eq("user_id", user.id)
            .eq("endpoint", subscription.endpoint);

          if (error) {
            console.error("Push購読情報の削除エラー:", error.message);
            pushCleanupFailed = true;
          }

          const unsubscribed = await subscription.unsubscribe();

          if (!unsubscribed) {
            pushCleanupFailed = true;
          }
        }
      }
    } catch (error) {
      console.error("Push購読解除エラー:", error);
      pushCleanupFailed = true;
    }

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("ログアウトエラー:", error);
      alert("ログアウトに失敗しました");
      return;
    }

    if (pushCleanupFailed) {
      alert("ログアウトしましたが、通知の解除を確認できませんでした。");
    }

    console.log("ログアウト成功");
  };

  const toggleEmailNotification = async () => {
    if (
      !user ||
      !emailPreference ||
      emailPreference.userId !== user.id ||
      isEmailPreferenceSaving
    ) {
      return;
    }

    const userId = user.id;
    const nextEnabled = !emailPreference.enabled;

    setIsEmailPreferenceSaving(true);

    try {
      const { error } = await supabase.from("notification_preferences").upsert(
        {
          user_id: userId,
          email_enabled: nextEnabled,
        },
        { onConflict: "user_id" },
      );

      if (error) throw error;

      setEmailPreference((prev) =>
        prev?.userId === userId ? { userId, enabled: nextEnabled } : prev,
      );
    } catch {
      alert("メール通知設定の保存に失敗しました");
    } finally {
      setIsEmailPreferenceSaving(false);
    }
  };

  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
      alert("このブラウザは通知に対応していません");
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      alert("通知が許可されました！");
    } else {
      alert("通知が許可されませんでした");
    }
  };

  const subscribeToPush = async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      alert("このブラウザはWeb Pushに対応していません");
      return;
    }

    if (Notification.permission !== "granted") {
      alert("先に通知を許可してください");
      return;
    }

    const registration = await navigator.serviceWorker.ready;

    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

    if (!publicKey) {
      console.error("VAPID公開鍵が設定されていません");
      return;
    }

    const padding = "=".repeat((4 - (publicKey.length % 4)) % 4);
    const base64 = (publicKey + padding).replace(/-/g, "+").replace(/_/g, "/");

    const raw = atob(base64);
    const applicationServerKey = Uint8Array.from(raw, (char) =>
      char.charCodeAt(0),
    );

    try {
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
      const subscriptionData = subscription.toJSON();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error("ユーザー取得エラー:", userError);
        return;
      }

      if (!subscriptionData.keys?.p256dh || !subscriptionData.keys?.auth) {
        console.error("購読情報の取得に失敗しました");
        return;
      }

      const { error } = await supabase.from("push_subscriptions").upsert(
        {
          user_id: user.id,
          platform: "web",
          endpoint: subscription.endpoint,
          p256dh: subscriptionData.keys.p256dh,
          auth_key: subscriptionData.keys.auth,
        },
        {
          onConflict: "user_id,endpoint",
          ignoreDuplicates: true,
        },
      );

      if (error) {
        console.error("購読情報の保存エラー:", error.message);

        if (error.code === "PT429") {
          alert(error.message);
        } else {
          alert("Push通知の登録に失敗しました");
        }

        return;
      }

      alert("Push購読情報を保存しました！");
    } catch (error) {
      console.error("Push購読エラー:", error);
    }
  };
  if (!isAuthReady || (!user && showLoginIntro)) {
    return (
      <main className={`app-loading ${shipporiMincho.className}`}>
        <div className="loading-spinner" aria-hidden="true" />
        <p role="status">LOADING</p>
      </main>
    );
  }
  if (!user) {
    return (
      <main className={`calendar-page auth-page ${shipporiMincho.className}`}>
        <div className="auth-container">
          <h1>{isResetMode ? "Reset Password" : "Calendar"}</h1>

          <p>
            {isResetMode
              ? "登録済みのメールアドレスを入力してください"
              : isSignUp
                ? "アカウントを作成してください"
                : "ログインしてください"}
          </p>

          <input
            type="email"
            placeholder="メールアドレス"
            aria-label="メールアドレス"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {!isResetMode && (
            <input
              type="password"
              placeholder="パスワード"
              aria-label="パスワード"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
          {isSignUp && !isResetMode && (
            <input
              type="password"
              placeholder="パスワード（確認）"
              aria-label="パスワード（確認）"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          )}
          {authError && (
            <p className="auth-error" role="alert">
              {authError}
            </p>
          )}

          {authMessage && (
            <p className="auth-message" role="status">
              {authMessage}
            </p>
          )}

          {isResetMode ? (
            <button onClick={sendPasswordReset} disabled={isResetSending}>
              {isResetSending ? "SENDING..." : "SEND EMAIL"}
            </button>
          ) : isSignUp ? (
            <button onClick={signUp}>SIGN UP</button>
          ) : (
            <button onClick={signIn}>LOGIN</button>
          )}

          {!isSignUp && !isResetMode && (
            <button
              className="auth-switch"
              onClick={() => {
                setIsResetMode(true);
                setPassword("");
                setConfirmPassword("");
                setAuthError("");
                setAuthMessage("");
              }}
            >
              パスワードをお忘れの方はこちら
            </button>
          )}

          <button
            className="auth-switch"
            disabled={isResetSending}
            onClick={() => {
              if (isResetMode) {
                setIsResetMode(false);
                setIsSignUp(false);
              } else {
                setIsSignUp(!isSignUp);
              }

              setPassword("");
              setConfirmPassword("");
              setAuthError("");
              setAuthMessage("");
            }}
          >
            {isResetMode
              ? "ログイン画面に戻る"
              : isSignUp
                ? "すでにアカウントをお持ちの方 → LOGIN"
                : "アカウントをお持ちでない方 → CREATE ACCOUNT"}
          </button>
        </div>
      </main>
    );
  }
  return (
    <main
      className={`calendar-page ${shipporiMincho.className} ${
        showLoginIntro ? "login-intro-active" : ""
      }`}
      data-calendar-theme={hasCustomCalendarColors ? "custom" : "default"}
      style={calendarThemeStyle}
    >
      {isNoiseEnabled && season !== "none" && (
        <div className={`snow-overlay season-${season}`} aria-hidden="true">
          {snowflakes.map((flake, index) => (
            <span
              key={index}
              className={`snowflake particle-${season}`}
              style={
                {
                  left: `${flake.left}%`,
                  width: `${flake.size * effectSettings.size}px`,
                  height: `${flake.size * effectSettings.size}px`,
                  opacity: flake.opacity * effectSettings.opacity,
                  animationDuration: `${flake.duration / effectSettings.speed}s`,
                  animationDelay: `${flake.delay}s`,
                  "--snow-drift": `${flake.drift}px`,
                  "--particle-opacity": effectSettings.opacity,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
      {showLoginIntro && (
        <div className="login-intro">
          <h1>Vela・Nova</h1>
        </div>
      )}
      <div
        className={`tutorial-overlay
  ${isTutorialOpen ? "is-open" : ""}
  ${activeTutorialTarget ? "is-guided" : ""}
  ${activeTutorialTarget?.atBottom ? "target-bottom" : ""}
`}
        style={
          activeTutorialTarget
            ? ({
                "--tutorial-target-x": `${activeTutorialTarget.left + activeTutorialTarget.width / 2}px`,

                "--tutorial-target-top": `${activeTutorialTarget.top}px`,

                "--tutorial-target-bottom": `${activeTutorialTarget.top + activeTutorialTarget.height}px`,
              } as React.CSSProperties)
            : undefined
        }
        inert={!isTutorialOpen}
        role="dialog"
        aria-modal={isTutorialOpen}
        aria-label="チュートリアル"
      >
        {activeTutorialTarget && (
          <div
            className="tutorial-spotlight"
            aria-hidden="true"
            style={{
              top: activeTutorialTarget.top - 5,
              left: activeTutorialTarget.left - 5,
              width: activeTutorialTarget.width + 10,
              height: activeTutorialTarget.height + 10,
            }}
          >
            <span className="tutorial-pointer">
              {activeTutorialTarget.atBottom ? "↓" : "↑"}
            </span>
          </div>
        )}
        <div className="tutorial-modal">
          <div className="tutorial-header">
            <span>VELA・NOVA / GUIDE</span>

            <span>
              {String(tutorialStep + 1).padStart(2, "0")}
              {" / "}
              {String(tutorialSteps.length).padStart(2, "0")}
            </span>
          </div>

          <div
            className="tutorial-content"
            key={tutorialStep}
            aria-live="polite"
          >
            <div className="tutorial-icon">
              {tutorialSteps[tutorialStep].icon}
            </div>

            <h2>{tutorialSteps[tutorialStep].title}</h2>

            <p>{tutorialSteps[tutorialStep].description}</p>
          </div>

          <div className="tutorial-progress">
            {tutorialSteps.map((_, index) => (
              <span
                key={index}
                className={index === tutorialStep ? "active" : ""}
              />
            ))}
          </div>

          <div className="tutorial-actions">
            <button
              type="button"
              className="tutorial-skip"
              onClick={finishTutorial}
            >
              SKIP
            </button>

            {tutorialStep > 0 && (
              <button
                type="button"
                className="tutorial-back"
                onClick={() => setTutorialStep((prev) => prev - 1)}
              >
                BACK
              </button>
            )}

            <button
              type="button"
              className="tutorial-next"
              onClick={() => {
                if (tutorialStep === tutorialSteps.length - 1) {
                  finishTutorial();
                } else {
                  setTutorialStep((prev) => prev + 1);
                }
              }}
            >
              {tutorialStep === tutorialSteps.length - 1 ? "START" : "NEXT →"}
            </button>
          </div>
        </div>
      </div>
      <header className="calendar-header">
        <div className="calendar-header-top">
          <div className="header-left">
            {(process.env.NODE_ENV !== "production" ||
              process.env.NEXT_PUBLIC_AI_PUBLIC_ENABLED === "true") && (
              <button type="button" className="ai-button" onClick={openAiModal}>
                ✦ AI ADD
              </button>
            )}

            <div className="notification-menu">
              <button
                type="button"
                className="notification-icon-button"
                aria-label="通知設定を開く"
                aria-expanded={isNotificationOpen}
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
              >
                🔔
              </button>

              <div
                className={`notification-dropdown ${
                  isNotificationOpen ? "is-open" : ""
                }`}
                inert={!isNotificationOpen}
              >
                <p className="notification-dropdown-title">通知設定</p>

                <button type="button" onClick={requestNotificationPermission}>
                  通知を有効にする
                </button>

                <button type="button" onClick={subscribeToPush}>
                  Push購読を登録
                </button>
                {process.env.NODE_ENV === "development" && (
                  <div className="email-notification-setting">
                    <span>メール通知</span>

                    <button
                      type="button"
                      role="switch"
                      aria-label="メール通知"
                      aria-checked={
                        emailPreference?.userId === user.id &&
                        emailPreference?.enabled === true
                      }
                      className="email-notification-switch"
                      disabled={
                        emailPreference?.userId !== user.id ||
                        isEmailPreferenceSaving
                      }
                      onClick={toggleEmailNotification}
                    >
                      <span className="email-switch-knob" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              className="notification-icon-button tutorial-open-button"
              aria-label="チュートリアルを開く"
              onClick={() => {
                setIsNotificationOpen(false);
                setTutorialStep(0);
                setIsTutorialOpen(true);
              }}
            >
              ?
            </button>

            <button
              type="button"
              className="notification-icon-button noise-toggle-button"
              aria-label="ノイズ演出"
              aria-pressed={isNoiseEnabled}
              onClick={toggleNoise}
            >
              FX {isNoiseEnabled ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              className="notification-icon-button effect-settings-button"
              aria-label="演出設定を開く"
              aria-expanded={isEffectSettingsOpen}
              onClick={() => {
                setIsNotificationOpen(false);
                setIsEffectSettingsOpen(true);
              }}
            >
              ⚙
            </button>
          </div>
          <h1>Calendar</h1>
          <div className="month-selector">
            <button className="month-button" onClick={previousMonth}>
              <span className="arrow">←</span>
              <span className="button-text">PREV</span>
            </button>

            <h2>
              <span className="year">{year}</span>
              <span className="slash"> / </span>
              <span className="month">
                {String(month + 1).padStart(2, "0")}
              </span>
            </h2>

            <button className="month-button" onClick={nextMonth}>
              <span className="button-text">NEXT</span>
              <span className="arrow">→</span>
            </button>
          </div>
        </div>

        <div className="search-box">
          <span className="search-icon">⌕</span>

          <input
            type="text"
            placeholder="タイトルを検索"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
      </header>
      <div className="weekdays">
        <div>SUN</div>
        <div>MON</div>
        <div>TUE</div>
        <div>WED</div>
        <div>THU</div>
        <div>FRI</div>
        <div>SAT</div>
      </div>
      <div
        key={`${year}-${month}`}
        className={`calendar-grid ${
          monthDirection ? `month-slide-${monthDirection}` : ""
        }`}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) {
            setMonthDirection(null);
          }
        }}
      >
        {monthNoiseLines.length > 0 && (
          <div className="deadline-noise" aria-hidden="true">
            {monthNoiseLines.map((line, index) => (
              <span
                key={index}
                className="deadline-noise-line"
                style={{
                  top: `${line.top}%`,
                  left: `${line.left}%`,
                  width: `${line.width}%`,
                  height: `${line.height}px`,
                  animationDelay: `${line.delay}s`,
                  animationDuration: `${line.duration}s`,
                  backgroundColor: `rgba(255, 255, 255, ${line.opacity})`,
                }}
              />
            ))}
          </div>
        )}
        {Array.from({ length: firstDay }).map((_, index) => (
          <div
            className="calendar-day empty-day"
            key={`empty-${index}`}
            style={{
              animationDelay: showLoginIntro
                ? getRippleDelay(index)
                : undefined,
            }}
          />
        ))}

        {days.map((day) => {
          const dayRecords = records[getDateKey(day)] ?? [];
          const daysLeft = getDaysLeft(day);
          const isMatch =
            searchText === "" ||
            dayRecords.some((record) =>
              record.title.toLowerCase().includes(searchText.toLowerCase()),
            );

          return (
            <div
              className={`calendar-day
    ${isToday(day) ? "today" : ""}
    ${!isMatch ? "search-hidden" : ""}
    ${activeHoverDay === getDateKey(day) ? "preview-open" : ""}
  `}
              key={day}
              style={{
                animationDelay: showLoginIntro
                  ? getRippleDelay(firstDay + day - 1)
                  : undefined,
              }}
              onClick={() => {
                if (dayRecords.length > 0) {
                  openRecordPreview(getDateKey(day));
                } else {
                  openDay(day);
                }
              }}
            >
              <span>{day}</span>

              {dayRecords.length > 0 && (
                <>
                  {dayRecords.some((record) => record.status !== "完了") &&
                    daysLeft >= 0 && (
                      <span className="deadline">
                        {daysLeft === 0 ? "今日まで" : `あと${daysLeft}日`}
                      </span>
                    )}

                  {dayRecords.slice(0, 1).map((record) => (
                    <div className="record-preview" key={record.id}>
                      <div className={`status-badge status-${record.status}`}>
                        {record.status}
                      </div>

                      <p>{record.title}</p>
                      <small>{record.memo}</small>
                    </div>
                  ))}

                  {dayRecords.length > 1 && (
                    <p className="more-records">＋{dayRecords.length - 1}件</p>
                  )}

                  <div
                    className={`hover-card ${
                      activeHoverDay === getDateKey(day) ? "is-open" : ""
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {activeHoverDay === getDateKey(day) &&
                      previewNoiseLines.length > 0 && (
                        <div
                          key={previewNoiseRun}
                          className="deadline-noise preview-noise"
                          aria-hidden="true"
                        >
                          {previewNoiseLines.map((line, index) => (
                            <span
                              key={index}
                              className="deadline-noise-line"
                              style={{
                                top: `${line.top}%`,
                                left: `${line.left}%`,
                                width: `${line.width}%`,
                                height: `${line.height}px`,
                                animationDelay: `${line.delay}s`,
                                animationDuration: `${line.duration}s`,
                                backgroundColor: `rgba(255, 255, 255, ${line.opacity})`,
                              }}
                            />
                          ))}
                        </div>
                      )}
                    <p className="hover-date">
                      {year} / {month + 1} / {day}
                    </p>
                    <div className="hover-card-content">
                      {dayRecords
                        .filter(
                          (record) =>
                            activeHoverRecordId === null ||
                            record.id === activeHoverRecordId,
                        )
                        .map((record) => (
                          <div key={record.id}>
                            <div>
                              <p className="hover-label">タイトル：</p>
                              <h3>{record.title}</h3>
                            </div>

                            {record.event_time && (
                              <div>
                                <p className="hover-label">予定の開始時刻：</p>
                                <p className="hover-event-time">
                                  {record.event_time.slice(0, 5)}
                                </p>
                              </div>
                            )}

                            {record.end_time && (
                              <div>
                                <p className="hover-label">予定の終了時刻：</p>
                                <p className="hover-event-time">
                                  {record.end_time.slice(0, 5)}
                                </p>
                              </div>
                            )}

                            <div>
                              <p className="hover-label">進捗ステータス：</p>
                              <div
                                className={`status-badge status-${record.status}`}
                              >
                                {record.status}
                              </div>
                            </div>

                            <div>
                              <p className="hover-label">やったこと：</p>
                              <p>{record.memo}</p>
                            </div>

                            <div>
                              <p className="hover-label">この日までの目標：</p>
                              <p>{record.goal}</p>
                            </div>
                          </div>
                        ))}
                    </div>

                    <div className="hover-card-actions">
                      <button
                        type="button"
                        className="hover-card-edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveHoverDay(null);
                          openDay(
                            day,
                            getDateKey(day),
                            activeHoverRecordId ?? undefined,
                          );
                        }}
                      >
                        EDIT
                      </button>

                      <button
                        type="button"
                        className="hover-card-ok"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveHoverDay(null);
                        }}
                      >
                        OK
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
      {(isRecordSaving || isRecordDeleting || isAiGenerating || isAiSaving) && (
        <div className="record-saving-overlay" role="status">
          <div className="loading-spinner" aria-hidden="true" />

          <p>
            {isRecordDeleting
              ? "DELETING"
              : isAiGenerating
                ? "GENERATING"
                : "SAVING"}
          </p>
        </div>
      )}
      {selectedDay !== null && (
        <div className={`modal-overlay ${isModalClosing ? "closing" : ""}`}>
          <div className="day-modal" inert={isRecordSaving || isModalClosing}>
            <div className="deadline-noise day-noise" aria-hidden="true">
              {dayNoiseLines.map((line, index) => (
                <span
                  key={index}
                  className="deadline-noise-line"
                  style={{
                    top: `${line.top}%`,
                    left: `${line.left}%`,
                    width: `${line.width}%`,
                    height: `${line.height}px`,
                    animationDelay: `${line.delay}s`,
                    animationDuration: `${line.duration}s`,
                    backgroundColor: `rgba(255, 255, 255, ${line.opacity})`,
                  }}
                />
              ))}
            </div>
            <button className="close-button" onClick={closeModal}>
              ×
            </button>

            <p className="modal-label">DAILY RECORD</p>

            <h2 className="modal-date">
              {year} / {month + 1} / {selectedDay}
            </h2>
            <DraftNotice status={recordDraft.status} onDiscard={() => {
              const draft = recordDraft.discard();
              if (draft) applyRecordDraft(draft);
            }} />

            {selectedDayRecords.length > 0 && (
              <div
                className={`day-record-list ${
                  selectedRecordId === null ? "is-new-record" : ""
                }`}
              >
                <div className="day-record-list-header">
                  <p>登録済みの予定</p>
                  <span>{selectedDayRecords.length}件</span>
                </div>

                <div className="day-record-scroll">
                  {[...selectedDayRecords]
                    .sort((a, b) =>
                      (a.event_time ?? "24:00").localeCompare(
                        b.event_time ?? "24:00",
                      ),
                    )
                    .map((record) => (
                      <details
                        key={record.id}
                        className="day-record-detail"
                        data-status={record.status}
                      >
                        <summary className="day-record-summary">
                          <div>
                            <p className="day-record-time">
                              {record.event_time?.slice(0, 5) ?? "時刻未設定"}
                              {record.end_time &&
                                ` — ${record.end_time.slice(0, 5)}`}
                            </p>

                            <h4>{record.title}</h4>
                          </div>

                          <span className="day-record-status">
                            {record.status}
                          </span>
                        </summary>

                        <div className="day-record-description">
                          <p>メモ：{record.memo || "なし"}</p>
                          <p>目標：{record.goal || "なし"}</p>

                          <button
                            type="button"
                            className="day-record-edit-button"
                            onClick={() => {
                              if (selectedDay === null) return;

                              openDay(
                                selectedDay,
                                getDateKey(selectedDay),
                                record.id,
                              );
                            }}
                          >
                            EDIT
                          </button>
                        </div>
                      </details>
                    ))}
                </div>
              </div>
            )}
            {selectedDayRecords.length > 0 && selectedRecordId !== null && (
              <button
                type="button"
                className="add-record-button"
                onClick={() => {
                  if (selectedDay === null) return;
                  openDay(selectedDay, getDateKey(selectedDay), null);
                }}
              >
                ＋ 新しい予定を追加
              </button>
            )}
            <input
              type="text"
              placeholder="タイトルを入力"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="status-field">
              <p className="input-label">進捗ステータス</p>

              <div className="status-options">
                <button
                  type="button"
                  className={
                    status === "未着手"
                      ? "status-option active"
                      : "status-option"
                  }
                  onClick={() => setStatus("未着手")}
                >
                  未着手
                </button>

                <button
                  type="button"
                  className={
                    status === "進行中"
                      ? "status-option active"
                      : "status-option"
                  }
                  onClick={() => setStatus("進行中")}
                >
                  進行中
                </button>

                <button
                  type="button"
                  className={
                    status === "完了" ? "status-option active" : "status-option"
                  }
                  onClick={() => setStatus("完了")}
                >
                  完了
                </button>
              </div>
            </div>
            <div className="record-fields">
              <div className="time-fields-row">
                <div className="record-field">
                  <p className="input-label">予定の開始時刻</p>

                  <button
                    type="button"
                    className="time-picker-button"
                    onClick={() => setIsTimePickerOpen(true)}
                  >
                    <span>{eventTime || "時刻を選択"}</span>
                    <span className="time-picker-icon">◷</span>
                  </button>
                </div>

                <div className="record-field">
                  <p className="input-label">予定の終了時刻</p>

                  <button
                    type="button"
                    className="time-picker-button"
                    onClick={() => setIsEndTimePickerOpen(true)}
                  >
                    <span>{endTime || "時刻を選択"}</span>
                    <span className="time-picker-icon">◷</span>
                  </button>
                </div>
              </div>

              <div className="record-field">
                <p className="input-label">リマインダー通知</p>

                <div
                  className={`reminder-list ${
                    isClearingReminders ? "clearing" : ""
                  }`}
                  inert={isClearingReminders}
                >
                  {reminders.length === 0 && !isClearingReminders && (
                    <p className="reminder-empty">通知なし</p>
                  )}

                  {(isClearingReminders ? exitingReminders : reminders).map(
                    (reminder, index) => (
                      <div className="reminder-list-item" key={index}>
                        <span>
                          {reminder.unit === "days"
                            ? `${reminder.value}日前 ${reminder.time?.slice(0, 5) ?? ""}`
                            : reminder.unit === "hours"
                              ? `${reminder.value}時間前`
                              : `${reminder.value}分前`}
                        </span>

                        <button
                          type="button"
                          className="reminder-remove-button"
                          onClick={() =>
                            setReminders((prev) =>
                              prev.filter((_, i) => i !== index),
                            )
                          }
                        >
                          ×
                        </button>
                      </div>
                    ),
                  )}
                </div>

                <button
                  type="button"
                  className="time-picker-button"
                  disabled={reminders.length >= 5}
                  onClick={() => {
                    setReminderUnit("minutes");
                    setReminderValue(5);
                    setReminderTime("09:00");
                    setIsReminderPickerOpen(true);
                  }}
                >
                  ＋ 通知を追加
                </button>
              </div>

              <div className="record-field">
                <p className="input-label">やったこと</p>

                <textarea
                  placeholder="今日やったことを入力"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                />
              </div>

              <div className="record-field">
                <p className="input-label">この日までの目標</p>

                <textarea
                  placeholder="この日までに達成したい目標を入力"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-actions">
              <button className="save-button" onClick={saveRecord}>
                保存
              </button>

              {selectedRecordId !== null && (
                <button className="delete-button" onClick={deleteRecord}>
                  削除
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {isAiOpen && (
        <div
          className="ai-modal-overlay"
          onClick={() => setIsAiOpen(false)}
          inert={isAiGenerating || isAiSaving}
        >
          <div
            className={`ai-modal ${
              aiSchedules.length > 0 ? "ai-modal-expanded" : ""
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="deadline-noise ai-noise" aria-hidden="true">
              {aiNoiseLines.map((line, index) => (
                <span
                  key={index}
                  className="deadline-noise-line"
                  style={{
                    top: `${line.top}%`,
                    left: `${line.left}%`,
                    width: `${line.width}%`,
                    height: `${line.height}px`,
                    animationDelay: `${line.delay}s`,
                    animationDuration: `${line.duration}s`,
                    backgroundColor: `rgba(255, 255, 255, ${line.opacity})`,
                  }}
                />
              ))}
            </div>
            <button
              className="ai-modal-close"
              onClick={() => setIsAiOpen(false)}
            >
              ×
            </button>

            <p className="ai-modal-label">AI SCHEDULE</p>

            <h2>予定をAIで作成</h2>

            <p className="ai-modal-description">
              やりたいことや期限を自由に入力してください。
            </p>

            <DraftNotice status={aiDraft.status} onDiscard={() => {
              const draft = aiDraft.discard();
              if (!draft) return;
              setAiInput(draft.input);
              setAiSchedules(draft.schedules);
              setAiPrivacyAccepted(false);
              setAiError("");
            }} />
            <textarea
              value={aiInput}
              onChange={(e) => {
                setAiInput(e.target.value);
                setAiPrivacyAccepted(false);
              }}
              maxLength={1000}
              placeholder="例：来週の金曜日までにReactの基礎を終わらせたい"
            />
            <div className="ai-privacy-notice">
              <p>AI利用時の注意事項</p>

              <small>
                入力内容はGoogle Gemini APIへ送信されます。
                個人情報・機密情報・センシティブな情報は 入力しないでください。
              </small>

              <label className="ai-privacy-check">
                <input
                  type="checkbox"
                  checked={aiPrivacyAccepted}
                  onChange={(e) => setAiPrivacyAccepted(e.target.checked)}
                />
                注意事項を確認しました
              </label>
            </div>
            <button
              className="ai-generate-button"
              onClick={generateAiSchedule}
              disabled={isAiGenerating || isAiSaving}
            >
              {isAiGenerating ? "GENERATING..." : "✦ GENERATE"}
            </button>

            {aiError && <p className="ai-error">{aiError}</p>}

            {aiSchedules.length > 0 && (
              <div className="ai-preview">
                <p className="ai-preview-label">
                  GENERATED SCHEDULES / {aiSchedules.length}件
                </p>

                {aiSchedules.map((schedule, index) => (
                  <div className="ai-preview-item" key={index}>
                    <div className="ai-preview-item-top">
                      <input
                        type="date"
                        className="ai-preview-input"
                        value={schedule.date}
                        onChange={(e) =>
                          updateAiSchedule(index, "date", e.target.value)
                        }
                        disabled={isAiSaving || isAiGenerating}
                        aria-label="予定日"
                      />

                      <button
                        type="button"
                        className="ai-preview-delete"
                        onClick={() => removeAiSchedule(index)}
                        disabled={isAiSaving || isAiGenerating}
                        aria-label="この予定を除外"
                      >
                        ×
                      </button>
                    </div>

                    <input
                      className="ai-preview-input"
                      type="text"
                      value={schedule.title}
                      onChange={(e) =>
                        updateAiSchedule(index, "title", e.target.value)
                      }
                      disabled={isAiSaving || isAiGenerating}
                    />

                    <div className="ai-preview-time-row">
                      <label>
                        開始時刻
                        <input
                          type="time"
                          className="ai-preview-input"
                          value={schedule.event_time}
                          onChange={(e) =>
                            updateAiSchedule(
                              index,
                              "event_time",
                              e.target.value,
                            )
                          }
                          disabled={isAiSaving || isAiGenerating}
                        />
                      </label>

                      <label>
                        終了時刻
                        <input
                          type="time"
                          className="ai-preview-input"
                          value={schedule.end_time}
                          onChange={(e) =>
                            updateAiSchedule(index, "end_time", e.target.value)
                          }
                          disabled={isAiSaving || isAiGenerating}
                        />
                      </label>
                    </div>
                    <div className="ai-preview-detail-row">
                      <label className="ai-preview-field">
                        メモ
                        <textarea
                          className="ai-preview-input"
                          value={schedule.memo}
                          onChange={(e) =>
                            updateAiSchedule(index, "memo", e.target.value)
                          }
                          disabled={isAiSaving || isAiGenerating}
                        />
                      </label>

                      <label className="ai-preview-field">
                        目標
                        <textarea
                          className="ai-preview-input"
                          value={schedule.goal}
                          onChange={(e) =>
                            updateAiSchedule(index, "goal", e.target.value)
                          }
                          disabled={isAiSaving || isAiGenerating}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {aiSchedules.length > 0 && (
              <button
                className="ai-generate-button"
                onClick={saveAiSchedules}
                disabled={isAiGenerating || isAiSaving || !aiPrivacyAccepted}
              >
                {isAiSaving
                  ? "SAVING..."
                  : `${aiSchedules.length}件の予定を登録`}
              </button>
            )}
          </div>
        </div>
      )}
      {isDeadlineOpen && (
        <div
          className={`deadline-panel-overlay ${
            isDeadlineClosing ? "closing" : ""
          }`}
          onClick={closeDeadlinePanel}
        >
          <aside
            className="deadline-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="deadline-noise" aria-hidden="true">
              {deadlineNoiseLines.map((line, index) => (
                <span
                  key={index}
                  className="deadline-noise-line"
                  style={{
                    top: `${line.top}%`,
                    left: `${line.left}%`,
                    width: `${line.width}%`,
                    height: `${line.height}px`,
                    animationDelay: `${line.delay}s`,
                    animationDuration: `${line.duration}s`,
                    backgroundColor: `rgba(255, 255, 255, ${line.opacity})`,
                  }}
                />
              ))}
            </div>
            <div className="deadline-panel-header">
              <div>
                <p>UPCOMING</p>
                <h2>DEADLINES</h2>
              </div>

              <button
                className="deadline-panel-close"
                onClick={closeDeadlinePanel}
              >
                ×
              </button>
            </div>

            <div className="deadline-list">
              {overdueDeadlineRecords.length > 0 && (
                <>
                  <p className="deadline-section-label overdue-label">
                    OVERDUE
                  </p>

                  {overdueDeadlineRecords.map(({ date, record }) => (
                    <div
                      className="deadline-item overdue-item"
                      key={record.id}
                      onClick={() => openDeadlineRecord(date, record.id)}
                    >
                      <div className="deadline-item-top">
                        <span className="deadline-item-date">{date}</span>

                        <span className="deadline-item-days overdue-days">
                          {Math.abs(getDaysLeftByDate(date))}日超過
                        </span>
                      </div>

                      <h3>{record.title}</h3>

                      <p>{record.goal}</p>

                      <div className={`status-badge status-${record.status}`}>
                        {record.status}
                      </div>
                    </div>
                  ))}
                </>
              )}
              <p className="deadline-section-label active-label">ACTIVE</p>

              {activeDeadlineRecords.map(({ date, record }) => {
                const daysLeft = getDaysLeftByDate(date);

                return (
                  <div
                    className="deadline-item"
                    key={record.id}
                    onClick={() => openDeadlineRecord(date, record.id)}
                  >
                    <div className="deadline-item-top">
                      <span className="deadline-item-date">{date}</span>

                      <span className="deadline-item-days">
                        {daysLeft === 0 ? "TODAY" : `${daysLeft}日`}
                      </span>
                    </div>

                    <h3>{record.title}</h3>

                    <p>{record.goal}</p>

                    <div className={`status-badge status-${record.status}`}>
                      {record.status}
                    </div>
                  </div>
                );
              })}

              <p className="deadline-section-label completed-label">
                COMPLETED
              </p>

              {completedDeadlineRecords.map(({ date, record }) => (
                <div
                  className="deadline-item completed-item"
                  key={record.id}
                  onClick={() => openDeadlineRecord(date, record.id)}
                >
                  <div className="deadline-item-top">
                    <span className="deadline-item-date">{date}</span>
                  </div>

                  <h3>{record.title}</h3>

                  <p>{record.goal}</p>

                  <div className="status-badge status-完了">完了</div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
      <dialog
        ref={effectDialogRef}
        className={`effect-settings-modal ${
          isEffectSettingsClosing ? "closing" : ""
        }`}
        aria-labelledby="effect-settings-title"
        onClose={() => {
          setIsEffectSettingsOpen(false);
          setIsEffectSettingsClosing(false);
        }}
        onCancel={(e) => {
          e.preventDefault();
          closeEffectSettings();
        }}
      >
        <button
          type="button"
          className="ai-modal-close"
          aria-label="設定画面を閉じる"
          onClick={closeEffectSettings}
          disabled={isEffectSettingsClosing}
        >
          ×
        </button>

        <p className="ai-modal-label">VELA・NOVA / CUSTOMIZATION</p>

        <h2 id="effect-settings-title">Customize.</h2>

        <p className="ai-modal-description">
          自分好みのカレンダーにカスタマイズ。
        </p>

        <fieldset className="calendar-color-settings">
          <legend>Calendar Colors</legend>

          <div className="calendar-color-preview" aria-hidden="true">
            <div>Calendar</div>
            <div className="calendar-color-preview-grid">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <span key={day}>
                  <b className={day === 4 ? "preview-today" : ""}>{day}</b>
                </span>
              ))}
            </div>
          </div>

          {CALENDAR_COLOR_FIELDS.map(({ key, label }) => (
            <label key={key} className="calendar-color-row">
              <span>{label}</span>

              <span className="calendar-color-value">
                {calendarColors[key].toUpperCase()}
              </span>

              <input
                type="color"
                value={calendarColors[key]}
                onChange={(e) =>
                  setCalendarColors((prev) => ({
                    ...prev,
                    [key]: e.target.value.toLowerCase(),
                  }))
                }
              />
            </label>
          ))}

          {lowCalendarContrast && (
            <p className="calendar-color-warning" role="status">
              文字と背景の色が近く、読みにくい場合があります。
            </p>
          )}

          {calendarColorSaveError && (
            <p className="calendar-color-warning" role="status">
              色設定を端末に保存できませんでした。
            </p>
          )}

          <button
            type="button"
            className="effect-reset-button"
            onClick={() => setCalendarColors({ ...DEFAULT_CALENDAR_COLORS })}
          >
            色を初期状態に戻す
          </button>
        </fieldset>

        <h3 className="calendar-effect-heading">Visual Effects</h3>

        <label className="effect-setting">
          <span>演出の種類</span>

          <select
            value={effectSettings.mode}
            onChange={(e) =>
              setEffectSettings((prev) => ({
                ...prev,
                mode: e.target.value as EffectMode,
              }))
            }
          >
            <option value="auto">季節に合わせて自動切り替え</option>
            <option value="spring">春 - 桜</option>
            <option value="summer">夏 - 蛍</option>
            <option value="autumn">秋 - 紅葉</option>
            <option value="winter">冬 - 雪</option>
            <option value="none">季節演出なし</option>
          </select>
        </label>

        {(
          [
            {
              key: "count",
              label: "粒子の数",
              min: 10,
              max: 150,
              step: 10,
            },
            {
              key: "speed",
              label: "速度",
              min: 0.5,
              max: 2,
              step: 0.1,
            },
            {
              key: "size",
              label: "大きさ",
              min: 0.5,
              max: 3,
              step: 0.1,
            },
            {
              key: "opacity",
              label: "透明度",
              min: 0.1,
              max: 1,
              step: 0.05,
            },
          ] as const
        ).map((setting) => (
          <label key={setting.key} className="effect-setting">
            <div className="effect-setting-header">
              <span>{setting.label}</span>

              <span>
                {setting.key === "count"
                  ? `${effectSettings.count}個`
                  : setting.key === "opacity"
                    ? `${Math.round(effectSettings.opacity * 100)}%`
                    : `${effectSettings[setting.key].toFixed(1)}x`}
              </span>
            </div>

            <input
              type="range"
              min={setting.min}
              max={setting.max}
              step={setting.step}
              value={effectSettings[setting.key]}
              onChange={(e) =>
                setEffectSettings((prev) => ({
                  ...prev,
                  [setting.key]: Number(e.target.value),
                }))
              }
            />
          </label>
        ))}

        {!isNoiseEnabled && (
          <p className="effect-settings-notice">FXがOFFになっています。</p>
        )}

        <button
          type="button"
          className="effect-reset-button"
          onClick={() => setEffectSettings({ ...DEFAULT_EFFECT_SETTINGS })}
        >
          RESET TO DEFAULT
        </button>
      </dialog>
      {isFeedbackOpen && (
        <div
          className="ai-modal-overlay"
          onClick={() => {
            if (!isFeedbackSending) {
              setIsFeedbackOpen(false);
            }
          }}
        >
          <div
            className="ai-modal feedback-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="deadline-noise ai-noise" aria-hidden="true">
              {feedbackNoiseLines.map((line, index) => (
                <span
                  key={index}
                  className="deadline-noise-line"
                  style={{
                    top: `${line.top}%`,
                    left: `${line.left}%`,
                    width: `${line.width}%`,
                    height: `${line.height}px`,
                    animationDelay: `${line.delay}s`,
                    animationDuration: `${line.duration}s`,
                    backgroundColor: `rgba(255, 255, 255, ${line.opacity})`,
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              className="ai-modal-close"
              disabled={isFeedbackSending}
              onClick={() => setIsFeedbackOpen(false)}
            >
              ×
            </button>

            <p className="ai-modal-label">VELA・NOVA / FEEDBACK</p>

            <h2 id="feedback-title">Your feedback.</h2>

            <p className="ai-modal-description">
              より良いアプリにするために、ご意見をお聞かせください。
            </p>

            <div className="feedback-categories">
              {[
                { value: "bug", label: "不具合報告" },
                { value: "feature", label: "機能の要望" },
                { value: "other", label: "その他" },
              ].map((category) => (
                <button
                  key={category.value}
                  type="button"
                  className={`feedback-category-button ${
                    feedbackCategory === category.value ? "active" : ""
                  }`}
                  aria-pressed={feedbackCategory === category.value}
                  disabled={isFeedbackSending}
                  onClick={() =>
                    setFeedbackCategory(
                      category.value as "bug" | "feature" | "other",
                    )
                  }
                >
                  {category.label}
                </button>
              ))}
            </div>

            <DraftNotice status={feedbackDraft.status} onDiscard={() => {
              const draft = feedbackDraft.discard();
              if (!draft) return;
              setFeedbackMessage(draft.message);
              setFeedbackCategory(draft.category);
              setFeedbackError("");
            }} />
            <textarea
              value={feedbackMessage}
              onChange={(e) => setFeedbackMessage(e.target.value)}
              maxLength={2000}
              aria-label="フィードバック内容"
              placeholder="ご意見・ご要望を入力してください..."
              disabled={isFeedbackSending}
            />

            <p className="feedback-count">{feedbackMessage.length} / 2000</p>

            <p className="feedback-notice">
              個人情報やパスワードなどは入力しないでください。
            </p>
            {feedbackError && (
              <p className="feedback-error" role="alert">
                {feedbackError}
              </p>
            )}

            {feedbackSuccess && (
              <p className="feedback-success" role="status">
                フィードバックを送信しました。 ご協力ありがとうございます。
              </p>
            )}
            <button
              type="button"
              className="ai-generate-button"
              onClick={sendFeedback}
              disabled={isFeedbackSending || !feedbackMessage.trim()}
            >
              {isFeedbackSending ? "SENDING..." : "SEND FEEDBACK →"}
            </button>
          </div>
        </div>
      )}
      <div className="calendar-bottom-actions">
        <button
          type="button"
          className="deadline-button feedback-button"
          onClick={openFeedbackModal}
        >
          FEEDBACK
        </button>

        <button type="button" className="logout-button" onClick={signOut}>
          LOGOUT
        </button>

        <button
          type="button"
          className="deadline-button"
          onClick={openDeadlinePanel}
        >
          DEADLINES
        </button>
      </div>
      {isTimePickerOpen && (
        <div className="time-picker-overlay">
          <div className="time-picker-modal">
            <p className="time-picker-label">START TIME</p>
            <h2>開始時刻を選択</h2>

            <div className="time-picker-selects">
              <div className="time-picker-column">
                <p>時</p>

                <div className="time-picker-list">
                  {Array.from({ length: 24 }, (_, i) => {
                    const hour = String(i).padStart(2, "0");

                    return (
                      <button
                        key={hour}
                        type="button"
                        className={
                          (eventTime.split(":")[0] || "09") === hour
                            ? "time-picker-option active"
                            : "time-picker-option"
                        }
                        onClick={() => {
                          const minute = eventTime.split(":")[1] || "00";
                          setEventTime(`${hour}:${minute}`);
                        }}
                      >
                        {hour}
                      </button>
                    );
                  })}
                </div>
              </div>

              <span>:</span>

              <div className="time-picker-column">
                <p>分</p>

                <div className="time-picker-list">
                  {Array.from({ length: 60 }, (_, i) => {
                    const minute = String(i).padStart(2, "0");

                    return (
                      <button
                        key={minute}
                        type="button"
                        className={
                          (eventTime.split(":")[1] || "00") === minute
                            ? "time-picker-option active"
                            : "time-picker-option"
                        }
                        onClick={() => {
                          const hour = eventTime.split(":")[0] || "09";
                          setEventTime(`${hour}:${minute}`);
                        }}
                      >
                        {minute}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="time-picker-confirm"
              onClick={() => {
                if (!eventTime) setEventTime("09:00");
                setIsTimePickerOpen(false);
              }}
            >
              決定
            </button>
          </div>
        </div>
      )}
      {isEndTimePickerOpen && (
        <div className="time-picker-overlay">
          <div className="time-picker-modal">
            <p className="time-picker-label">END TIME</p>
            <h2>終了時刻を選択</h2>

            <div className="time-picker-selects">
              <div className="time-picker-column">
                <p>時</p>

                <div className="time-picker-list">
                  {Array.from({ length: 24 }, (_, i) => {
                    const hour = String(i).padStart(2, "0");

                    return (
                      <button
                        key={hour}
                        type="button"
                        className={
                          (endTime.split(":")[0] || "09") === hour
                            ? "time-picker-option active"
                            : "time-picker-option"
                        }
                        onClick={() => {
                          const minute = endTime.split(":")[1] || "00";
                          setEndTime(`${hour}:${minute}`);
                        }}
                      >
                        {hour}
                      </button>
                    );
                  })}
                </div>
              </div>

              <span>:</span>

              <div className="time-picker-column">
                <p>分</p>

                <div className="time-picker-list">
                  {Array.from({ length: 60 }, (_, i) => {
                    const minute = String(i).padStart(2, "0");

                    return (
                      <button
                        key={minute}
                        type="button"
                        className={
                          (endTime.split(":")[1] || "00") === minute
                            ? "time-picker-option active"
                            : "time-picker-option"
                        }
                        onClick={() => {
                          const hour = endTime.split(":")[0] || "09";
                          setEndTime(`${hour}:${minute}`);
                        }}
                      >
                        {minute}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="time-picker-confirm"
              onClick={() => {
                if (!endTime) setEndTime("09:00");
                setIsEndTimePickerOpen(false);
              }}
            >
              決定
            </button>
          </div>
        </div>
      )}
      {isReminderPickerOpen && (
        <div className="time-picker-overlay">
          <div className="time-picker-modal">
            <p className="time-picker-label">REMINDER SETTINGS</p>
            <h2>リマインダーを設定</h2>

            <div className="reminder-options">
              {[
                { value: "days", label: "日前" },
                { value: "hours", label: "時間前" },
                { value: "minutes", label: "分前" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={
                    reminderUnit === option.value
                      ? "reminder-option active"
                      : "reminder-option"
                  }
                  onClick={() => {
                    setReminderUnit(option.value);
                    setReminderValue(1);
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {reminderUnit !== null && (
              <div className="reminder-value-field">
                <p className="input-label">通知するタイミング</p>

                <div className="time-picker-list reminder-number-list">
                  {Array.from(
                    {
                      length:
                        reminderUnit === "days"
                          ? 30
                          : reminderUnit === "hours"
                            ? 24
                            : 60,
                    },
                    (_, i) => i + 1,
                  ).map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={
                        reminderValue === value
                          ? "time-picker-option active"
                          : "time-picker-option"
                      }
                      onClick={() => setReminderValue(value)}
                    >
                      {value}
                      {reminderUnit === "days"
                        ? "日前"
                        : reminderUnit === "hours"
                          ? "時間前"
                          : "分前"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {reminderUnit === "days" && (
              <div className="reminder-value-field">
                <p className="input-label">通知する時刻</p>

                <div className="time-picker-selects">
                  <div className="time-picker-column">
                    <p>時</p>

                    <div className="time-picker-list">
                      {Array.from({ length: 24 }, (_, i) => {
                        const hour = String(i).padStart(2, "0");

                        return (
                          <button
                            key={hour}
                            type="button"
                            className={
                              reminderTime.split(":")[0] === hour
                                ? "time-picker-option active"
                                : "time-picker-option"
                            }
                            onClick={() => {
                              const minute = reminderTime.split(":")[1] || "00";
                              setReminderTime(`${hour}:${minute}`);
                            }}
                          >
                            {hour}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <span>:</span>

                  <div className="time-picker-column">
                    <p>分</p>

                    <div className="time-picker-list">
                      {Array.from({ length: 60 }, (_, i) => {
                        const minute = String(i).padStart(2, "0");

                        return (
                          <button
                            key={minute}
                            type="button"
                            className={
                              reminderTime.split(":")[1] === minute
                                ? "time-picker-option active"
                                : "time-picker-option"
                            }
                            onClick={() => {
                              const hour = reminderTime.split(":")[0] || "09";
                              setReminderTime(`${hour}:${minute}`);
                            }}
                          >
                            {minute}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="reminder-picker-actions">
              <button
                type="button"
                className="reminder-picker-cancel"
                onClick={() => setIsReminderPickerOpen(false)}
              >
                キャンセル
              </button>

              <button
                type="button"
                className="time-picker-confirm"
                onClick={addReminder}
              >
                決定
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
