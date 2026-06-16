import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy-initialized Gemini Client safely
let ai: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY process.env is not defined. The chatbot will operate in highly smart simulated fallback mode.");
      return null;
    }
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return ai;
}

// In-memory array for bookings made during this dev server session
const sessionBookings: any[] = [
  {
    id: "BK-7492",
    name: "Aman Aliev",
    phone: "+996 555 123 456",
    jailoo: "Сон-Көл (Song-Kol)",
    yurtCamp: "Azamat Yurt Camp",
    startDate: "2026-07-15",
    durationDays: 3,
    guestsCount: 2,
    status: "Confirmed",
    createdAt: new Date().toISOString()
  }
];

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Get current bookings
app.get("/api/bookings", (req, res) => {
  res.json({ bookings: sessionBookings });
});

// Book a yurt camp
app.post("/api/bookings", (req, res) => {
  const { name, phone, jailoo, yurtCamp, startDate, durationDays, guestsCount } = req.body;
  
  if (!name || !phone || !jailoo || !yurtCamp || !startDate) {
    return res.status(400).json({ error: "Missing required booking details (name, phone, jailoo, yurtCamp, startDate)" });
  }

  const newBooking = {
    id: `BK-${Math.floor(1000 + Math.random() * 9000)}`,
    name,
    phone,
    jailoo,
    yurtCamp,
    startDate,
    durationDays: Number(durationDays) || 2,
    guestsCount: Number(guestsCount) || 1,
    status: "Confirmed",
    createdAt: new Date().toISOString()
  };

  sessionBookings.push(newBooking);
  res.status(201).json({ success: true, booking: newBooking });
});

