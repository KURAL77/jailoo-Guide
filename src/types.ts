export interface Jailoo {
  id: string;
  name: string;
  nameKy: string;
  region: string;
  regionKy: string;
  altitude: string;
  bestTime: string;
  bestTimeKy: string;
  description: string;
  descriptionKy: string;
  keyFeatures: string[];
  keyFeaturesKy: string[];
  difficulty: "Easy" | "Medium" | "Hard";
  iconName: string;
}

export interface YurtCamp {
  id: string;
  name: string;
  jailooId: string;
  rating: number;
  pricePerNight: number;
  capacity: string;
  amenities: string[];
  amenitiesKy: string[];
  images: string[];
  description: string;
  descriptionKy: string;
}

export interface Booking {
  id?: string;
  name: string;
  phone: string;
  jailoo: string;
  yurtCamp: string;
  startDate: string;
  durationDays: number;
  guestsCount: number;
  status?: string;
  createdAt?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export type LanguageCode = "ky" | "kk" | "uz" | "tt" | "ru" | "en" | "zh" | "de";

export interface TranslationDict {
  heroTitle: string;
  heroSub: string;
  chatbotHeader: string;
  chatbotWelcome: string;
  chatbotPlaceholder: string;
  equipmentTab: string;
  mapsTab: string;
  bookingTab: string;
  pasturesTab: string;
  sendBtn: string;
  bookNowBtn: string;
  formName: string;
  formPhone: string;
  formPasture: string;
  formCamp: string;
  formDate: string;
  formDays: string;
  formGuests: string;
  bookingSuccess: string;
  noBookingsYet: string;
  activeReservations: string;
  altitudeLabel: string;
  seasonLabel: string;
  regionLabel: string;
  difficultyLabel: string;
  amenitiesLabel: string;
  ratingLabel: string;
  pricingLabel: string;
  offlineMapTitle: string;
  offlineMapDesc: string;
  downloadOfflineBtn: string;
  offlineStatus: string;
  downloadedMsg: string;
  getRouteBtn: string;
  distanceLabel: string;
  travelTimeLabel: string;
  startPointLabel: string;
  officeInfoTitle: string;
  officeHoursLabel: string;
  officeAddressLabel: string;
  officePhoneLabel: string;
  recommendedGear: string;
  essentialLevel: string;
  recommendedLevel: string;
  routeDirections: string;
}
