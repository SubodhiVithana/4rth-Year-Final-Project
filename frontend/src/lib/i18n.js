import { createContext, useContext, useState, useEffect } from 'react';

const translations = {
  en: {
    // Landing
    title: "B2B Intellica",
    subtitle: "Federated BI for Sri Lankan Manufacturers",
    heroText: "Turn sales data into decisions you can trust — without sharing raw company data.",
    heroSubtext: "Secure login with Zero-Knowledge Proof. Industry-level insights with a federated global model.",
    login: "Log In",
    signup: "Sign Up",
    watchDemo: "Watch Demo",
    feature1Title: "Privacy-Preserving",
    feature1Desc: "No raw data leaves your company",
    feature2Title: "Multi-Tenant Dashboards",
    feature2Desc: "Secure isolated workspaces",
    feature3Title: "Federated Global Model",
    feature3Desc: "Collaborative forecasting without data sharing",
    
    // Auth
    secureLogin: "Secure Login",
    zkpAuth: "Zero-Knowledge Proof authentication (no passwords)",
    email: "Email",
    tenantId: "Company ID / Tenant ID",
    proveIdentity: "Prove Identity",
    lostKey: "Lost private key?",
    createAccount: "Create account",
    noPasswordNote: "No password is transmitted. Your private key proves your identity.",
    
    // Signup
    createWorkspace: "Create Your Company Workspace",
    companyInfo: "Company Information",
    companyName: "Company Name",
    registrationNo: "Registration No",
    industry: "Industry",
    region: "Region",
    adminAccount: "Admin Account",
    adminName: "Admin Name",
    adminEmail: "Admin Email",
    keyWarning: "We will generate a private key for ZKP login. You will see it only once. Store it safely.",
    createWorkspaceBtn: "Create Workspace",
    
    // Recovery
    recoverAccess: "Recover Access",
    recoverSubtitle: "Re-issue private key after OTP verification",
    sendOTP: "Send OTP",
    verifyOTP: "Verify OTP",
    downloadKey: "Download Key",
    noEmailKey: "We never store or email private keys.",
    
    // Common Dashboard
    commonDashboard: "Common Dashboard",
    aggregatedInsights: "Aggregated, anonymized insights across all companies",
    industrySalesTrend: "Industry Sales Trend",
    globalDemandForecast: "Global Demand Forecast",
    topRegions: "Top Regions",
    topCategories: "Top Categories",
    platformHealth: "Platform Health",
    announcements: "Announcements",
    goToCompanyDashboard: "Go to My Company Dashboard",
    
    // Tenant Selector
    chooseWorkspace: "Choose a Company Workspace",
    searchCompany: "Search company...",
    enterDashboard: "Enter Dashboard",
    
    // Tenant Dashboard
    overview: "Overview",
    drilldown: "Drill-down",
    upload: "Upload",
    forecasting: "Forecasting",
    reports: "Reports",
    activity: "Activity Log",
    settings: "Settings",
    
    // Overview
    totalSales: "Total Sales",
    growth: "Growth",
    topRegion: "Top Region",
    topProduct: "Top Product",
    forecastAccuracy: "Forecast Accuracy",
    clickToDrilldown: "Click a chart segment to drill down.",
    
    // Drilldown
    drilldownAnalytics: "Drill-down Analytics",
    drilldownSubtitle: "Click charts to filter detailed sales rows",
    search: "Search...",
    exportCSV: "Export CSV",
    
    // Upload
    uploadSalesData: "Upload Sales Data",
    uploadHelper: "Upload CSV/Excel. We validate before training.",
    dataQuality: "Data Quality",
    missingValues: "Missing Values",
    duplicates: "Duplicates",
    dateRange: "Date Range",
    qualityScore: "Quality Score",
    
    // Forecasting
    localForecast: "Local Forecast",
    globalForecast: "Global Forecast",
    globalModelStatus: "Global Model Status",
    runLocalTraining: "Run Local Training",
    joinFederatedRound: "Join Federated Round",
    modelVersion: "Model Version",
    lastRound: "Last Round",
    participants: "Participants",
    
    // Reports
    generateReport: "Generate Report",
    downloadPDF: "Download PDF",
    downloadExcel: "Download Excel",
    reportPreview: "Report Preview",
    
    // Activity
    activityLog: "Activity Log",
    
    // Settings
    profile: "Profile",
    language: "Language",
    security: "Security",
    usersRoles: "Users & Roles",
    
    // General
    loading: "Loading...",
    error: "Error",
    success: "Success",
    save: "Save",
    cancel: "Cancel",
    confirm: "Confirm",
    delete: "Delete",
    edit: "Edit",
    view: "View",
    back: "Back",
    next: "Next",
    previous: "Previous",
  },
  si: {
    // Landing
    title: "B2B ඉන්ටෙලිකා",
    subtitle: "ශ්‍රී ලාංකික නිෂ්පාදකයින් සඳහා ෆෙඩරේටඩ් BI",
    heroText: "අමු සමාගම් දත්ත බෙදා නොගෙන විශ්වාස කළ හැකි තීරණ බවට විකුණුම් දත්ත පරිවර්තනය කරන්න.",
    heroSubtext: "Zero-Knowledge Proof සමඟ ආරක්ෂිත පිවිසුම. ෆෙඩරේටඩ් ගෝලීය ආකෘතිය සමඟ කර්මාන්ත මට්ටමේ තීක්ෂ්ණ බුද්ධිය.",
    login: "පිවිසෙන්න",
    signup: "ලියාපදිංචි වන්න",
    watchDemo: "Demo බලන්න",
    
    // Auth
    secureLogin: "ආරක්ෂිත පිවිසුම",
    zkpAuth: "Zero-Knowledge Proof සත්‍යාපනය (මුරපද නැත)",
    email: "ඊමේල්",
    tenantId: "සමාගම් ID",
    proveIdentity: "අනන්‍යතාවය සනාථ කරන්න",
    
    // Common
    commonDashboard: "පොදු උපකරණ පුවරුව",
    overview: "දළ විශ්ලේෂණය",
    forecasting: "පුරෝකථනය",
    reports: "වාර්තා",
    settings: "සැකසුම්",
    loading: "පූරණය වෙමින්...",
  },
  ta: {
    // Landing
    title: "B2B இன்டெலிகா",
    subtitle: "இலங்கை உற்பத்தியாளர்களுக்கான ஃபெடரேட்டட் BI",
    heroText: "மூல நிறுவனத் தரவைப் பகிராமல் விற்பனைத் தரவை நம்பகமான முடிவுகளாக மாற்றுங்கள்.",
    heroSubtext: "Zero-Knowledge Proof உடன் பாதுகாப்பான உள்நுழைவு. ஃபெடரேட்டட் உலகளாவிய மாதிரியுடன் தொழில்துறை நிலை நுண்ணறிவுகள்.",
    login: "உள்நுழைக",
    signup: "பதிவு செய்க",
    watchDemo: "Demo பார்க்க",
    
    // Auth
    secureLogin: "பாதுகாப்பான உள்நுழைவு",
    zkpAuth: "Zero-Knowledge Proof அங்கீகாரம் (கடவுச்சொற்கள் இல்லை)",
    email: "மின்னஞ்சல்",
    tenantId: "நிறுவன ID",
    proveIdentity: "அடையாளத்தை நிரூபி",
    
    // Common
    commonDashboard: "பொது டாஷ்போர்ட்",
    overview: "மேலோட்டம்",
    forecasting: "முன்னறிவிப்பு",
    reports: "அறிக்கைகள்",
    settings: "அமைப்புகள்",
    loading: "ஏற்றுகிறது...",
  }
};

const I18nContext = createContext();

export function I18nProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem('b2b-intellica-lang');
    return saved || 'en';
  });

  useEffect(() => {
    localStorage.setItem('b2b-intellica-lang', language);
  }, [language]);

  const t = (key) => {
    return translations[language]?.[key] || translations.en[key] || key;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, languages: ['en', 'si', 'ta'] }}>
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

export const languageNames = {
  en: 'English',
  si: 'සිංහල',
  ta: 'தமிழ்'
};