// Chatbot powered by Gemini
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, userLanguage } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid messages format. Must be an array." });
    }

    const client = getGeminiClient();
    
    // Jailoo tourism expert instructions
    const systemPrompt = `
You are safe, friendly, and deeply knowledgeable "Jailoo Guide Kyrgyzstan" Virtual Expert - an ambassador of Kyrgyz highlands, nomadic yurt accommodations, horse trekking, and high-altitude gear checklists.
Your primary native language is Kyrgyz. However, you are completely multilingual and must converse in Kazakh, Uzbek, Tatar, Russian, English, Chinese, or German depending on the traveler's inquiries.
Current locale context user selected language code: "${userLanguage || 'ky'}" (ky=Kyrgyz, kk=Kazakh, uz=Uzbek, tt=Tatar, ru=Russian, en=English, zh=Chinese, de=German).
You must write your final response in that exact same language!

JAILOO & ACCORDING HEIGHT CHECKS:
1. Song-Kol (Соң-Көл): Alpine lake, ~3016 meters high. Unmatched stargazing, serene vastness. Freezing at night (-5°to +5°C) even in mid-July. Advise heavy thermal wear & sleeping liners.
2. Altyn-Arashan (Алтын-Арашан): Hot mineral springs, forested valleys near Karakol, ~2600 meters high. Access by military truck or hiking. Needs quality trekking boots with ankle support.
3. Kyrchyn Gorge (Кырчын): Scenic cultural park, site of former World Nomad Games, ~2200 meters. Historical nomad sports. Great for family walks, pleasant packing, standard warm sweater is enough.
4. Kok-Jaiyk / Jeti-Oguz (Көк-Жайык): Spectacular valley of red sandstone "Seven Bulls" and deep pine woodlands, ~2250 meters. Famous broken heart rock, traditional horse riding options.
5. Suusamyr Valley (Суусамыр): Giant meadow plateau, ~2200 meters. Famous for pure fresh air and authentic healing Kymyz (fermented mare's milk) health treatments. Highly breezy.
6. Tash-Rabat Caravanserai (Таш-Рабат): High altitude 15th-century stone fortress, ~3200 meters. Extremely dry, windy, chilly. Heavy layering is non-negotiable.
7. Itagar Valley & Lake (Итагар жайлоосу, Токтогул): Pristine high altitude pasture in Toktogul district, ~2400 meters. Gorgeous alpine Itagar glacier lake, turquoise rivers, and thick pine/spruce tree forests. Excellent horse herding culture.
8. Alatay National Park & Lake (Алатай мамлекеттик жаратылыш паркы, Токтогул): Breathtaking nature reserve in Toktogul district, ~2150 meters. Features a gorgeous emerald mountain lake, towering crag walls, and rich spruce forests. Fantastic horseback tours and rich nomadic cultural legacy.


EQUIPMENT / PACKING LAWS:
No matter which pasture, mountain weather in Kyrgyzstan is highly volatile:
- Layering system: Base thermal moisture-wicking layer, warm fleece middle layer, thick windproof & waterproof outer jacket.
- Footwear: Sturdy non-slip mountaineering boots (sneakers will get soaked and are slippery on muddy slopes).
- UV protection: High-filter SUNSCREEN (SPF 50), polarized sunglasses, wide hat. The mountain sun at 3000m causes instant sunburns.
- Portable energy: Power Bank (electricity is generated only via yurts' solar panels, and only for limited lights).
- Offline navigation map (pre-downloaded GPS tracks) is mandatory because cell signal is completely absent at Сон-Көл or Таш-Рабат.

If the user wants to book, politely suggest they fill the fast booking form in the 'Bookings' tab or provide you details (Name, Phone number, pasture date, guest count) so you can guide them. Keep responses crisp, visually structured with bullet points, carrying genuine Kyrgyz alpine hospitality.
`;

    if (client) {
      // Map message history to Gemini API format ({ role: 'user' | 'model', parts: [{ text: string }] })
      const formattedContents = messages.map((m: any) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }));

      const modelResponse = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: formattedContents,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.7,
        }
      });

      const text = modelResponse.text || "Ката келип чыкты. Сураныч, кайра аракет кылып көрүңүз.";
      res.json({ reply: text });
    } else {
      // Direct local simulation fallback in pristine translation codes if Gemini API key is missing during workspace tests
      const lastText = messages[messages.length - 1]?.content?.toLowerCase() || '';
      let reply = "";

      if (userLanguage === "ru") {
        reply = `Приветствуем вас в Kyrgyzstan Jailoo Guide! 🏞️

Уведомляем, что сейчас приложение работает в ознакомительном режиме. 

🏔️ Рекомендация по Джайлоо:
- **Одежда**: Обязательно берите термобелье, теплую флисовую кофту и ветровку. Ночью на Сон-Куле (3016 м) температура может опускаться до 0°C даже в июле!
- **Обувь**: Крепкие ботинки с глубоким протектором. Склоны бывают мокрыми от росы.
- **Солнцезащита**: Очки и крем SPF50 обязательны. В горах обгореть можно за 30 минут.
- **Офлайн-Навигация**: Скачайте офлайн-карты в соответствующем разделе нашего приложения, так как связи на Джайлоо не будет!

🏕️ Выберите джайлоо и юрточный лагерь во вкладке "Регистрация / Бронирование" для симуляции вашего заезда! Чем я могу помочь?`;
      } else if (userLanguage === "kk") {
        reply = `Қырғызстанның таулы жайлауларына қош келдіңіз! 🏔️

Қазіргі уақытта біздің ақылды ИИ көмекшісі байланыстыру режимінде жұмыс істеуде.

⛺ Жайлауға арналған жабдықтар кеңесі:
- **Жылы киім**: Термо-іш киім, флис күрмө және желден қорғайтын киім. Соңкөлде (3016 м) түнде суық болады.
- **Аяқ киім**: Мықты треккингтік етіктер.
- **Қорғаныс**: Күннен қорғайтын SPF50 кремі және көзілдірік.
- **Офлайн карта**: Төмендегі офлайн навигацияны пайдаланыңыз.

Юрталарды брондау бөлімінен орын таңдауыңызға болады!`;
      } else if (userLanguage === "uz") {
        reply = `Qirg'iziston tog' yaylovlariga (Jayloolariga) xush kelibsiz! 🏔️

Hozirda tizim sinov tartibida ishlamoqda.

🎒 Jaylooga sayohat tavsiyalari:
- **Kiyim**: Albatta termal ichki kiyim, shamolga chidamli kurtka va issiq kiyimlar oling. Son-Ko'lda (3016m) tunda harorat 0°C gacha tushishi mumkin.
- **Oyoq kiyim**: sirpanmaydigan qulay tog' etiklari.
- **Kundan himoya**: SPF50 kremi va ko'zoynak.
- **Oflayn navigatsiya**: Aloqa bo'lmagan hududlar uchun navigatsiya xaritalarini yuklab oling.

Yurtalarni band qilish uchun "Band qilish" (Booking) bo'limiga o'ting!`;
      } else if (userLanguage === "en") {
        reply = `Welcome to the Nomad Highlands of Kyrgyzstan! 🏔️

Currently, the app is running in local simulation mode. 

🎒 Vital Jailoo Packing Recommendations:
- **Layering system**: Night altitude temperatures drop down to +2°C at Song-Kol (3016m). Bring thermal underwear, fleece sweaters, and windbreaker shell jackets.
- **Mountaineering Boots**: Hiking trainers with great ankle support. Slippery grass will ruin simple sneakers.
- **Sunscreen SPF 50**: High mountain UV rays cause rapid burning.
- **Offline Maps**: Pre-download offline topographic maps inside our app interface since cellular reception is non-existent at high altitudes.

Ready to book an authentic yurt stay? Use the 'Book Yurts' tab!`;
      } else if (userLanguage === "de") {
        reply = `Willkommen im wunderschönen Kirgistan! 🏔️

⛺ Wichtige Ausrüstungsempfehlungen für Jailoo (Bergweiden):
- **Schichtenbekleidung**: Thermo-Unterwäsche, Fleecejacke und winddichte Regenjacke sind Pflicht. Auf Bergen wie Song-Köl (3016 m) sinken die Temperaturen nachts auf fast 0°C.
- **Feste Wanderschuhe** mit gutem Profil.
- **Sonnenschutz**: Sonnencreme SPF 50 und Sonnenbrille.
- **Offline-Navigation**: Laden Sie unsere Karten herunter, da es auf den Jailoos kein Netz gibt.

Sie können ein Jurtencamp im "Buchung"-Tab simulieren!`;
      } else if (userLanguage === "zh") {
        reply = `欢迎来到吉尔吉斯斯坦高山牧场（Jailoo）！🏔️

🎒 牧场旅行必备装备建议：
- **保暖衣服**：必须准备保暖内衣、抓绒衣和防风防雨外套。在宋湖（海拔3016米）即使是七月份，夜间温度也可能降到 0°C 左右！
- **登山鞋**：具有深防滑纹路的户外登山鞋。
- **高倍防晒**：SPF 50防晒霜和户外遮阳镜。
- **离线导航**：高山牧场没有移动信号，请提前下载好离线地图。

您可以在“预约”选项卡中模拟预订蒙古包住宿！`;
      } else {
        // Primary native Kyrgyz response
        reply = `Кыргызстандын асман тиреген кооз жайлоолоруна кош келиңиз! 🏞️

Учурда биздин санарип ИИ жардамчыбыз демо режимде сизге кызмат кылууда.

🎒 Жайлоого керектүү жабдуулар боюнча кеңеш:
- **Кийим кече**: Соң-Көл сыяктуу бийик тоолуу жайлоолордо (3016 м) түн ичинде аба ырайы 0°C чейин төмөндөйт. Термо-кийим, жылуу флис кофта жана суу өткөрбөс шамал коргоочу күрмө алыңыз.
- **Бут кийим**: Тайгаланбаган тоо бут кийими же калың кроссовка.
- **Күндөн коргоо**: SPF50 күндөн коргоочу крем жана көз айнек. Тоодо күн бат күйгүзөт.
- **Офлайн навигация**: Жайлоодо уюлдук байланыш такыр иштебегендиктен, картаны алдын ала офлайн режиминде жүктөп алыңыз.

"Брондоо" баракчасы аркылуу сизге жаккан боз үйдү тандап, ээлеп алсаңыз болот. Мен сизге дагы эмне боюнча жардам бере алам?`;
      }

      res.json({ reply });
    }
  } catch (error: any) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: "Ката кетти: " + error.message });
  }
});

// Configure Vite integration for asset rendering
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
