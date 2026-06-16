import React, { useState, useEffect, useRef, FormEvent } from "react";
import {
  Mountain,
  Compass,
  Phone,
  MapPin,
  Calendar,
  Clock,
  User,
  Download,
  Star,
  Map,
  MessageCircle,
  CheckCircle2,
  Check,
  Globe,
  Plus,
  Send,
  Sparkles,
  Search,
  CheckSquare,
  Square,
  Navigation,
  Info,
  ChevronRight,
  Shield,
  HelpCircle
} from "lucide-react";
import { TRANSLATIONS, JAILOOS, YURT_CAMPS, OFFICE_CONTACT, REVIEWS, GEAR_CHECKLIST, LANGUAGES } from "./data";
import { Jailoo, YurtCamp, Booking, ChatMessage, LanguageCode } from "./types";

export default function App() {
  // Localization context state
  const [lang, setLang] = useState<LanguageCode>("ky");
  const t = TRANSLATIONS[lang];

  // Primary navigation tabs
  const [activeTab, setActiveTab] = useState<"pastures" | "chat" | "gear" | "maps">("pastures");

  // Booking states
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    jailoo: JAILOOS[0].nameKy,
    yurtCamp: YURT_CAMPS[0].name,
    startDate: "",
    durationDays: 3,
    guestsCount: 2
  });
  const [bookingSuccessMsg, setBookingSuccessMsg] = useState("");
  const [bookingErrorMsg, setBookingErrorMsg] = useState("");
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);

  // Chat chatbot interaction states
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: TRANSLATIONS[lang].chatbotWelcome,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    }
  ]);
  const [userInput, setUserInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Offline maps package state
  const [isOfflineDownloaded, setIsOfflineDownloaded] = useState(() => {
    return localStorage.getItem("jailoo_offline_maps") === "true";
  });
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedRoutingJailoo, setSelectedRoutingJailoo] = useState<string>("song_kol");

  // Gear packing list interactive states
  const [packedEssentials, setPackedEssentials] = useState<string[]>([]);
  const [packedComforts, setPackedComforts] = useState<string[]>([]);

  // Selected pasture filter / expansion
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedJailooDetail, setSelectedJailooDetail] = useState<Jailoo | null>(null);
  const [activeImageIndexes, setActiveImageIndexes] = useState<Record<string, number>>({});

  // Load bookings from API on startup
  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await fetch("/api/bookings");
      if (response.ok) {
        const data = await response.json();
        if (data.bookings) {
          setBookings(data.bookings);
        }
      }
    } catch (e) {
      console.error("Error fetching bookings:", e);
    }
  };

  // Scroll to bottom of chatbot box
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isChatLoading]);

  // Update initial welcome message when language changes
  useEffect(() => {
    setChatMessages((prev) => {
      // Find the first message and update it
      return prev.map((msg) => {
        if (msg.id === "welcome") {
          return { ...msg, content: TRANSLATIONS[lang].chatbotWelcome };
        }
        return msg;
      });
    });

    // Auto update form fields defaults based on translation/language
    setFormData((prev) => ({
      ...prev,
      jailoo: lang === "ky" ? JAILOOS[0].nameKy : JAILOOS[0].name
    }));
  }, [lang]);

  // Handle auto companion response selection
  const handleLanguageChange = (code: LanguageCode) => {
    setLang(code);
  };

  // Submit modern booking request
  const handleBookingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.startDate) {
      setBookingErrorMsg(lang === "ky" ? "Сураныч, бардык бош тилкелерди толтуруңуз." : "Пожалуйста, заполните обязательные поля.");
      return;
    }

    setIsSubmittingBooking(true);
    setBookingErrorMsg("");
    setBookingSuccessMsg("");

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        const data = await res.json();
        setBookingSuccessMsg(t.bookingSuccess);
        setFormData({
          name: "",
          phone: "",
          jailoo: lang === "ky" ? JAILOOS[0].nameKy : JAILOOS[0].name,
          yurtCamp: YURT_CAMPS[0].name,
          startDate: "",
          durationDays: 3,
          guestsCount: 2
        });
        fetchBookings();
      } else {
        const errData = await res.json();
        setBookingErrorMsg(errData.error || "Error creating reservation request");
      }
    } catch (err) {
      setBookingErrorMsg("Server offline. Please check network connection.");
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  // Send message to chatbot
  const handleSendMessage = async (textToSend?: string) => {
    const rawText = textToSend || userInput;
    if (!rawText.trim()) return;

    if (!textToSend) {
      setUserInput("");
    }

    const newUserMessage: ChatMessage = {
      id: `m-${Date.now()}`,
      role: "user",
      content: rawText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setChatMessages((prev) => [...prev, newUserMessage]);
    setIsChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...chatMessages, newUserMessage].map((m) => ({
            role: m.role,
            content: m.content
          })),
          userLanguage: lang
        })
      });

      if (response.ok) {
        const data = await response.json();
        setChatMessages((prev) => [
          ...prev,
          {
            id: `reply-${Date.now()}`,
            role: "assistant",
            content: data.reply,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          }
        ]);
      } else {
        throw new Error("Chat response returned failure state");
      }
    } catch (e) {
      // Elegant translation-aware offline simulated fallback message
      setChatMessages((prev) => [
        ...prev,
        {
          id: `reply-error-${Date.now()}`,
          role: "assistant",
          content: lang === "ky"
            ? "Байланыш убактылуу ката кетти. ИИ жардамчыбыздын эскертүүсү: тоо жабдыктарынан термо-кийим, суу өткөрбөс күрмө жана SPF50 күндөн коргоочу крем алууну унутпаңыз!"
            : "Временная неполадка сети. Напомним: в горах Тянь-Шаня обязательно термобелье, ветровка и солнцезащитный крем SPF50!",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Simulate downloading geography vector map for offline GPS usage
  const handleDownloadOfflineMaps = () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setDownloadProgress(3);

    const interval = setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsDownloading(false);
          setIsOfflineDownloaded(true);
          localStorage.setItem("jailoo_offline_maps", "true");
          return 100;
        }
        return prev + Math.floor(Math.random() * 15) + 5;
      });
    }, 150);
  };

  // Delete/Clear offline cache of map
  const handleClearOfflineMaps = () => {
    localStorage.removeItem("jailoo_offline_maps");
    setIsOfflineDownloaded(false);
    setDownloadProgress(0);
  };

  // Quick prepopulate booking choices
  const triggerYurtBooking = (jailooName: string, yurtCampName: string) => {
    setFormData((prev) => ({
      ...prev,
      jailoo: jailooName,
      yurtCamp: yurtCampName
    }));
    setActiveTab("booking");
  };

  // Toggle checklist packers
  const toggleEssentialItem = (itemKey: string) => {
    setPackedEssentials((prev) =>
      prev.includes(itemKey) ? prev.filter((i) => i !== itemKey) : [...prev, itemKey]
    );
  };

  const toggleComfortItem = (itemKey: string) => {
    setPackedComforts((prev) =>
      prev.includes(itemKey) ? prev.filter((i) => i !== itemKey) : [...prev, itemKey]
    );
  };

  // Calculated packing preparedness percentage
  const totalItemsCount = GEAR_CHECKLIST.essential.length + GEAR_CHECKLIST.comfort.length;
  const currentPackedCount = packedEssentials.length + packedComforts.length;
  const readinessPercent = Math.round((currentPackedCount / totalItemsCount) * 100);

  // Helper filtered pastures based on search text input
  const filteredJailoos = JAILOOS.filter((j) => {
    const q = searchQuery.toLowerCase();
    return (
      j.name.toLowerCase().includes(q) ||
      j.nameKy.toLowerCase().includes(q) ||
      j.region.toLowerCase().includes(q) ||
      j.regionKy.toLowerCase().includes(q)
    );
  });

  // Calculate distance, approximate time, and routing description
  const getRoutingDetails = (jailooId: string) => {
    switch (jailooId) {
      case "song_kol":
        return {
          distance: "320 km",
          time: "5 hours 30 min",
          roadType: "Bishkek - Balykchy - Kochkor - Kalmak-Ashu mountain pass (dirt road) - Song-Kol lake.",
          roadTypeKy: "Бишкек - Балыкчы - Кочкор - Калмак-Ашуу ашуусу (топурак жол) - Соң-Көл.",
          difficulty: "Requires high-clearance SUV. Closed in winter.",
          difficultyKy: "Бийик жол тандабас унаа талап кылынат. Кышында жабылат."
        };
      case "altyn_arashan":
        return {
          distance: "420 km + 14 km trek",
          time: "7 hours drive + 3 hours military truck / hike",
          roadType: "Bishkek - Karakol city - Ak-Suu village - Altyn-Arashan gorge (extremely rugged dry riverbed road).",
          roadTypeKy: "Бишкек - Каракол шаары - Ак-Суу айылы - Алтын-Арашан капчыгайы (топурак таштак тар тоо жолу).",
          difficulty: "UAZ or military Russian trucks only. Ordinary cars will fail instantly.",
          difficultyKy: "Бир гана УАЗ же заманбап бийик аскер унаалары өтө алат. Кадимки унаа өтпөйт."
        };
      case "jet_oguz":
        return {
          distance: "385 km",
          time: "6 hours drive",
          roadType: "Bishkek - Karakol - Jeti-Oguz village - Kok-Jaiyk flower pasture (fairly paved then dirt road).",
          roadTypeKy: "Бишкек - Каракол - Жети-Өгүз айылы - Көк-Жайык жайлоосу (топурактуу капчыгай жолу).",
          difficulty: "Accessible by standard sedan in dry weather conditions.",
          difficultyKy: "Кургак аба ырайында кадимки унаалар менен барууга ылайыктуу."
        };
      case "suusamyr":
        return {
          distance: "160 km",
          time: "3 hours drive",
          roadType: "Bishkek - Kara-Balta - Too-Ashuu mountain pass (3,200m asphalt tunnel) - Suusamyr plateau.",
          roadTypeKy: "Бишкек - Кара-Балта - Төө-Ашуу улуу ашуусу (3200м тоннели) - Суусамыр өрөөнү.",
          difficulty: "Fully asphalt road, but winding high pass requires brake caution.",
          difficultyKy: "Жол толук асфальтталган, бирок ашуудагы кескин бурулуштарда этияттык керек."
        };
      case "tash_rabat":
        return {
          distance: "490 km",
          time: "7 hours 30 min",
          roadType: "Bishkek - Naryn town - At-Bashy town - Tash-Rabat gorge (mountain valley track near China border).",
          roadTypeKy: "Бишкек - Нарын шаары - Ат-Башы айылы - Таш-Рабат капчыгайы (Кытай чек арасына жакын жер).",
          difficulty: "Paved road up to Naryn/At-Bashy, last 20km gravel road.",
          difficultyKy: "Нарынга чейин асфальт жол, акыркы 20 чакырымы гана майда таштак жол."
        };
      case "itagar":
        return {
          distance: "290 km",
          time: "5 hours 15 min",
          roadType: "Bishkek - Kara-Balta - Too-Ashuu pass - Suusamyr - Alabel pass - Toktogul - Itagar Gorge.",
          roadTypeKy: "Бишкек - Кара-Балта - Төө-Ашуу ашуусу - Суусамыр - Ала-Бел ашуусу - Токтогул - Итагар капчыгайы.",
          difficulty: "Paved main highway, then gravel/dirt track (15 km) inside the gorge which requires SUV.",
          difficultyKy: "Башкы жолу толугу менен асфальтталган, капчыгай ичиндеги акыркы 15 км жол тандабас унааны талап кылат."
        };
      case "alatay":
        return {
          distance: "275 km",
          time: "5 hours",
          roadType: "Bishkek - Kara-Balta - Too-Ashuu pass - Suusamyr - Alabel pass - Toktogul - Alatay State Nature Park.",
          roadTypeKy: "Бишкек - Төө-Ашуу - Суусамыр өрөөнү - Ала-Бел ашуусу - Токтогул шаары - Алатай мамлекеттик жаратылыш паркы.",
          difficulty: "Paved highway up to Toktogul, then gravel mountain road (22 km) inside Alatay gorge, requiring SUV.",
          difficultyKy: "Токтогулго чейин асфальт жол, капчыгай ичиндеги кийинки 22 км таштак жол тандабас унаа талап кылат."
        };
      default:
        return {
          distance: "---",
          time: "---",
          roadType: "Select pasture",
          roadTypeKy: "Жайлоону тандаңыз",
          difficulty: "---",
          difficultyKy: "---"
        };
    }
  };

  const routeDetails = getRoutingDetails(selectedRoutingJailoo);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased selection:bg-emerald-500 selection:text-white">
      {/* Top Notification bar for active status */}
      <div className="bg-emerald-950 text-emerald-100 text-xs px-4 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-800">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 text-center animate-ping text-emerald-400">●</span>
          <span>
            {lang === "ky" ? "Түз байланыш номери:" : "Горячая линия:"}{" "}
            <strong className="text-white">{OFFICE_CONTACT.phone}</strong>
          </span>
          <span className="hidden md:inline text-emerald-400">|</span>
          <span className="hidden md:inline">
            📍 {lang === "ky" ? OFFICE_CONTACT.addressKy : lang === "ru" ? OFFICE_CONTACT.addressRu : OFFICE_CONTACT.addressEn}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="bg-emerald-800 px-2 py-0.5 rounded text-[10px] text-emerald-300 font-mono">
              {isOfflineDownloaded ? "🗺️ GPS OFFLINE OK" : "📶 ONLINE MODE"}
            </span>
          </span>
          <span className="text-emerald-300">UTC-6 Time: 12:35</span>
        </div>
      </div>

      {/* Main navigation and brand header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md shadow-sm border-b-2 border-amber-500/85">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative overflow-hidden rounded-lg shadow-md border border-amber-500/40 w-12 h-8 flex-shrink-0">
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/c/c7/Flag_of_Kyrgyzstan.svg"
                alt="Кыргызстандын Күн Туусу"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl tracking-wide text-slate-900 font-royal font-extrabold uppercase leading-none">
                Jailoo <span className="text-amber-600">Guide</span>
              </h1>
              <p className="text-[10px] md:text-xs text-slate-500 font-nomad font-bold uppercase tracking-widest flex items-center gap-1.5 mt-0.5">
                <span>✦</span>
                <span>{lang === "ky" ? "КӨЧМӨН ТУРИЗМ ШЕРИКТЕШТИГИ" : "Nomadic Heritage Alliance"}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Elegant Language Selector Toggle Dropdown */}
            <div className="relative group">
              <button 
                id="lang-selector-btn"
                className="flex items-center gap-2 px-3 py-1.5 sm:py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold cursor-pointer text-slate-800 transition"
              >
                <Globe className="h-4 w-4 text-slate-500" />
                <span>{LANGUAGES.find((l) => l.code === lang)?.label}</span>
                <span>{LANGUAGES.find((l) => l.code === lang)?.flag}</span>
              </button>
              <div className="absolute right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1 hidden group-hover:block hover:block z-50 animate-in fade-in slide-in-from-top-1">
                {LANGUAGES.map((language) => (
                  <button
                    key={language.code}
                    onClick={() => handleLanguageChange(language.code)}
                    className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-slate-50 transition ${
                      lang === language.code ? "bg-emerald-50 text-emerald-700 font-bold" : "text-slate-700"
                    }`}
                  >
                    <span>{language.label}</span>
                    <span>{language.flag}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* CTA Book direct */}
            <button
              onClick={() => setActiveTab("booking")}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs font-bold shadow-md shadow-emerald-100 cursor-pointer transition hidden sm:inline-flex"
            >
              {t.bookingTab}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Showcase with Beautiful Nature Video of Kyrgyzstan */}
      <section className="bg-gradient-to-b from-slate-950 to-[#032115] text-white relative overflow-hidden py-12 sm:py-20 px-4">
        {/* Live background video of Ala-Too peaks */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover opacity-55 mix-blend-overlay scale-102 transform duration-1000"
            poster="https://images.unsplash.com/photo-1542401886-65d6c61db217?q=80&w=1600&auto=format&fit=crop"
          >
            <source
              src="https://assets.mixkit.co/videos/preview/mixkit-mountain-peaks-covered-with-snow-preview.mp4"
              type="video/mp4"
            />
            {/* Fallback image */}
            <img
              src="https://images.unsplash.com/photo-1542401886-65d6c61db217?q=80&w=1600&auto=format&fit=crop"
              alt="Ala-Too Snowy Mountain Peak"
              className="w-full h-full object-cover"
            />
          </video>
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-slate-950/85 to-emerald-950/90 z-0"></div>

        <div className="max-w-5xl mx-auto relative z-10 text-center px-4">
          
          {/* Flag of Kyrgyzstan Floating Photo Badge */}
          <div className="flex justify-center mb-6">
            <div className="relative group/flag inline-flex">
              {/* Sun rays glowing border representing the sovereign Tunduk sun rays */}
              <div className="absolute -inset-1.5 bg-gradient-to-r from-amber-500 via-red-600 to-amber-500 rounded-2xl blur-md opacity-85 group-hover/flag:opacity-100 transition duration-1000"></div>
              
              <div className="relative bg-[#3d0305] border-2 border-amber-500/40 rounded-xl overflow-hidden px-4 py-2.5 flex items-center gap-3.5 shadow-2xl">
                {/* Waving flag photo */}
                <div className="w-16 h-10 rounded-md overflow-hidden shadow-md border border-amber-400/30 flex-shrink-0 relative">
                  <img
                    src="https://upload.wikimedia.org/wikipedia/commons/c/c7/Flag_of_Kyrgyzstan.svg"
                    alt="Кыргызстандын Мамлекеттик Туусу"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
                </div>
                <div className="text-left">
                  <div className="text-[9.5px] uppercase tracking-widest text-amber-400 font-extrabold flex items-center gap-1">
                    <span>КЫРГЫЗ РЕСПУБЛИКАСЫ</span>
                    <span>🇰🇬</span>
                  </div>
                  <div className="text-xs sm:text-sm font-royal font-bold text-white tracking-wide">
                    {lang === "ky" ? "Ала-Тоо Көркү — Ыйык Туубуз" : "Majestic Ala-Too & Sacred Flag"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 bg-amber-500/10 backdrop-blur-md border border-amber-500/40 px-4 py-2 rounded-full text-xs text-amber-300 font-nomad font-bold mb-4 sm:mb-6 tracking-wide">
            <span className="text-amber-400">⚜️</span>
            <span>{lang === "ky" ? "Ыйык Жайлоо жана Көчмөн Маданияты" : "Ancient High-Altitude Nomad Sagas & Yurt Journeys"}</span>
            <span className="text-amber-400">⚜️</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-6xl font-royal mb-4 max-w-4xl mx-auto leading-tight text-amber-400 font-extrabold uppercase tracking-wide drop-shadow-md">
            {t.heroTitle}
          </h2>

          {/* Majestic Nomadic wisdom proverb box */}
          <div className="max-w-2xl mx-auto my-6 p-4 rounded-2xl bg-amber-950/40 border border-amber-500/30 backdrop-blur-xs text-center">
            <p className="text-sm md:text-base font-nomad italic text-amber-200 tracking-wide">
              {lang === "ky" 
                ? '«Конок келсе – кут келет, тоо толгон байлык – кут берет»' 
                : lang === "ru"
                ? '«Гость на пороге — благодать в юрте, вершины Тянь-Шаня — вечная свобода»'
                : '“A guest is a blessing for the hearth, and the Tien-Shan mountains are the guardians of freedom.”'}
            </p>
            <span className="block text-[10px] uppercase font-bold text-amber-400 tracking-widest mt-2">
              — {lang === "ky" ? "Бабалардан калган улуу насаат" : "Ancient Nomad Proverbs of Kyrgyzstan"} —
            </span>
          </div>

          <p className="text-sm sm:text-base md:text-lg text-slate-200 max-w-3xl mx-auto mb-6 sm:mb-8 leading-relaxed font-sans">
            {t.heroSub}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              onClick={() => setActiveTab("pastures")}
              className="px-6 py-3 bg-amber-500 hover:bg-amber-600 font-nomad uppercase tracking-widest text-[#0c2a1c] font-bold active:translate-y-0.5 rounded-xl text-xs sm:text-sm shadow-lg shadow-amber-950/60 transition cursor-pointer relative z-10"
            >
              🏕️ {lang === "ky" ? "Жайлоолорду кыдыруу" : "Explore Pastures"}
            </button>
            <button
              onClick={() => setActiveTab("chat")}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 font-nomad uppercase tracking-widest text-amber-300 border border-amber-500/30 font-bold backdrop-blur-sm active:translate-y-0.5 rounded-xl text-xs sm:text-sm transition cursor-pointer relative z-10"
            >
              💬 {lang === "ky" ? "Көчмөн Кеңешчи ИИ" : "Talk with AI Nomad"}
            </button>
          </div>
        </div>
      </section>

      {/* Main Tabs Navigation */}
      <div className="bg-white border-b border-slate-200 sticky top-[60px] md:top-[68px] z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4">
          <nav className="flex space-x-1 sm:space-x-4 overflow-x-auto py-2.5 scrollbar-thin">
            <button
              onClick={() => {
                setActiveTab("pastures");
                setSelectedJailooDetail(null);
              }}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === "pastures"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Mountain className="h-4 w-4" />
              <span>{lang === "ky" ? "🏔️ Жайлоолор" : lang === "ru" ? "🏔️ Наши Джайлоо" : "🏔️ Pastoral Glades"}</span>
            </button>

            <button
              onClick={() => setActiveTab("chat")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer relative ${
                activeTab === "chat"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <MessageCircle className="h-4 w-4" />
              <span>{lang === "ky" ? "💬 ИИ Чат" : lang === "ru" ? "💬 Робот-Помощник" : "💬 AI Concierge"}</span>
              <span className="absolute -top-1.5 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </button>

            <button
              onClick={() => setActiveTab("gear")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === "gear"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <CheckSquare className="h-4 w-4" />
              <span>{lang === "ky" ? "🎒 Керектүү жабдыктар" : lang === "ru" ? "🎒 Снаряжение" : "🎒 Gear System"}</span>
            </button>

            <button
              onClick={() => setActiveTab("maps")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === "maps"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Map className="h-4 w-4" />
              <span>{lang === "ky" ? "🗺️ Офлайн Карта" : lang === "ru" ? "🗺️ Карта & Офис" : "🗺️ Route & Map"}</span>
            </button>

            <button
              onClick={() => setActiveTab("booking" as any)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === ("booking" as any)
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Calendar className="h-4 w-4" />
              <span>{lang === "ky" ? "⛺ Брондоо панери" : lang === "ru" ? "⛺ Бронирование" : "⛺ Booking Seat"}</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        
        {/* VIEW 1: PASTURES / ACCUMULATION AND DETAILED CARDS */}
        {activeTab === "pastures" && (
          <div className="space-y-8 animate-in fade-in duration-300">
            
            {/* Exploration panel header with filter search */}
            <div className="pattern-bg text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden border-2 border-amber-500/50">
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl -z-10"></div>
              <div className="max-w-3xl relative z-10">
                <h3 className="text-xl sm:text-3xl font-royal font-extrabold mb-2 text-amber-300 uppercase tracking-widest flex items-center gap-2">
                  <span>⚜️</span>
                  <span>{lang === "ky" ? "Кыргызстандын улуу жайлоолору" : "Pristine Kyrgyz Nomad Fields"}</span>
                  <span>⚜️</span>
                </h3>
                <p className="text-xs sm:text-sm text-emerald-100 mb-6 leading-relaxed">
                  {lang === "ky" 
                    ? "Улуу Тянь-Шань тоолорунда жайгашкан ажайып жайлоолорду таап, боз үй лагерлеринин шарттары менен таанышыңыз. Ар бир жайлоодо уюлдук байланыш жок, сизге терең жаратылышка сүңгүү мүмкүнчүлүгүн берет."
                    : "Discover beautiful mountain pastures. Browse authentic yurt accommodations, view estimated altitudes, difficulty levels, and book instantly with local support."}
                </p>

                {/* Filter search bar */}
                <div className="relative max-w-md bg-white rounded-xl shadow-md text-slate-800 overflow-hidden flex items-center px-3.5 py-1.5">
                  <Search className="h-4.5 w-4.5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={lang === "ky" ? "Жайлоолорду же аймактарды издөө..." : "Search mountain fields..."}
                    className="w-full text-xs sm:text-sm font-medium bg-transparent border-none outline-none focus:ring-0 text-slate-900 pl-2.5 py-1"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="text-slate-400 hover:text-slate-700 text-xs font-semibold"
                    >
                      {lang === "ky" ? "Тазалоо" : "Clear"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Informative Info strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-amber-900">
                <span className="text-2xl">🥛</span>
                <div>
                  <h4 className="font-bold text-sm leading-tight">{lang === "ky" ? "Кымыз терапиясы" : "Fresh Kumys Health"}</h4>
                  <p className="text-xs text-amber-800 mt-0.5">Suusamyr and Jeti-Oguz pastures are renowned for cold-pressed fermented mare's milk therapy.</p>
                </div>
              </div>
              <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 flex gap-3 text-sky-900">
                <span className="text-2xl">🥶</span>
                <div>
                  <h4 className="font-bold text-sm leading-tight">{lang === "ky" ? "Соң-Көлдүн Түнкү суугу" : "Song-Kol Cold Warning"}</h4>
                  <p className="text-xs text-sky-800 mt-0.5">Altitude 3,016m brings instant sub-zero temps. Always pack standard fleece and windproof apparel.</p>
                </div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex gap-3 text-emerald-900">
                <span className="text-2xl">🏕️</span>
                <div>
                  <h4 className="font-bold text-sm leading-tight">{lang === "ky" ? "Нукура улуттук боз үйлөр" : "Heritage Hand-made Yurts"}</h4>
                  <p className="text-xs text-emerald-800 mt-0.5">Every partner yurt camp listed features warm felt structures, wood stoves, and handmade wool rugs.</p>
                </div>
              </div>
            </div>

            {/* Pastures List Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {filteredJailoos.map((j) => {
                const jYurts = YURT_CAMPS.filter((yc) => yc.jailooId === j.id);
                // Interactive gallery of images for each mountain pasture
                const pastureImages: Record<string, string[]> = {
                  song_kol: [
                    "https://upload.wikimedia.org/wikipedia/commons/2/29/Song_K%C3%B6l_lake_with_horses.jpg", // Iconic grazing horses and yurts line
                    "https://upload.wikimedia.org/wikipedia/commons/e/ea/Song_Kul_yurt_camp.jpg", // Beautiful warm sunset on yurt camp
                    "https://upload.wikimedia.org/wikipedia/commons/d/df/Song_Kol_lake_inside_jurte_Kyrgyzstan.jpg", // Cozy yurt interior viewport showing the lakeside
                    "https://upload.wikimedia.org/wikipedia/commons/1/1a/Song_K%C3%B6l_lake_Kyrgyzstan.jpg" // Vast alpine meadows and clear waters
                  ],
                  altyn_arashan: [
                    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=700&auto=format&fit=crop",
                    "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?q=80&w=700&auto=format&fit=crop"
                  ],
                  jet_oguz: [
                    "https://upload.wikimedia.org/wikipedia/commons/e/ea/Jeti_Oguz_valley.jpg", // Majestic overview of Kök-Jaiyk
                    "https://upload.wikimedia.org/wikipedia/commons/e/e0/Valley_of_five_thousand_stars_Jeti_Oguz.jpg", // Crystal-clear river and snowcapped alpine peaks
                    "https://images.unsplash.com/photo-1542401886-65d6c61db217?q=80&w=700&auto=format&fit=crop" // Sunset over nomadic highland camp
                  ],
                  suusamyr: [
                    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=700&auto=format&fit=crop",
                    "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?q=80&w=700&auto=format&fit=crop"
                  ],
                  tash_rabat: [
                    "https://upload.wikimedia.org/wikipedia/commons/d/d9/Tash_Rabat_caravanserai_and_yurts.jpg", // Majestic overview
                    "https://upload.wikimedia.org/wikipedia/commons/2/2a/Kosz_Tash_Rabat_1.jpg", // Yurt in the valley
                    "https://upload.wikimedia.org/wikipedia/commons/c/c2/Tash_Rabat_gorge.jpg", // Rugged gorge
                    "https://upload.wikimedia.org/wikipedia/commons/1/12/Tash_Rabat_inside.jpg" // Vaulted chambers
                  ],
                  itagar: [
                    "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?q=80&w=700&auto=format&fit=crop", // Pristine alpine river running through fir/pine forest canyon
                    "https://images.unsplash.com/photo-1542401886-65d6c61db217?q=80&w=700&auto=format&fit=crop", // Sunset over nomadic highland yurt camp
                    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=700&auto=format&fit=crop" // Glacial mountain lake path
                  ],
                  alatay: [
                    "https://upload.wikimedia.org/wikipedia/commons/e/e8/Alatay_Lake%2C_Alatay_State_Nature_Park.jpg", // Majestic emerald glacial lake of Alatay
                    "https://images.unsplash.com/photo-1542401886-65d6c61db217?q=80&w=700&auto=format&fit=crop", // Nomadic yurts and horse herds
                    "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?q=80&w=700&auto=format&fit=crop" // Evergreen forests and limestone cliffs
                  ]
                };

                const images = pastureImages[j.id] || ["https://images.unsplash.com/photo-1542401886-65d6c61db217?q=80&w=700&auto=format&fit=crop"];
                const currIdx = activeImageIndexes[j.id] || 0;
                const activePic = images[currIdx] || images[0];

                const handlePrevImage = (e: React.MouseEvent) => {
                  e.stopPropagation();
                  setActiveImageIndexes(prev => ({
                    ...prev,
                    [j.id]: (currIdx - 1 + images.length) % images.length
                  }));
                };

                const handleNextImage = (e: React.MouseEvent) => {
                  e.stopPropagation();
                  setActiveImageIndexes(prev => ({
                    ...prev,
                    [j.id]: (currIdx + 1) % images.length
                  }));
                };

                return (
                  <div
                    key={j.id}
                    id={`pasture-card-${j.id}`}
                    className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition duration-300"
                  >
                    {/* Nature photo of the field - can slide images */}
                    <div className="h-56 sm:h-72 relative overflow-hidden group/image">
                      <img
                        src={activePic}
                        alt={j.name}
                        className="w-full h-full object-cover transition duration-700 ease-in-out hover:scale-105"
                      />

                      {/* Left slider button */}
                      {images.length > 1 && (
                        <button
                          onClick={handlePrevImage}
                          className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white w-9 h-9 rounded-full flex items-center justify-center opacity-0 group-hover/image:opacity-100 transition duration-350 cursor-pointer z-10"
                        >
                          ‹
                        </button>
                      )}

                      {/* Right slider button */}
                      {images.length > 1 && (
                        <button
                          onClick={handleNextImage}
                          className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white w-9 h-9 rounded-full flex items-center justify-center opacity-0 group-hover/image:opacity-100 transition duration-350 cursor-pointer z-10"
                        >
                          ›
                        </button>
                      )}

                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm shadow border border-slate-200 px-3 py-1 rounded-full text-[11px] font-extrabold text-emerald-800 z-10">
                        🏔️ {j.altitude}
                      </div>

                      {/* Image dots indicator */}
                      {images.length > 1 && (
                        <div className="absolute top-3 left-3 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-full flex gap-1.5 z-10">
                          {images.map((_, idx) => (
                            <span
                              key={idx}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveImageIndexes(prev => ({ ...prev, [j.id]: idx }));
                              }}
                              className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${
                                idx === currIdx ? "bg-amber-400 scale-125" : "bg-white/60 hover:bg-white"
                              }`}
                            />
                          ))}
                        </div>
                      )}
                      
                      {/* Pasture Title overlay in corresponding language */}
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-transparent p-4 sm:p-5 text-white">
                        <span className="text-[10px] uppercase font-extrabold tracking-widest text-emerald-400 flex items-center gap-1.5">
                          <span>⚜️</span>
                          <span>{lang === "ky" ? j.regionKy : j.region}</span>
                        </span>
                        <h4 className="text-lg sm:text-2xl font-royal font-extrabold mt-1 text-amber-300 uppercase tracking-wider flex items-center gap-2">
                          <span>{lang === "ky" ? j.nameKy : j.name}</span>
                        </h4>

                        {/* Caption/Description indicator under pasture titles */}
                        {j.id === "song_kol" && (
                          <div className="text-[9.5px] uppercase tracking-wider text-amber-200/90 font-nomad font-extrabold mt-1.5 flex items-center gap-1">
                            <span>✦</span>
                            <span>
                              {currIdx === 0 ? (lang === "ky" ? "Сон-Көлдүн нукура аттары жана боз үйлөрү" : "Wild horses grazing near pristine waters") :
                               currIdx === 1 ? (lang === "ky" ? "Көлдүн жээгиндеги көркөм алтын Күн батышы" : "Golden sunset over the high altitude camp") :
                               currIdx === 2 ? (lang === "ky" ? "Боз үйдүн ичинен көрүнгөн керемет көл сонундугу" : "Serene view through cozy yurt framework") :
                                              (lang === "ky" ? "Үнсүз улуу улуттук жашыл жайлоо" : "Boundless alpine meadows and clear sky")}
                            </span>
                          </div>
                        )}

                        {j.id === "jet_oguz" && (
                          <div className="text-[9.5px] uppercase tracking-wider text-amber-200/90 font-nomad font-extrabold mt-1.5 flex items-center gap-1">
                            <span>✦</span>
                            <span>
                              {currIdx === 0 ? (lang === "ky" ? "Көк-Жайык жайлоосунун ажайып токойлуу көрүнүшү" : "The majestic forested landscapes of Kök-Jaiyk valley") :
                               currIdx === 1 ? (lang === "ky" ? "Көк-Жайыктын кристаллдай тунук суусу жана кар каптаган чокулары" : "Crystal-clear glacier streams and snowcapped alpine peaks in Kök-Jaiyk") :
                                              (lang === "ky" ? "Көркөм тоо боорунда Күн батышындагы көчмөн боз үйлөр" : "Sunset painting the peaceful high mountain nomadic yurt camp")}
                            </span>
                          </div>
                        )}

                        {j.id === "tash_rabat" && (
                          <div className="text-[9.5px] uppercase tracking-wider text-amber-200/90 font-nomad font-extrabold mt-1.5 flex items-center gap-1">
                            <span>✦</span>
                            <span>
                              {currIdx === 0 ? (lang === "ky" ? "Таш-Рабат кербен сарайы жана боз үйлөр" : "Ancient Tash-Rabat caravanserai surrounded by nomadic yurts") :
                               currIdx === 1 ? (lang === "ky" ? "Тоо этегиндеги жайлуу боз үй" : "Scenic nomadic yurt at the foothills of Tash-Rabat valley") :
                               currIdx === 2 ? (lang === "ky" ? "Таш-Рабат капчыгайынын ажайып көрүнүшү" : "Rugged alpine views of the Tash-Rabat mountain gorge") :
                                              (lang === "ky" ? "Кербен сарайдын тарыхый таш бөлмөлөрү" : "Historic ancient stone vaulted chambers inside the caravanserai")}
                            </span>
                          </div>
                        )}

                        {j.id === "itagar" && (
                          <div className="text-[9.5px] uppercase tracking-wider text-amber-200/90 font-nomad font-extrabold mt-1.5 flex items-center gap-1">
                            <span>✦</span>
                            <span>
                              {currIdx === 0 ? (lang === "ky" ? "Калың карагай токойлору жана мөлтүр Итагар суусу" : "Crisp turquoise waters flowing through lush evergreen forests of Itagar Gorge") :
                               currIdx === 1 ? (lang === "ky" ? "Күн батышындагы жайлуу Итагар жайлоосундагы боз үй лагери" : "Dreamy nomadic yurt camp inside Itagar pasture at sunset") :
                                              (lang === "ky" ? "Жайлоодогу тунук кооз капчыгай жана көл жолу" : "Beautiful glacial lake pathways and pure mountain scenery")}
                            </span>
                          </div>
                        )}

                        {j.id === "alatay" && (
                          <div className="text-[9.5px] uppercase tracking-wider text-amber-200/90 font-nomad font-extrabold mt-1.5 flex items-center gap-1">
                            <span>✦</span>
                            <span>
                              {currIdx === 0 ? (lang === "ky" ? "Тянь-Шань карагайлары курчаган ажайып Алатай көлү" : "Breathtaking emerald glacial Alatay lake surrounded by mountain forests") :
                               currIdx === 1 ? (lang === "ky" ? "Көчмөндөрдүн боз үйүндөгү улуу жолу жана ат тизмеси" : "Vast meadows with nomadic yurts and grazing horse herds") :
                                              (lang === "ky" ? "Кооз аскалар маңдайындагы Алатай жаратылыш паркы" : "Lush evergreen pine forests and towering limestone canyon walls")}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Pasture Details body */}
                    <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {lang === "ky" ? j.descriptionKy : j.description}
                        </p>

                        {/* Difficulty rating and best season indicators */}
                        <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs font-semibold text-slate-700">
                          <div>
                            <span className="text-slate-400 block text-[10px] uppercase mb-0.5">{t.difficultyLabel}</span>
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              j.difficulty === "Easy" ? "bg-emerald-100 text-emerald-800" :
                              j.difficulty === "Medium" ? "bg-amber-100 text-amber-800" :
                              "bg-red-100 text-red-800"
                            }`}>
                              {j.difficulty}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] uppercase mb-0.5">{t.seasonLabel}</span>
                            <span className="text-slate-800">{lang === "ky" ? j.bestTimeKy : j.bestTime}</span>
                          </div>
                        </div>

                        {/* Key Unique traits bullet checklist */}
                        <div>
                          <h5 className="text-[11px] uppercase font-bold text-slate-400 tracking-wider mb-2">
                            {lang === "ky" ? "Жайлоонун өзгөчөлүктөрү:" : "Unique Experiences Offered:"}
                          </h5>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(lang === "ky" ? j.keyFeaturesKy : j.keyFeatures).map((feat, idx) => (
                              <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-700">
                                <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Displaying Yurt Camps inside this field */}
                      <div className="mt-6 pt-5 border-t border-slate-150">
                        <h5 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                          <span>⛺</span> {lang === "ky" ? "Жайлуу боз үй лагерлери:" : "Recommended Authentic Camps:"}
                        </h5>
                        
                        {jYurts.length === 0 ? (
                          <p className="text-xs text-slate-500 italic">
                            {lang === "ky" ? "Бугүн бул аймакта боз үйлөр жеке кабыл алууда" : "Standard yurts only - request availability via chat"}
                          </p>
                        ) : (
                          <div className="space-y-3.5">
                            {jYurts.map((yc) => (
                              <div
                                key={yc.id}
                                className="bg-slate-50/50 border border-slate-100 hover:border-emerald-200 p-3 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-3 transition"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h6 className="text-xs sm:text-sm font-extrabold text-slate-900">{yc.name}</h6>
                                    <span className="flex items-center gap-0.5 text-xs text-amber-500 font-bold bg-amber-50 px-1.5 py-0.5 rounded">
                                      ★ {yc.rating}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-slate-500 italic block mt-0.5">
                                    {lang === "ky" ? yc.capacity : `${yc.capacity}`}
                                  </span>
                                  <div className="flex flex-wrap gap-1 mt-1.5">
                                    {(lang === "ky" ? yc.amenitiesKy : yc.amenities).slice(0, 2).map((am, i) => (
                                      <span key={i} className="text-[9px] bg-slate-200/60 text-slate-600 font-medium px-1.5 py-0.5 rounded">
                                        ✓ {am}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <div className="text-left sm:text-right shrink-0 flex sm:flex-col justify-between items-center sm:items-end gap-2 border-t sm:border-0 pt-2 sm:pt-0 border-slate-100">
                                  <div className="text-xs text-slate-800">
                                    <span className="font-extrabold text-emerald-700 text-sm">${yc.pricePerNight}</span> / {lang === "ky" ? "түн" : "night"}
                                  </div>
                                  <button
                                    onClick={() => triggerYurtBooking(lang === "ky" ? j.nameKy : j.name, yc.name)}
                                    className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-[10px] px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                                  >
                                    {t.bookNowBtn}
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* HIGH QUALITY TRAVELER REVIEWS / TESTIMONIALS SECTION REQUESTED */}
            <div className="bg-gradient-to-tr from-[#022c22] via-[#0b4f35] to-[#04211a] text-white rounded-3xl p-6 sm:p-10 shadow-xl mt-12 border-2 border-amber-500/40 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full blur-2xl"></div>
              <div className="max-w-3xl mb-8 relative z-10">
                <span className="font-nomad text-xs uppercase text-amber-300 tracking-widest font-bold block mb-2">
                  🏆 {lang === "ky" ? "Саякатчылардын Жомоктой Пикири" : "Real Experience of International Explorers"}
                </span>
                <h4 className="text-2xl sm:text-4xl font-royal font-extrabold leading-tight uppercase text-amber-100 flex items-center gap-2">
                  <span>{lang === "ky" ? "Дүйнө элинин калтырган жакшы пикири" : "Guest Testimonials & Nature Feedback"}</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                  {lang === "ky" 
                    ? "Улуу тоолорго, боз үй лагерлерине барып суктанып келген туристтердин нукура жүрөктөн чыккан каалоо тилектери!" 
                    : "Read reviews from families and independent hiking travelers who rented authentic yurt camps through our Kyrgyzstan headquarters."}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {REVIEWS.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/10 flex flex-col justify-between hover:bg-white/15 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <div className="bg-emerald-500/30 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs">
                            {rev.author[0]}
                          </div>
                          <div>
                            <span className="text-xs font-bold block">{rev.author}</span>
                            <span className="text-[9px] text-emerald-300">
                              {rev.flag} {rev.country}
                            </span>
                          </div>
                        </div>
                        <div className="flex text-amber-400 gap-0.5 text-xs">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <span key={i}>★</span>
                          ))}
                        </div>
                      </div>

                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-extrabold px-2 py-0.5 rounded mb-2 inline-block">
                        📍 {rev.jailoo}
                      </span>
                      
                      <p className="text-xs text-slate-200 leading-relaxed italic mt-1.5">
                        "{lang === "ky" ? rev.reviewKy : lang === "ru" ? rev.reviewRu : rev.reviewEn}"
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/5 text-[9px] text-slate-400 flex justify-between">
                      <span>✓ Verfied Yurt Booking</span>
                      <span>June 2026</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* VIEW 2: AI MESSAGING CHATBOT FOR GEAR & BOOKING TIPS */}
        {activeTab === "chat" && (
          <div className="max-w-4xl mx-auto animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden flex flex-col h-[650px]">
              
              {/* Chat Header */}
              <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="bg-gradient-to-tr from-emerald-500 to-teal-400 p-2 rounded-xl text-white">
                      <Compass className="h-5 w-5 animate-spin-slow" />
                    </div>
                    <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-950"></span>
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm sm:text-base flex items-center gap-1.5">
                      {t.chatbotHeader}
                      <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-[9px] font-mono tracking-wider">
                        GEMINI MULTILINGUAL AI
                      </span>
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      {lang === "ky" ? "Суроолорго заматта жооп берүү" : "Answers in Kyrgyz, Kazakh, Russian, German..."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline text-xs text-slate-400">
                    {lang === "ky" ? "Тил:" : "Active Language:"} <strong>{LANGUAGES.find((l) => l.code === lang)?.label}</strong>
                  </span>
                </div>
              </div>

              {/* Chat Messages display box */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50 scrollbar-thin">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-in fade-in zoom-in-95 duration-150`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm shadow-sm ${
                        msg.role === "user"
                          ? "bg-emerald-600 text-white rounded-tr-none font-medium"
                          : "bg-white text-slate-800 border border-slate-200 rounded-tl-none leading-relaxed"
                      }`}
                    >
                      {/* Message Content rendered cleanly */}
                      <div className="whitespace-pre-line leading-relaxed">{msg.content}</div>
                      
                      <span className={`block text-[9px] mt-2 text-right ${msg.role === "user" ? "text-emerald-200" : "text-slate-400"}`}>
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                ))}

                {isChatLoading && (
                  <div className="flex justify-start animate-pulse">
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none p-3.5 max-w-[80%] flex items-center gap-2">
                      <div className="flex space-x-1.5">
                        <span className="h-2 w-2 bg-emerald-500 rounded-full animate-bounce"></span>
                        <span className="h-2 w-2 bg-emerald-500 rounded-full animate-bounce delay-100"></span>
                        <span className="h-2 w-2 bg-emerald-500 rounded-full animate-bounce delay-200"></span>
                      </div>
                      <span className="text-xs text-slate-400 italic">
                        {lang === "ky" ? "Адис жооп даярдап жатат..." : "AI Mountain Guide is writing..."}
                      </span>
                    </div>
                  </div>
                )}
                
                <div ref={chatBottomRef} />
              </div>

              {/* Quick Prompts Suggestions */}
              <div className="p-3 bg-white border-t border-slate-150 flex gap-2 overflow-x-auto scrollbar-none shrink-0 font-medium text-xs">
                <button
                  onClick={() => handleSendMessage(lang === "ky" ? "Соң-Көлгө кандай кийим алуу зарыл? 🎒" : "What is the gear checklist for Song-Kol? 🎒")}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer"
                >
                  🎒 {lang === "ky" ? "Соң-Көл тизмеси" : "Song-Kol Checklist"}
                </button>
                <button
                  onClick={() => handleSendMessage(lang === "ky" ? "Жети-Өгүз Көк-Жайыкта аттарды ижарага алса болобу? 🏇" : "Can I rent horses in Jeti-Oguz valley? 🏇")}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer"
                >
                  🏇 {lang === "ky" ? "Ат минүү маалыматы" : "Horse Rentals Info"}
                </button>
                <button
                  onClick={() => handleSendMessage(lang === "ky" ? "Таш-Рабатка кайсы айда баруу ыңгайлуу? ❄️" : "Which month is best for Tash-Rabat tour? ❄️")}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer"
                >
                  🏰 {lang === "ky" ? "Таш-Рабат мезгили" : "Tash-Rabat Season"}
                </button>
                <button
                  onClick={() => handleSendMessage(lang === "ky" ? "Кымызды кайдан сатып алса болот? 🥛" : "Where is organic Kumys produced? 🥛")}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer"
                >
                  🥛 {lang === "ky" ? "Кымыз алуу" : "How to get Kumys"}
                </button>
              </div>

              {/* Chat Input form */}
              <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-200 flex gap-2">
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                  placeholder={t.chatbotPlaceholder}
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm focus:outline-none focus:border-emerald-500 text-slate-900 font-medium"
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!userInput.trim() || isChatLoading}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{t.sendBtn}</span>
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>

            </div>
          </div>
        )}

        {/* VIEW 3: EQUIPMENT/GEAR SYSTEM WITH INTERACTIVE READINESS SCORE */}
        {activeTab === "gear" && (
          <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-300">
            
            {/* Gear Header explaining high-altitude risks */}
            <div className="pattern-bg text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden border-2 border-amber-500/50">
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl"></div>
              <div className="space-y-3 max-w-xl relative z-10">
                <span className="bg-amber-500 text-[#0c2a1c] px-3 py-1 rounded text-[10px] font-extrabold font-nomad uppercase tracking-widest inline-block">
                  ⚜️ {lang === "ky" ? "КУБАТТУУ ТОO КЕҢЕШИ" : "EXTREME HIGHLAND PROTECTION"} ⚜️
                </span>
                <h3 className="text-xl sm:text-3xl font-royal font-extrabold tracking-wide text-amber-300 uppercase">
                  {t.recommendedGear}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {lang === "ky"
                    ? "Кыргызстандын бийик жайлоолорунда (3000м чейин) аба ырайы абдан кубулуп турат. Күндүз ысык тийсе, түн ичинде суук болуп үшүтөт."
                    : "Tian-Shan weather varies hourly. Check off items you have packed to calculate your Highland Protection Safety score before departing."}
                </p>
              </div>

              {/* Highland Readiness Score badge */}
              <div className="bg-white/10 backdrop-blur-md border border-white/10 p-5 rounded-3xl text-center min-w-[180px] shrink-0">
                <div className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 mb-1">
                  {lang === "ky" ? "Сиздин Даярдыктын Деңгээли" : "Your Safety Score"}
                </div>
                <div className="text-4xl font-extrabold text-white">
                  {readinessPercent}%
                </div>
                <div className="text-[10px] text-slate-300 mt-1 max-w-[150px] mx-auto">
                  {readinessPercent === 100
                    ? (lang === "ky" ? "Сиз тоого толук даярсыз! 🏔️" : "Ready for expedition!")
                    : (lang === "ky" ? "Жабдыктарды кошуңуз" : "Keep preparing")}
                </div>
                {/* Visual Progress Bar */}
                <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden mt-3.5">
                  <div
                    className="bg-emerald-400 h-full transition-all duration-300"
                    style={{ width: `${readinessPercent}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Gear Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              {/* Essential Checklist */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="text-sm sm:text-base font-extrabold text-red-700 flex items-center gap-1.5">
                    <span className="p-1 rounded bg-red-100 text-red-700 font-mono text-[10px]">REQUIRED</span>
                    <span>{t.essentialLevel}</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {lang === "ky" ? "Бул тизмесиз тоого баруу кооптуу" : "Must have to survive cold mountain drop nights"}
                  </p>
                </div>

                <div className="space-y-4">
                  {GEAR_CHECKLIST.essential.map((item, id) => {
                    const isPacked = packedEssentials.includes(`e-${id}`);
                    return (
                      <div
                        key={id}
                        className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                          isPacked ? "bg-emerald-50/50 border-emerald-200" : "bg-slate-50/50 border-slate-150 hover:bg-slate-50"
                        }`}
                        onClick={() => toggleEssentialItem(`e-${id}`)}
                      >
                        <button className="mt-0.5 text-emerald-600 shrink-0">
                          {isPacked ? (
                            <CheckCircle2 className="h-5 w-5 fill-emerald-600 text-white" />
                          ) : (
                            <div className="h-5 w-5 bg-white border-2 border-slate-300 rounded-full" />
                          )}
                        </button>
                        <div>
                          <span className={`text-xs sm:text-sm font-bold block ${isPacked ? "line-through text-slate-500" : "text-slate-900"}`}>
                            {lang === "ky" ? item.itemKy : lang === "ru" ? item.itemRu : item.item}
                          </span>
                          <span className="text-[11px] text-slate-500 mt-1 block">
                            💡 {lang === "ky" ? item.whyKy : lang === "ru" ? item.whyRu : item.why}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Comfort Choice Checklist */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-800 flex items-center gap-1.5">
                    <span className="p-1 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">RECOMMENDED</span>
                    <span>{t.recommendedLevel}</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {lang === "ky" ? "Жайлуулукту жана коопсуздукту жогорулатат" : "Improves comfort and seamless navigation"}
                  </p>
                </div>

                <div className="space-y-4">
                  {GEAR_CHECKLIST.comfort.map((item, id) => {
                    const isPacked = packedComforts.includes(`c-${id}`);
                    return (
                      <div
                        key={id}
                        className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                          isPacked ? "bg-emerald-50/50 border-emerald-200" : "bg-slate-50/50 border-slate-150 hover:bg-slate-50"
                        }`}
                        onClick={() => toggleComfortItem(`c-${id}`)}
                      >
                        <button className="mt-0.5 text-emerald-600 shrink-0">
                          {isPacked ? (
                            <CheckCircle2 className="h-5 w-5 fill-emerald-600 text-white" />
                          ) : (
                            <div className="h-5 w-5 bg-white border-2 border-slate-300 rounded-full" />
                          )}
                        </button>
                        <div>
                          <span className={`text-xs sm:text-sm font-bold block ${isPacked ? "line-through text-slate-500" : "text-slate-900"}`}>
                            {lang === "ky" ? item.itemKy : lang === "ru" ? item.itemRu : item.item}
                          </span>
                          <span className="text-[11px] text-slate-500 mt-1 block">
                            💡 {lang === "ky" ? item.whyKy : lang === "ru" ? item.whyRu : item.why}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Offline GPS recommendation */}
            <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-200 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <span className="text-3xl">📡</span>
              <div>
                <h4 className="font-extrabold text-sm text-emerald-950 mb-0.5">
                  {lang === "ky" ? "Офлайн режим маанилүү эскертүү" : "Backup Offline System Information"}
                </h4>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  {lang === "ky"
                    ? "Тоодо Интернет такыр жок! Ошондуктан ар дайым кагаз тир тиркемедеги Офлайн Карта системасын пайдаланыңыз."
                    : "Because jailoos are deep inside valleys with 0% cellular signal, your smartphone cannot connect to live maps. Download our vectors below."}
                </p>
                <button
                  onClick={() => setActiveTab("maps")}
                  className="mt-2.5 text-emerald-700 font-extrabold hover:text-emerald-900 flex items-center gap-1 text-xs"
                >
                  <span>{lang === "ky" ? "Картаны жүктөө баракчасына өтүү" : "Go to offline maps page"}</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

          </div>
        )}

        {/* VIEW 4: OFFLINE VECTOR MAPS AND GPS ROUTING WITH INTERACTIVE SVG MAP */}
        {activeTab === "maps" && (
          <div className="space-y-8 animate-in fade-in duration-300">
            
            {/* Interactive maps header */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                
                <div className="lg:col-span-12 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl sm:text-3xl font-royal font-extrabold text-slate-900 tracking-wider uppercase flex items-center gap-2">
                        <span className="text-amber-600">⚜️</span>
                        <span>{t.offlineMapTitle}</span>
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mt-1">
                        {t.offlineMapDesc}
                      </p>
                    </div>

                    {/* Download controller bar */}
                    <div className="shrink-0">
                      {isOfflineDownloaded ? (
                        <div className="flex items-center gap-3">
                          <span className="bg-emerald-100 text-emerald-850 px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            {lang === "ky" ? "Бул түзмөктө сакталды" : "System Standby OK"}
                          </span>
                          <button
                            onClick={handleClearOfflineMaps}
                            className="text-xs text-red-500 hover:text-red-700 hover:underline font-bold"
                          >
                            {lang === "ky" ? "Тазалоо" : "Delete Cache"}
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <button
                            onClick={handleDownloadOfflineMaps}
                            disabled={isDownloading}
                            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-md shadow-emerald-100"
                          >
                            <Download className="h-4 w-4" />
                            <span>{isDownloading ? `${lang === "ky" ? "Жүктөлүүдө" : "Downloading"} ${downloadProgress}%` : t.downloadOfflineBtn}</span>
                          </button>
                          {isDownloading && (
                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-emerald-600 h-full transition-all" style={{ width: `${downloadProgress}%` }}></div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Left pane: The beautiful Interactive SVG Vector map schematic */}
                <div className="lg:col-span-7 bg-slate-950 text-white rounded-3xl p-4 sm:p-6 border border-slate-800 shadow-xl relative min-h-[350px] flex flex-col justify-between">
                  <div className="absolute top-4 left-4 bg-slate-900/90 border border-slate-800 px-3 py-1 rounded-full text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                    <span>{lang === "ky" ? "ЭМУЛЯЦИЯ: GPS АКТИВДҮҮ" : "VECTOR MAP SCHEMATIC"}</span>
                  </div>

                  {/* Dynamic Map SVG Elements */}
                  <div className="my-8 flex justify-center items-center">
                    <svg viewBox="0 0 500 300" className="w-full max-w-[450px] h-auto drop-shadow-lg">
                      {/* Grid background */}
                      <g stroke="#334155" strokeWidth="0.5" strokeDasharray="3,3">
                        <line x1="0" y1="50" x2="500" y2="50" />
                        <line x1="0" y1="150" x2="500" y2="150" />
                        <line x1="0" y1="250" x2="500" y2="250" />
                        <line x1="100" y1="0" x2="100" y2="300" />
                        <line x1="250" y1="0" x2="250" y2="300" />
                        <line x1="400" y1="0" x2="400" y2="300" />
                      </g>

                      {/* Schematic Mountain Ridges (Tian-Shan range contours) */}
                      <path d="M 10 260 L 120 180 L 190 220 L 310 140 L 420 220 L 490 190" fill="none" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" opacity="0.3" />
                      <path d="M 10 290 L 100 230 L 170 270 L 290 180 L 440 280" fill="none" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" opacity="0.4" />

                      {/* Lake Issyk-Kul (Great blue body of Kyrgyzstan) */}
                      <path d="M 320 100 Q 370 80 430 95 Q 460 115 420 135 Q 360 145 320 100 Z" fill="#0284c7" fillOpacity="0.4" stroke="#0ea5e9" strokeWidth="2" strokeDasharray="1,1" />
                      <text x="365" y="115" fill="#bae6fd" fontSize="9" fontWeight="bold" opacity="0.8">Иссык-Куль (Lake)</text>

                      {/* Bishkek - Capital / Central HQ starting point */}
                      <circle cx="150" cy="80" r="7" fill="#ef4444" className="animate-pulse" />
                      <circle cx="150" cy="80" r="3" fill="#ffffff" />
                      <text x="142" y="65" fill="#f8fafc" fontSize="10" fontWeight="extrabold">Bishkek (Офис HQ)</text>

                      {/* Pasture node markers */}
                      {/* Song-Kol node */}
                      <circle cx="210" cy="180" r="5" fill={selectedRoutingJailoo === "song_kol" ? "#10b981" : "#475569"} className="transition" />
                      <text x="175" y="195" fill={selectedRoutingJailoo === "song_kol" ? "#34d399" : "#94a3b8"} fontSize="9" fontWeight="bold">Соң-Көл (Song-Kol)</text>

                      {/* Altyn-Arashan node */}
                      <circle cx="450" cy="160" r="5" fill={selectedRoutingJailoo === "altyn_arashan" ? "#10b981" : "#475569"} className="transition" />
                      <text x="390" y="175" fill={selectedRoutingJailoo === "altyn_arashan" ? "#34d399" : "#94a3b8"} fontSize="9" fontWeight="bold">Алтын-Арашан</text>

                      {/* Jeti-Oguz node */}
                      <circle cx="410" cy="190" r="5" fill={selectedRoutingJailoo === "jet_oguz" ? "#10b981" : "#475569"} className="transition" />
                      <text x="375" y="205" fill={selectedRoutingJailoo === "jet_oguz" ? "#34d399" : "#94a3b8"} fontSize="9" fontWeight="bold">Көк-Жайык</text>

                      {/* Suusamyr node */}
                      <circle cx="80" cy="140" r="5" fill={selectedRoutingJailoo === "suusamyr" ? "#10b981" : "#475569"} className="transition" />
                      <text x="45" y="155" fill={selectedRoutingJailoo === "suusamyr" ? "#34d399" : "#94a3b8"} fontSize="9" fontWeight="bold">Суусамыр (Suusamyr)</text>

                      {/* Tash-Rabat node */}
                      <circle cx="160" cy="270" r="5" fill={selectedRoutingJailoo === "tash_rabat" ? "#10b981" : "#475569"} className="transition" />
                      <text x="120" y="285" fill={selectedRoutingJailoo === "tash_rabat" ? "#34d399" : "#94a3b8"} fontSize="9" fontWeight="bold">Таш-Рабат</text>

                      {/* Itagar node */}
                      <circle cx="70" cy="200" r="5" fill={selectedRoutingJailoo === "itagar" ? "#10b981" : "#475569"} className="transition" />
                      <text x="35" y="215" fill={selectedRoutingJailoo === "itagar" ? "#34d399" : "#94a3b8"} fontSize="9" fontWeight="bold">Итагар (Itagar)</text>

                      {/* Alatay node */}
                      <circle cx="95" cy="220" r="5" fill={selectedRoutingJailoo === "alatay" ? "#10b981" : "#475569"} className="transition" />
                      <text x="60" y="235" fill={selectedRoutingJailoo === "alatay" ? "#34d399" : "#94a3b8"} fontSize="9" fontWeight="bold">Алатай (Alatay)</text>

                      {/* Dynamic Simulated Route lines drawn from Bishkek (150, 80) */}
                      {selectedRoutingJailoo === "song_kol" && (
                        <path d="M 150 80 Q 200 110 180 140 T 210 180" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeDasharray="5,3" className="animate-dash" />
                      )}
                      {selectedRoutingJailoo === "altyn_arashan" && (
                        <path d="M 150 80 Q 250 80 320 90 T 450 160" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeDasharray="5,3" />
                      )}
                      {selectedRoutingJailoo === "jet_oguz" && (
                        <path d="M 150 80 Q 250 85 330 110 T 410 190" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeDasharray="5,3" />
                      )}
                      {selectedRoutingJailoo === "suusamyr" && (
                        <path d="M 150 80 Q 120 100 80 140" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeDasharray="5,3" />
                      )}
                      {selectedRoutingJailoo === "tash_rabat" && (
                        <path d="M 150 80 Q 180 140 160 210 T 160 270" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeDasharray="5,3" />
                      )}
                      {selectedRoutingJailoo === "itagar" && (
                        <path d="M 150 80 Q 120 100 80 140 T 70 200" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeDasharray="5,3" />
                      )}
                      {selectedRoutingJailoo === "alatay" && (
                        <path d="M 150 80 Q 120 100 80 140 T 95 220" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeDasharray="5,3" />
                      )}
                    </svg>
                  </div>

                  {/* Compass pointer legend footer */}
                  <div className="flex justify-between items-end border-t border-slate-800 pt-3 text-[10px] text-slate-400">
                    <div>
                      <span>Coordinates: 42°52'N, 74°36'E</span>
                    </div>
                    <div className="flex gap-2 text-[9px]">
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>Office</span>
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>Yurt Camp</span>
                    </div>
                  </div>
                </div>

                {/* Right Pane: Router Selection & Detailed Driving Directives */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      {lang === "ky" ? "Багыт куруучу жайлоону тандаңыз:" : "Select Mountain Pasture Destination:"}
                    </label>
                    <select
                      value={selectedRoutingJailoo}
                      onChange={(e) => setSelectedRoutingJailoo(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800"
                    >
                      <option value="song_kol">📍 Song-Kol Lake (Соң-Көл / Нарын)</option>
                      <option value="altyn_arashan">📍 Altyn-Arashan Hot Springs (Алтын-Арашан / Каракол)</option>
                      <option value="jet_oguz">📍 Kok-Jaiyk (Жет-Өгүз Көк-Жайык / Ысык-Көл)</option>
                      <option value="suusamyr">📍 Suusamyr Valley (Суусамыр өрөөнү)</option>
                      <option value="tash_rabat">📍 Tash-Rabat Caravanserai (Таш-Рабат / Ат-Башы)</option>
                      <option value="itagar">📍 Itagar Gorge & Lake (Итагар / Токтогул)</option>
                      <option value="alatay">📍 Alatay Gorge & Lake (Алатай / Токтогул)</option>
                    </select>
                  </div>

                  {/* Route specifications card */}
                  <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-100 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white p-3 rounded-xl border border-slate-150.5">
                        <span className="text-[10px] uppercase text-slate-400 font-bold block">{t.distanceLabel}</span>
                        <span className="text-sm font-extrabold text-slate-800">{routeDetails.distance}</span>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-slate-150.5">
                        <span className="text-[10px] uppercase text-slate-400 font-bold block">{t.travelTimeLabel}</span>
                        <span className="text-sm font-extrabold text-slate-800">{routeDetails.time}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">
                        🛣️ {lang === "ky" ? "Сунушталган каттам:" : "Recommended Roadway Corridor:"}
                      </span>
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        {lang === "ky" ? routeDetails.roadTypeKy : routeDetails.roadType}
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-200">
                      <span className="text-[10px] uppercase text-slate-400 font-bold block flex items-center gap-1">
                        <span className="text-amber-500">⚠️</span>
                        <span>{lang === "ky" ? "Жол тандабас муктаждыгы:" : "Chassis & Clearances caution:"}</span>
                      </span>
                      <p className="text-xs text-slate-600">
                        {lang === "ky" ? routeDetails.difficultyKy : routeDetails.difficulty}
                      </p>
                    </div>
                  </div>

                  {/* Office contact mini details */}
                  <div className="bg-emerald-50 text-emerald-900 rounded-2xl p-4 border border-emerald-100 flex items-start gap-3">
                    <Info className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                    <div className="text-[11px] sm:text-xs">
                      <h5 className="font-extrabold text-emerald-950 mb-1">{t.officeInfoTitle}</h5>
                      <p className="leading-relaxed">
                        📍 <strong>{lang === "ky" ? OFFICE_CONTACT.addressKy : OFFICE_CONTACT.addressEn}</strong>
                      </p>
                      <p className="mt-1">
                        ☎️ {lang === "ky" ? "Телефон:" : "Phone:"} <strong>{OFFICE_CONTACT.phone}</strong> (24/7 Helpline Support)
                      </p>
                    </div>
                  </div>

                </div>

              </div>
            </div>

          </div>
        )}

        {/* VIEW 5: RESERVATION / INSTABOOK FORM */}
        {activeTab === ("booking" as any) && (
          <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in duration-300">
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Submission Form panel */}
              <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
                <div>
                  <h3 className="text-lg sm:text-2xl font-royal font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <span className="text-amber-600">⚜️</span>
                    <span>{lang === "ky" ? "Боз үйдү кочмөн багытында ээлөө" : "Reserve Authentic Nomad Yurt Spot"}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {lang === "ky" 
                      ? "Төмөнкү маалыматтарды толтуруңуз. Биз сизге эң жайлуу, жылуу боз үйлөрдү уюштуруп беребиз." 
                      : "Submit details. Our local hosts at the respective pasture will prepare hot national meals and wool felt mattresses for your adventure."}
                  </p>
                </div>

                {bookingSuccessMsg && (
                  <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-4 flex gap-3 text-emerald-900">
                    <Check className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-extrabold text-sm">{lang === "ky" ? "Ийгиликтүү катталды!" : "Booking Created Successful!"}</h4>
                      <p className="text-xs text-emerald-800 mt-0.5">{bookingSuccessMsg}</p>
                    </div>
                  </div>
                )}

                {bookingErrorMsg && (
                  <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-800 leading-relaxed">
                    🚨 {bookingErrorMsg}
                  </div>
                )}

                <form onSubmit={handleBookingSubmit} className="space-y-4 text-xs sm:text-sm">
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.formName} *</label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Aman Aliev"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.formPhone} *</label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="e.g. +996 700 89 12 34"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.formPasture}</label>
                      <select
                        value={formData.jailoo}
                        onChange={(e) => setFormData({ ...formData, jailoo: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                      >
                        {JAILOOS.map((j) => (
                          <option key={j.id} value={lang === "ky" ? j.nameKy : j.name}>
                            {lang === "ky" ? j.nameKy : j.name} ({j.altitude})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.formCamp}</label>
                      <select
                        value={formData.yurtCamp}
                        onChange={(e) => setFormData({ ...formData, yurtCamp: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                      >
                        {YURT_CAMPS.map((camp) => (
                          <option key={camp.id} value={camp.name}>
                            {camp.name} (${camp.pricePerNight}/night)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.formDate} *</label>
                      <input
                        type="date"
                        required
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 animate-pulse-once"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.formDays}</label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={formData.durationDays}
                        onChange={(e) => setFormData({ ...formData, durationDays: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">{t.formGuests}</label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={formData.guestsCount}
                        onChange={(e) => setFormData({ ...formData, guestsCount: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingBooking}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm py-3 px-4 rounded-xl transition duration-200 cursor-pointer shadow-md shadow-emerald-100 flex items-center justify-center gap-2"
                  >
                    {isSubmittingBooking ? (
                      <span>{lang === "ky" ? "Катталууда..." : "Registering reservation..."}</span>
                    ) : (
                      <>
                        <span>⛺ {lang === "ky" ? "Боз үйдү тез арада ээлөө" : "Request Yurt Reservation Spot"}</span>
                      </>
                    )}
                  </button>

                  <p className="text-[10px] text-slate-400 text-center uppercase tracking-wider mt-1 block">
                    🔒 No prepayment required. Pay at the Bishkek Head Office or directly to Nomads in Cash/Elkart.
                  </p>
                </form>

              </div>

              {/* Display Current active bookings list from API database */}
              <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <span className="bg-amber-100 text-amber-900 font-nomad px-2.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider">
                      ✦ {lang === "ky" ? "ТҮЗ КАТТОО" : "LIVE LEDGER"} ✦
                    </span>
                    <h4 className="text-sm sm:text-base font-royal font-extrabold text-slate-900 uppercase tracking-wider mt-1.5">
                      {t.activeReservations}
                    </h4>
                  </div>

                  {bookings.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">
                      {t.noBookingsYet}
                    </p>
                  ) : (
                    <div className="space-y-3.5 max-h-[350px] overflow-y-auto scrollbar-thin">
                      {bookings.map((bk, idx) => (
                        <div
                          key={bk.id || idx}
                          className="bg-slate-50 border border-slate-150 p-3.5 rounded-2xl space-y-2 relative"
                        >
                          <span className="absolute top-3.5 right-3.5 bg-emerald-100 text-emerald-850 px-2 py-0.5 rounded text-[9px] font-extrabold uppercase">
                            {bk.status || "Confirmed"}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 block font-mono">
                            ID: {bk.id}
                          </span>
                          <div className="text-xs font-extrabold text-slate-900">
                            👤 {bk.name}
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                            <div>
                              <span className="text-slate-400 block text-[9px] uppercase">Phone</span>
                              <span className="font-semibold text-slate-800">{bk.phone}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[9px] uppercase">Check-In</span>
                              <span className="font-semibold text-slate-800">{bk.startDate}</span>
                            </div>
                          </div>

                          <div className="bg-white p-2 rounded-xl text-[10px] border border-slate-100 space-y-0.5">
                            <div>
                              {lang === "ky" ? "Жайлоо" : "Pasture"}: <strong className="text-slate-800">{bk.jailoo}</strong>
                            </div>
                            <div>
                              {lang === "ky" ? "Боз үй" : "Yurt"}: <strong className="text-slate-800">{bk.yurtCamp}</strong>
                            </div>
                            <div>
                              {lang === "ky" ? "Коноктордун саны" : "Duration & Guests"}: <strong className="text-slate-800">{bk.durationDays} days ({bk.guestsCount} {lang === "ky" ? "киши" : "people"})</strong>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-slate-50 p-4 border border-slate-150 rounded-2xl text-[11px] text-slate-500 space-y-1 mt-6">
                  <div className="font-extrabold text-slate-700 flex items-center gap-1">
                    <Shield className="h-4 w-4 text-emerald-600" />
                    <span>Adventure Guarantee & Safety insurance</span>
                  </div>
                  <p className="leading-relaxed">
                    All partner yurt sites maintain active communication links and coordinates reported to the Ministry of Emergency Situations (MES) of Kyrgyzstan.
                  </p>
                </div>

              </div>

            </div>

          </div>
        )}

      </main>

      {/* FOOTER SECTION: COMPACT TELEPHONE NUMBER, ADRESSE, MAPS INTEGRATION WITH NAVIGATION */}
      <footer id="contact-coordinates-footer" className="bg-slate-900 text-slate-200 mt-20 border-t border-slate-800 py-12 px-4 shadow-inner">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 pb-10 border-b border-slate-800 text-xs sm:text-sm">
          
          {/* Col 1: About Nomad Association & beautiful Nature message */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="bg-emerald-600 p-2 rounded-xl text-white">
                <Mountain className="h-5 w-5" />
              </div>
              <h4 className="text-base font-extrabold text-white">Nomad Jailoo Tourism Association</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {lang === "ky"
                ? "Улуттук Көчмөн Туризм Уюму жайлоо саякатчыларын, тоо гиддерин жана Кыргызстандын ар бир кооз бурчундагы боз үйлөрдү бирдиктүү заманбап Санарип экотутумга бириктирет."
                : "Promoting sustainable adventure tourism in Kyrgyz Highlands. Preserving authentic felt craftsmanship and assisting global backpackers in mountain route safety since 2018."}
            </p>
            <div className="flex gap-2.5 pt-2">
              <span className="bg-slate-800 px-3 py-1.5 rounded-full text-[10px] text-slate-300 font-bold">⭐ 4.9 Overalls</span>
              <span className="bg-slate-800 px-3 py-1.5 rounded-full text-[10px] text-slate-300 font-bold">⚡ Real-time updates</span>
            </div>
          </div>

          {/* Col 2: Official Phone Number & Office address requested */}
          <div className="space-y-3">
            <h4 className="text-sm uppercase font-extrabold text-white tracking-wider">
              {lang === "ky" ? "Байланыш маалыматтары" : "OFFICIAL DIRECT LINES"}
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-start gap-2 text-slate-300">
                <Phone className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[10px] uppercase text-slate-500 font-bold">{t.officePhoneLabel}</span>
                  <a href={`tel:${OFFICE_CONTACT.phone}`} className="font-extrabold text-white hover:text-emerald-450 block mt-0.5 text-sm">
                    {OFFICE_CONTACT.phone}
                  </a>
                  <a href={`tel:${OFFICE_CONTACT.secondaryPhone}`} className="text-slate-400 block mt-0.5">
                    {OFFICE_CONTACT.secondaryPhone} (Whatsapp, Telegram)
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-2 text-slate-300">
                <MapPin className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[10px] uppercase text-slate-500 font-bold">{t.officeAddressLabel}</span>
                  <p className="text-slate-300 font-medium leading-relaxed mt-0.5">
                    {lang === "ky" ? OFFICE_CONTACT.addressKy : lang === "ru" ? OFFICE_CONTACT.addressRu : OFFICE_CONTACT.addressEn}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Col 3: Coordinates, safety warnings and multilingual checklist */}
          <div className="space-y-3">
            <h4 className="text-sm uppercase font-extrabold text-white tracking-wider">
              {lang === "ky" ? "Сапар Коопсуздугу" : "MOUNTAIN HIGHWAY CODES"}
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              {lang === "ky"
                ? "Бишкек кеңсесибизде акысыз тоо карталарын таркатуу, уйку каптарын ижарага берүү жана уюлдук GPS навигаторлорду күүгө келтирүү жумуштары жүргүзүлөт."
                : "Every reservation includes access to real-time weather monitoring. Make sure to download offline vector geography parameters before crossing high-risk passes."}
            </p>
            
            <div className="bg-slate-800 p-3 rounded-2xl border border-slate-700/60 text-[11px] text-slate-300 space-y-1">
              <div className="font-bold text-white flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>{t.officeHoursLabel}:</span>
              </div>
              <p className="text-slate-300">
                {lang === "ky" ? OFFICE_CONTACT.hoursEn : OFFICE_CONTACT.hoursEn}
              </p>
            </div>
          </div>

        </div>

        <div className="max-w-7xl mx-auto pt-8 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-4">
          <p>© 2026 Nomad Jailoo Tourism Association. Developed in accordance with High Mountain Off-Grid Safety Guidelines.</p>
          <div className="flex gap-4">
            <a href="#lang-selector-btn" className="hover:underline">Kyrgyz republic core</a>
            <span>•</span>
            <button onClick={() => setActiveTab("maps")} className="hover:underline">Offline navigation packs</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
