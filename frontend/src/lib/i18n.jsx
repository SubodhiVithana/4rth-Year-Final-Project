import { createContext, useContext, useState, useEffect } from 'react';

const I18nContext = createContext();

// Translations
const translations = {
  en: {
    // Auth
    login: 'Login',
    signup: 'Sign Up',
    secureLogin: 'Secure Login',
    zkpAuth: 'Zero-Knowledge Proof Authentication',
    email: 'Email',
    proveIdentity: 'Prove Identity',
    noPasswordNote: 'No passwords stored. Authenticate with your private key.',
    createWorkspace: 'Create Workspace',
    companyName: 'Company Name',
    industry: 'Industry',
    region: 'Region',
    adminName: 'Admin Name',
    adminEmail: 'Admin Email',
    createWorkspaceBtn: 'Create Workspace',
    keyWarning: 'A private key will be generated. Store it securely - we cannot recover it.',
    recoverAccess: 'Recover Access',
    recoverSubtitle: 'Lost your private key? Verify your identity to get a new one.',
    sendOTP: 'Send OTP',
    verifyOTP: 'Verify OTP',
    downloadKey: 'Download Private Key',
    
    // Dashboard
    overview: 'Overview',
    totalSales: 'Total Sales',
    growth: 'Growth',
    topRegion: 'Top Region',
    topProduct: 'Top Product',
    forecastAccuracy: 'Forecast Accuracy',
    
    // Common
    loading: 'Loading...',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    download: 'Download',
    upload: 'Upload'
  },
  si: {
    // Auth
    login: 'පිවිසුම',
    signup: 'ලියාපදිංචිය',
    secureLogin: 'ආරක්ෂිත පිවිසුම',
    zkpAuth: 'ශුන්‍ය දැනුම සාක්ෂි සත්‍යාපනය',
    email: 'ඊමේල්',
    proveIdentity: 'අනන්‍යතාවය ඔප්පු කරන්න',
    noPasswordNote: 'මුරපද ගබඩා නොවේ. ඔබේ පුද්ගලික යතුර සමඟ සත්‍යාපනය කරන්න.',
    createWorkspace: 'වැඩපොළ සාදන්න',
    companyName: 'සමාගම් නම',
    industry: 'කර්මාන්තය',
    region: 'කලාපය',
    adminName: 'පරිපාලක නම',
    adminEmail: 'පරිපාලක ඊමේල්',
    createWorkspaceBtn: 'වැඩපොළ සාදන්න',
    keyWarning: 'පුද්ගලික යතුරක් ජනනය වේ. එය ආරක්ෂිතව ගබඩා කරන්න.',
    recoverAccess: 'ප්‍රවේශය නැවත ලබාගන්න',
    recoverSubtitle: 'පුද්ගලික යතුර නැතිවුණාද? නව එකක් ලබා ගැනීමට අනන්‍යතාවය තහවුරු කරන්න.',
    sendOTP: 'OTP යවන්න',
    verifyOTP: 'OTP තහවුරු කරන්න',
    downloadKey: 'පුද්ගලික යතුර බාගන්න',
    
    // Dashboard
    overview: 'දළ විසඳුම',
    totalSales: 'මුළු විකුණුම්',
    growth: 'වර්ධනය',
    topRegion: 'ප්‍රමුඛ කලාපය',
    topProduct: 'ප්‍රමුඛ නිෂ්පාදනය',
    forecastAccuracy: 'පුරෝකථන නිරවද්‍යතාව',
    
    // Common
    loading: 'පූරණය වෙමින්...',
    save: 'සුරකින්න',
    cancel: 'අවලංගු කරන්න',
    delete: 'මකන්න',
    download: 'බාගන්න',
    upload: 'උඩුගත කරන්න'
  },
  ta: {
    // Auth
    login: 'உள்நுழைவு',
    signup: 'பதிவு செய்க',
    secureLogin: 'பாதுகாப்பான உள்நுழைவு',
    zkpAuth: 'பூஜ்ஜிய அறிவு ஆதார அங்கீகாரம்',
    email: 'மின்னஞ்சல்',
    proveIdentity: 'அடையாளத்தை நிரூபிக்கவும்',
    noPasswordNote: 'கடவுச்சொற்கள் சேமிக்கப்படவில்லை. உங்கள் தனிப்பட்ட விசையுடன் அங்கீகரிக்கவும்.',
    createWorkspace: 'பணியிடத்தை உருவாக்கு',
    companyName: 'நிறுவன பெயர்',
    industry: 'தொழில்',
    region: 'பிராந்தியம்',
    adminName: 'நிர்வாகி பெயர்',
    adminEmail: 'நிர்வாகி மின்னஞ்சல்',
    createWorkspaceBtn: 'பணியிடத்தை உருவாக்கு',
    keyWarning: 'தனிப்பட்ட விசை உருவாக்கப்படும். பாதுகாப்பாக சேமிக்கவும்.',
    recoverAccess: 'அணுகலை மீட்டெடுக்கவும்',
    recoverSubtitle: 'தனிப்பட்ட விசையை இழந்தீர்களா? புதிய ஒன்றைப் பெற உங்கள் அடையாளத்தை சரிபார்க்கவும்.',
    sendOTP: 'OTP அனுப்பு',
    verifyOTP: 'OTP சரிபார்க்கவும்',
    downloadKey: 'தனிப்பட்ட விசையை பதிவிறக்கவும்',
    
    // Dashboard
    overview: 'கண்ணோட்டம்',
    totalSales: 'மொத்த விற்பனை',
    growth: 'வளர்ச்சி',
    topRegion: 'சிறந்த பிராந்தியம்',
    topProduct: 'சிறந்த தயாரிப்பு',
    forecastAccuracy: 'முன்கணிப்பு துல்லியம்',
    
    // Common
    loading: 'ஏற்றுகிறது...',
    save: 'சேமி',
    cancel: 'ரத்து செய்',
    delete: 'நீக்கு',
    download: 'பதிவிறக்கு',
    upload: 'பதிவேற்று'
  }
};

export const languages = ['en', 'si', 'ta'];
export const languageNames = {
  en: 'English',
  si: 'සිංහල',
  ta: 'தமிழ்'
};

export function I18nProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('b2b-intellica-lang') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('b2b-intellica-lang', language);
  }, [language]);

  const t = (key) => {
    return translations[language]?.[key] || translations.en[key] || key;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, languages }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return context;
}
