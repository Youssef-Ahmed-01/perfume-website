"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Bundle, Offer, Product, Settings } from "@/lib/api";

export type Lang = "en" | "ar";
export const LANG_KEY = "anpu_lang";

/* Every customer-facing string lives here, English + Arabic side by side,
   so a missing translation is visible in one place. Admin stays English. */
const D: Record<string, { en: string; ar: string }> = {
  skipToPerfumes: { en: "Skip to perfumes", ar: "تخطَّ إلى العطور" },
  openMenu: { en: "Open menu", ar: "فتح القائمة" },
  closeMenu: { en: "Close menu", ar: "إغلاق القائمة" },
  menu: { en: "Menu", ar: "القائمة" },
  account: { en: "Account", ar: "الحساب" },
  cart: { en: "Cart", ar: "سلة التسوق" },
  cartItems: { en: "Cart, {n} items", ar: "سلة التسوق، {n} منتج" },
  openCart: { en: "Open cart", ar: "فتح سلة التسوق" },
  closeCart: { en: "Close cart", ar: "إغلاق سلة التسوق" },
  wishlist: { en: "Wishlist", ar: "المفضلة" },
  allProducts: { en: "All Products", ar: "كل المنتجات" },
  perfumes: { en: "Perfumes", ar: "العطور" },
  bundles: { en: "Bundles", ar: "المجموعات" },
  collectionMens: { en: "Collection: Men's", ar: "تشكيلة رجالية" },
  collectionWomens: { en: "Collection: Women's", ar: "تشكيلة نسائية" },
  collectionUnisex: { en: "Collection: Unisex", ar: "تشكيلة للجنسين" },
  contactUs: { en: "Contact Us", ar: "تواصل معنا" },
  myOrdersTracking: { en: "My Orders & Tracking", ar: "طلباتي وتتبع الطلب" },
  saveUpTo: { en: "Save up to {amount}", ar: "وفّر حتى {amount}" },
  saveAmount: { en: "Save {amount}", ar: "وفّر {amount}" },
  admin: { en: "Admin", ar: "لوحة التحكم" },
  staffOnly: { en: "Staff only", ar: "للموظفين فقط" },
  language: { en: "Language", ar: "اللغة" },
  footerTagline: { en: "Fragrance with presence, made for Egypt. Cash on Delivery, prices in EGP.", ar: "عطر له حضور، صُنع لمصر. الدفع عند الاستلام، والأسعار بالجنيه المصري." },
  trackYourOrder: { en: "Track your order", ar: "تتبع طلبك" },
  deliveryReturns: { en: "Delivery & returns", ar: "التوصيل والاسترجاع" },
  contact: { en: "Contact", ar: "تواصل" },
  contactSetup: { en: "Contact details are being set up and will appear here before launch.", ar: "بيانات التواصل قيد الإعداد وستظهر هنا قبل الإطلاق." },
  whatsapp: { en: "WhatsApp", ar: "واتساب" },
  instagram: { en: "Instagram", ar: "إنستغرام" },
  emailLabel: { en: "Email", ar: "البريد الإلكتروني" },
  phoneLabel: { en: "Phone", ar: "الهاتف" },
  delivery: { en: "Delivery", ar: "التوصيل" },
  freeOver: { en: "Free over {amount}", ar: "توصيل مجاني فوق {amount}" },
  free: { en: "Free", ar: "مجاني" },
  fragrances: { en: "Fragrances", ar: "للعطور" },
  egypt: { en: "Egypt", ar: "مصر" },
  cod: { en: "Cash on Delivery", ar: "الدفع عند الاستلام" },
  codPayArrives: { en: "Cash on Delivery — pay when your order arrives.", ar: "الدفع عند الاستلام — ادفع نقدًا عند وصول طلبك." },
  cardComingSoon: { en: "Card payment coming soon.", ar: "الدفع بالبطاقة قادم قريبًا." },
  comingSoon: { en: "Coming soon", ar: "قريبًا" },
  addToCart: { en: "Add to cart", ar: "أضف إلى السلة" },
  addBundle: { en: "Add bundle", ar: "أضف المجموعة" },
  addedToCart: { en: "Added {name} to cart", ar: "تمت إضافة {name} إلى السلة" },
  removedFromCart: { en: "Removed {name}", ar: "تمت إزالة {name}" },
  undo: { en: "Undo", ar: "تراجع" },
  quickView: { en: "Quick view {name}", ar: "عرض سريع {name}" },
  closeQuickView: { en: "Close quick view", ar: "إغلاق العرض السريع" },
  details: { en: "Details", ar: "التفاصيل" },
  saveToWishlist: { en: "Save {name} to wishlist", ar: "حفظ {name} في المفضلة" },
  removeFromWishlist: { en: "Remove {name} from wishlist", ar: "إزالة {name} من المفضلة" },
  savedWishlist: { en: "Saved to wishlist", ar: "تم الحفظ في المفضلة" },
  removedWishlist: { en: "Removed from wishlist", ar: "تمت الإزالة من المفضلة" },
  inspiredBy: { en: "Inspired by {name}", ar: "مستوحى من {name}" },
  inspiredByPrefix: { en: "Inspired by", ar: "مستوحى من" },
  soldOut: { en: "Sold out", ar: "نفدت الكمية" },
  onlyLeft: { en: "Only {n} left", ar: "تبقّى {n} فقط" },
  bundle: { en: "Bundle", ar: "مجموعة" },
  bundleCount: { en: "Bundle · {n} perfumes", ar: "مجموعة · {n} عطور" },
  bottleOf: { en: "{name} bottle", ar: "زجاجة {name}" },
  cartEmpty: { en: "Your cart is empty", ar: "سلة التسوق فارغة" },
  cartEmptyBody: { en: "Add a perfume and it will appear here.", ar: "أضف عطرًا وسيظهر هنا." },
  shopPerfumes: { en: "Shop perfumes", ar: "تسوّق العطور" },
  removeItem: { en: "Remove {name}", ar: "إزالة {name}" },
  decreaseQty: { en: "Decrease quantity", ar: "تقليل الكمية" },
  increaseQty: { en: "Increase quantity", ar: "زيادة الكمية" },
  quantityN: { en: "Quantity {n}", ar: "الكمية {n}" },
  addMoreFreeDelivery: { en: "Add {amount} more for free delivery", ar: "أضف {amount} أخرى لتحصل على توصيل مجاني" },
  youHaveFreeDelivery: { en: "You have free delivery", ar: "حصلت على توصيل مجاني" },
  offerHint: { en: "Add {n} more eligible perfume(s) for {offer}.", ar: "أضف {n} عطرًا آخر من العطور المشمولة لتفعيل عرض {offer}." },
  subtotal: { en: "Subtotal", ar: "المجموع الفرعي" },
  offers: { en: "Offers", ar: "العروض" },
  total: { en: "Total", ar: "الإجمالي" },
  calculating: { en: "Calculating…", ar: "جارٍ الحساب…" },
  checkout: { en: "Checkout", ar: "إتمام الشراء" },
  continueShopping: { en: "Continue shopping", ar: "متابعة التسوق" },
  yourCart: { en: "Your cart", ar: "سلة التسوق" },
  viewFullCart: { en: "View full cart", ar: "عرض السلة كاملة" },
  loadingPerfumes: { en: "Loading perfumes", ar: "جارٍ تحميل العطور" },
  loading: { en: "Loading…", ar: "جارٍ التحميل…" },
  shop: { en: "Shop", ar: "المتجر" },
  searchPerfume: { en: "Search perfume", ar: "ابحث عن عطر" },
  searchBundles: { en: "Search bundles", ar: "ابحث في المجموعات" },
  search: { en: "Search", ar: "بحث" },
  clearSearch: { en: "Clear search", ar: "مسح البحث" },
  searchSuggestions: { en: "Search suggestions", ar: "اقتراحات البحث" },
  recentSearches: { en: "Recent searches", ar: "عمليات بحث سابقة" },
  sortPerfumes: { en: "Sort perfumes", ar: "ترتيب العطور" },
  featured: { en: "Featured", ar: "المميزة" },
  priceLow: { en: "Price: low", ar: "السعر: من الأقل" },
  priceHigh: { en: "Price: high", ar: "السعر: من الأعلى" },
  newest: { en: "Newest", ar: "الأحدث" },
  shopByMood: { en: "Shop by mood", ar: "تسوّق حسب المزاج" },
  allMoods: { en: "All moods", ar: "كل الأمزجة" },
  clearFilters: { en: "Clear filters", ar: "مسح الفلاتر" },
  tryAgain: { en: "Try again", ar: "حاول مرة أخرى" },
  couldNotLoadShop: { en: "Could not load the shop. Is the backend running?", ar: "تعذّر تحميل المتجر. تحقق من الاتصال وحاول مرة أخرى." },
  noPerfumesFound: { en: "No perfumes found", ar: "لا توجد عطور مطابقة" },
  showing: { en: "Showing {from}–{to} of {total} perfumes · Page {page} of {pages}", ar: "عرض {from}–{to} من {total} عطرًا · صفحة {page} من {pages}" },
  noMatch: { en: "No match for that search", ar: "لا توجد نتائج لهذا البحث" },
  noMatchBody: { en: "Try another name, or clear the filters.", ar: "جرّب اسمًا آخر، أو امسح الفلاتر." },
  previous: { en: "Previous", ar: "السابق" },
  next: { en: "Next", ar: "التالي" },
  perfumePages: { en: "Perfume pages", ar: "صفحات العطور" },
  discoveryBundles: { en: "Discovery bundles", ar: "مجموعات الاكتشاف" },
  saveVsSeparate: { en: "Save up to {amount} vs buying separately", ar: "وفّر حتى {amount} مقارنة بالشراء منفردًا" },
  setsLessSeparate: { en: "Sets that cost less than buying separately", ar: "مجموعات بسعر أقل من شراء كل عطر وحده" },
  exploreBundles: { en: "Explore bundles", ar: "اكتشف المجموعات" },
  bundlesIntro: { en: "Sets that cost less than buying each perfume alone. Cash on Delivery.", ar: "مجموعات بسعر أقل من شراء كل عطر وحده. الدفع عند الاستلام." },
  noBundlesMatch: { en: "No bundles match", ar: "لا توجد مجموعات مطابقة" },
  scentFinderKicker: { en: "Still not sure where to start?", ar: "ما زلت محتارًا من أين تبدأ؟" },
  scentFinderTitle: { en: "Find your scent in 3 questions", ar: "اكتشف عطرك في 3 أسئلة" },
  findYourScent: { en: "Find your scent", ar: "اكتشف عطرك" },
  questionOf: { en: "Question {n} of 3", ar: "السؤال {n} من 3" },
  startAgain: { en: "Start again", ar: "ابدأ من جديد" },
  answerAgain: { en: "Answer again", ar: "أجب مرة أخرى" },
  startWithFamily: { en: "Start with {family} perfumes.", ar: "ابدأ بعطور {family}." },
  showFamilyPerfumes: { en: "Show {family} perfumes", ar: "عرض عطور {family}" },
  sfQ1: { en: "When will you wear it most?", ar: "متى ستضعه غالبًا؟" },
  sfDaytime: { en: "Daytime", ar: "في النهار" },
  sfEvening: { en: "Evening", ar: "في المساء" },
  sfEveryDay: { en: "Every day", ar: "كل يوم" },
  sfQ2: { en: "Which feeling sounds like you?", ar: "أي إحساس يشبهك؟" },
  sfCleanFresh: { en: "Clean & fresh", ar: "نظيف ومنعش" },
  sfWarmSweet: { en: "Warm & sweet", ar: "دافئ وحلو" },
  sfBoldRich: { en: "Bold & rich", ar: "جريء وغني" },
  sfQ3: { en: "Pick a note family", ar: "اختر عائلة النوتات" },
  sfFlowers: { en: "Flowers", ar: "زهور" },
  sfWoodOud: { en: "Wood & oud", ar: "خشب وعود" },
  sfSpices: { en: "Spices", ar: "توابل" },
  perfumeNotFound: { en: "Perfume not found", ar: "العطر غير موجود" },
  bundleNotFound: { en: "Bundle not found", ar: "المجموعة غير موجودة" },
  backToShop: { en: "Back to shop", ar: "العودة إلى المتجر" },
  backToBundles: { en: "Back to bundles", ar: "العودة إلى المجموعات" },
  back: { en: "Back", ar: "رجوع" },
  bottle: { en: "Bottle", ar: "الزجاجة" },
  notes: { en: "Notes", ar: "النوتات" },
  box: { en: "Box", ar: "العلبة" },
  productImages: { en: "Product images", ar: "صور المنتج" },
  zoomImage: { en: "Zoom image", ar: "تكبير الصورة" },
  closeZoom: { en: "Close zoom", ar: "إغلاق التكبير" },
  testPlaceholder: { en: "Test placeholder image — real photo will replace it before launch.", ar: "صورة تجريبية مؤقتة — ستُستبدل بصورة حقيقية قبل الإطلاق." },
  testPlaceholderBundle: { en: "Test placeholder image — real set photo will replace it before launch.", ar: "صورة تجريبية مؤقتة — ستُستبدل بصورة حقيقية للمجموعة قبل الإطلاق." },
  deliveryLine: { en: "Delivery {fee}, free over {threshold} (after offers).", ar: "التوصيل {fee}، ومجاني للطلبات فوق {threshold} (بعد العروض)." },
  orderTodayArrives: { en: "Order today, arrives about {from}–{to}.", ar: "اطلب اليوم، ويصلك تقريبًا من {from} إلى {to}." },
  topNotes: { en: "Top notes", ar: "النوتات العليا" },
  heartNotes: { en: "Heart notes", ar: "نوتات القلب" },
  baseNotes: { en: "Base notes", ar: "النوتات الأساسية" },
  reviews: { en: "Reviews", ar: "التقييمات" },
  noReviews: { en: "No reviews yet. Reviews appear here only from delivered orders — we never invent them.", ar: "لا توجد تقييمات بعد. تظهر التقييمات هنا من طلبات تم توصيلها فقط — لا نخترعها أبدًا." },
  verifiedBuyer: { en: "Verified buyer", ar: "مشترٍ موثّق" },
  starsOf: { en: "{n} out of 5 stars", ar: "{n} من 5 نجوم" },
  moreFamily: { en: "More {family} perfumes", ar: "المزيد من عطور {family}" },
  bundleMeta: { en: "Bundle · {n} perfumes · 50ml each", ar: "مجموعة · {n} عطور · 50 مل لكل عطر" },
  insideBundle: { en: "Inside this bundle", ar: "داخل هذه المجموعة" },
  checkoutTitle: { en: "Checkout", ar: "إتمام الشراء" },
  guestCheckoutNote: { en: "Guest checkout — no account needed. Cash on Delivery.", ar: "شراء كزائر — بدون حساب. الدفع عند الاستلام." },
  fullName: { en: "Full name", ar: "الاسم بالكامل" },
  yourName: { en: "Your name", ar: "اسمك" },
  mobileNumber: { en: "Mobile number", ar: "رقم الموبايل" },
  emailOptionalRecovery: { en: "Email (optional, for order-code recovery)", ar: "البريد الإلكتروني (اختياري، لاستعادة كود الطلب)" },
  governorate: { en: "Governorate", ar: "المحافظة" },
  chooseGovernorate: { en: "Choose governorate", ar: "اختر المحافظة" },
  cityArea: { en: "City / area", ar: "المدينة / المنطقة" },
  cityExample: { en: "e.g. Nasr City", ar: "مثال: مدينة نصر" },
  fullAddress: { en: "Full address", ar: "العنوان بالكامل" },
  addressPlaceholder: { en: "Street, building, floor / apartment", ar: "الشارع، العمارة، الدور / الشقة" },
  deliveryInstructionsOptional: { en: "Delivery instructions (optional)", ar: "تعليمات التوصيل (اختياري)" },
  landmarkPlaceholder: { en: "Landmark, best time to deliver…", ar: "علامة مميزة، أفضل وقت للتوصيل…" },
  payment: { en: "Payment", ar: "الدفع" },
  codPayWhenArrives: { en: "Cash on Delivery — pay when it arrives", ar: "الدفع عند الاستلام — ادفع نقدًا عند الوصول" },
  cardPayment: { en: "Card payment", ar: "الدفع بالبطاقة" },
  placeOrderCod: { en: "Place order — Cash on Delivery", ar: "تأكيد الطلب — الدفع عند الاستلام" },
  placingOrder: { en: "Placing your order…", ar: "جارٍ تأكيد طلبك…" },
  errName: { en: "Please enter your full name.", ar: "من فضلك أدخل اسمك بالكامل." },
  errPhone: { en: "Enter a valid Egyptian mobile, e.g. 01012345678.", ar: "أدخل رقم موبايل مصري صحيح، مثال: 01012345678." },
  errEmail: { en: "Enter a valid email, or leave it empty.", ar: "أدخل بريدًا إلكترونيًا صحيحًا، أو اتركه فارغًا." },
  errGovernorate: { en: "Please choose your governorate.", ar: "من فضلك اختر المحافظة." },
  errCity: { en: "Please enter your city / area.", ar: "من فضلك أدخل المدينة / المنطقة." },
  errAddress: { en: "Please enter your full address (street, building, floor/apartment).", ar: "من فضلك أدخل عنوانك بالكامل (الشارع، العمارة، الدور/الشقة)." },
  cartEmptyError: { en: "Your cart is empty.", ar: "سلة التسوق فارغة." },
  couldNotPlaceOrder: { en: "Could not place your order. Please try again.", ar: "تعذّر تأكيد الطلب. حاول مرة أخرى." },
  orderPlaced: { en: "Order placed", ar: "تم تأكيد الطلب" },
  orderPlacedBody: { en: "Thank you. Pay {amount} in cash when your order arrives.", ar: "شكرًا لك. ادفع {amount} نقدًا عند وصول طلبك." },
  yourOrderCode: { en: "Your order code", ar: "كود طلبك" },
  keepCode: { en: "Keep this code with your phone number to track your order. It is also saved on this device.", ar: "احتفظ بهذا الكود مع رقم موبايلك لتتبع طلبك. وهو محفوظ أيضًا على هذا الجهاز." },
  copyCode: { en: "Copy code", ar: "نسخ الكود" },
  copied: { en: "Copied", ar: "تم النسخ" },
  trackThisOrder: { en: "Track this order", ar: "تتبع هذا الطلب" },
  ordersOnDevice: { en: "Orders on this device", ar: "طلبات على هذا الجهاز" },
  track: { en: "Track", ar: "تتبع" },
  trackAnOrder: { en: "Track an order", ar: "تتبع طلب" },
  trackPrivacy: { en: "For your privacy, tracking needs both your order code and the phone number used at checkout.", ar: "لحماية خصوصيتك، يحتاج التتبع إلى كود الطلب ورقم الموبايل المستخدم عند الشراء معًا." },
  orderCode: { en: "Order code", ar: "كود الطلب" },
  checking: { en: "Checking…", ar: "جارٍ التحقق…" },
  trackOrder: { en: "Track order", ar: "تتبع الطلب" },
  enterOrderCode: { en: "Enter your order code.", ar: "أدخل كود الطلب." },
  enterCheckoutPhone: { en: "Enter the mobile number used at checkout.", ar: "أدخل رقم الموبايل المستخدم عند الشراء." },
  lostCode: { en: "Lost your order code?", ar: "فقدت كود طلبك؟" },
  lostCodeBody: { en: "Enter the name, email and phone used at checkout. We only reveal the code, status and city.", ar: "أدخل الاسم والبريد الإلكتروني ورقم الموبايل المستخدم عند الشراء. نظهر فقط الكود والحالة والمدينة." },
  emailUsedCheckout: { en: "Email used at checkout", ar: "البريد الإلكتروني المستخدم عند الشراء" },
  recoverMyCode: { en: "Recover my code", ar: "استعادة الكود" },
  needHelp: { en: "Need help?", ar: "تحتاج مساعدة؟" },
  contactUsLower: { en: "Contact us", ar: "تواصل معنا" },
  totalAmount: { en: "Total {amount}", ar: "الإجمالي {amount}" },
  myAccount: { en: "My account", ar: "حسابي" },
  checkingAccount: { en: "Checking your account…", ar: "جارٍ التحقق من حسابك…" },
  hiName: { en: "Hi, {name}", ar: "أهلًا، {name}" },
  openAdmin: { en: "Open Admin", ar: "فتح لوحة التحكم" },
  signOut: { en: "Sign out", ar: "تسجيل الخروج" },
  signingOut: { en: "Signing out…", ar: "جارٍ تسجيل الخروج…" },
  myOrders: { en: "My orders", ar: "طلباتي" },
  loadingOrders: { en: "Loading orders…", ar: "جارٍ تحميل الطلبات…" },
  noOrdersAccount: { en: "No orders on this account yet. Orders you placed as a guest on this device are under", ar: "لا توجد طلبات على هذا الحساب بعد. طلباتك كزائر على هذا الجهاز موجودة في" },
  signIn: { en: "Sign in", ar: "تسجيل الدخول" },
  createAccount: { en: "Create account", ar: "إنشاء حساب" },
  forgotPassword: { en: "Forgot password", ar: "نسيت كلمة المرور" },
  chooseNewPassword: { en: "Choose a new password", ar: "اختر كلمة مرور جديدة" },
  forgotBody: { en: "Enter your account email and we will send password reset instructions if an account exists for it.", ar: "أدخل بريد حسابك الإلكتروني وسنرسل تعليمات إعادة تعيين كلمة المرور إذا كان هناك حساب مرتبط به." },
  phoneOptional: { en: "Phone (optional)", ar: "رقم الموبايل (اختياري)" },
  phoneOptionalPlaceholder: { en: "Phone (optional) e.g. 01012345678", ar: "رقم الموبايل (اختياري) مثال: 01012345678" },
  password: { en: "Password", ar: "كلمة المرور" },
  newPassword: { en: "New password", ar: "كلمة المرور الجديدة" },
  passwordHint: { en: "At least 8 characters, not only numbers.", ar: "8 أحرف على الأقل، وليست أرقامًا فقط." },
  pleaseWait: { en: "Please wait…", ar: "من فضلك انتظر…" },
  sendReset: { en: "Send reset instructions", ar: "إرسال تعليمات إعادة التعيين" },
  setNewPassword: { en: "Set new password", ar: "تعيين كلمة المرور الجديدة" },
  forgotPasswordQ: { en: "Forgot password?", ar: "نسيت كلمة المرور؟" },
  backToSignIn: { en: "Back to sign in", ar: "العودة لتسجيل الدخول" },
  continueAsGuest: { en: "Continue as guest", ar: "المتابعة كزائر" },
  accountCreated: { en: "Account created. Welcome to ANPU.", ar: "تم إنشاء الحساب. أهلًا بك في ANPU." },
  welcomeBack: { en: "Welcome back.", ar: "أهلًا بعودتك." },
  signedOutNotice: { en: "Signed out. Your guest cart and orders on this device are still here.", ar: "تم تسجيل الخروج. سلة التسوق وطلباتك كزائر على هذا الجهاز ما زالت موجودة." },
  somethingWrong: { en: "Something went wrong. Please try again.", ar: "حدث خطأ ما. حاول مرة أخرى." },
  errPhoneOptional: { en: "Enter a valid Egyptian mobile number, e.g. 01012345678, or leave phone empty.", ar: "أدخل رقم موبايل مصري صحيح، مثال: 01012345678، أو اتركه فارغًا." },
  emailSetupNotice: { en: "Email delivery is still being set up, so if nothing arrives, please contact us.", ar: "إرسال البريد الإلكتروني ما زال قيد الإعداد، فإذا لم يصلك شيء، تواصل معنا من فضلك." },
  contactSetupTitle: { en: "Contact details are being set up", ar: "بيانات التواصل قيد الإعداد" },
  contactSetupBody: { en: "Our WhatsApp, email and Instagram will appear here before launch — we would rather show nothing than a wrong number. In the meantime, you can track any order with your order code and phone number.", ar: "سيظهر واتساب والبريد الإلكتروني وإنستغرام هنا قبل الإطلاق — نفضّل ألا نعرض شيئًا على أن نعرض رقمًا خاطئًا. وفي هذه الأثناء، يمكنك تتبع أي طلب بكود الطلب ورقم الموبايل." },
  quickAnswers: { en: "Quick answers", ar: "إجابات سريعة" },
  paymentQ: { en: "Payment:", ar: "الدفع:" },
  paymentA: { en: "Cash on Delivery. Card payment is coming soon.", ar: "الدفع عند الاستلام. الدفع بالبطاقة قادم قريبًا." },
  deliveryQ: { en: "Delivery:", ar: "التوصيل:" },
  acrossEgypt: { en: "across Egypt.", ar: "في جميع أنحاء مصر." },
  bottleSizeQ: { en: "Bottle size:", ar: "حجم الزجاجة:" },
  policyDeliveryBody: { en: "We deliver across Egypt in {estimate}. Delivery is {fee}, free on orders over {threshold} after offers. Final delivery pricing will be confirmed before launch.", ar: "نوصل لجميع أنحاء مصر خلال {estimate}. التوصيل {fee}، ومجاني للطلبات فوق {threshold} بعد العروض. سيتم تأكيد سعر التوصيل النهائي قبل الإطلاق." },
  policyCodBody: { en: "Pay in cash to the courier when your order arrives. Card payment is coming soon — we will only switch it on when it really works.", ar: "ادفع نقدًا لمندوب التوصيل عند وصول طلبك. الدفع بالبطاقة قادم قريبًا — ولن نفعّله إلا عندما يعمل فعليًا." },
  returnsExchanges: { en: "Returns & exchanges", ar: "الاسترجاع والاستبدال" },
  policyReturnsBody: { en: "Placeholder policy — final wording will be published before launch. If your perfume arrives damaged or wrong, keep the packaging and contact us with your order code so we can put it right.", ar: "سياسة مؤقتة — ستُنشر الصياغة النهائية قبل الإطلاق. إذا وصلك العطر تالفًا أو خاطئًا، احتفظ بالتغليف وتواصل معنا بكود الطلب لنصلح الأمر." },
  privacy: { en: "Privacy", ar: "الخصوصية" },
  policyPrivacyBody: { en: "Order tracking requires your order code and checkout phone number. We never show your address, phone or email on the tracking page. Guest carts and orders are saved only in your own browser.", ar: "يحتاج تتبع الطلب إلى كود الطلب ورقم الموبايل المستخدم عند الشراء. لا نعرض عنوانك أو رقمك أو بريدك الإلكتروني في صفحة التتبع أبدًا. تُحفظ سلة التسوق وطلبات الزائر في متصفحك فقط." },
  nothingSaved: { en: "Nothing saved yet", ar: "لا شيء محفوظ بعد" },
  nothingSavedBody: { en: "Tap the heart on any perfume to save it here.", ar: "اضغط القلب على أي عطر لحفظه هنا." },
  remove: { en: "Remove", ar: "إزالة" },
  pageNotFound: { en: "This page could not be found", ar: "لم يتم العثور على هذه الصفحة" },
  pageNotFoundBody: { en: "The perfume or page may have moved. The shop is still here.", ar: "ربما انتقل العطر أو الصفحة. المتجر ما زال هنا." },
  buyGetOffer: { en: "Buy {buy} Get {get}", ar: "اشترِ {buy} واحصل على {get} مجانًا" },
  percentAtQtyOffer: { en: "{percent}% off at {qty}", ar: "خصم {percent}% عند شراء {qty}" },
  percentOffOffer: { en: "{percent}% off", ar: "خصم {percent}%" },
  deliveryEstimateDefault: { en: "2-5 business days", ar: "2–5 أيام عمل" },
};

export const FAMILY_AR: Record<string, { label: string; short: string }> = {
  fresh: { label: "منعش", short: "منعش" },
  floral: { label: "زهري", short: "زهري" },
  woody_oud: { label: "خشبي / عود", short: "خشبي" },
  warm_sweet: { label: "دافئ وحلو", short: "دافئ" },
  musk_clean: { label: "مسك / نظيف", short: "مسك" },
  spice: { label: "توابل", short: "توابل" },
  night: { label: "للسهرة", short: "ليلي" },
};
export const FAMILY_EN_SHORT: Record<string, string> = {
  fresh: "Fresh", floral: "Floral", woody_oud: "Woody", warm_sweet: "Warm",
  musk_clean: "Musk", spice: "Spice", night: "Night",
};
export function familyLabel(key: string, lang: Lang, enLabel: string, short = false): string {
  if (lang === "ar") return (FAMILY_AR[key] || FAMILY_AR.musk_clean)[short ? "short" : "label"];
  return short ? (FAMILY_EN_SHORT[key] || enLabel) : enLabel;
}
export function genderLabel(gender: string, lang: Lang, enLabel?: string): string {
  if (lang === "ar") return gender === "mens" ? "رجالي" : gender === "womens" ? "نسائي" : "للجنسين";
  return enLabel || (gender === "mens" ? "Men's" : gender === "womens" ? "Women's" : "Unisex");
}
export const GOVERNORATE_AR: Record<string, string> = {
  Cairo: "القاهرة", Giza: "الجيزة", Alexandria: "الإسكندرية", Dakahlia: "الدقهلية",
  "Red Sea": "البحر الأحمر", Beheira: "البحيرة", Fayoum: "الفيوم", Gharbia: "الغربية",
  Ismailia: "الإسماعيلية", Menofia: "المنوفية", Minya: "المنيا", Qalyubia: "القليوبية",
  "New Valley": "الوادي الجديد", Suez: "السويس", Aswan: "أسوان", Assiut: "أسيوط",
  "Beni Suef": "بني سويف", "Port Said": "بورسعيد", Damietta: "دمياط", Sharkia: "الشرقية",
  "South Sinai": "جنوب سيناء", "Kafr El Sheikh": "كفر الشيخ", Matrouh: "مطروح",
  Luxor: "الأقصر", Qena: "قنا", "North Sinai": "شمال سيناء", Sohag: "سوهاج",
};
export const governorateLabel = (g: string, lang: Lang) => (lang === "ar" ? GOVERNORATE_AR[g] || g : g);
export const STATUS_AR: Record<string, string> = {
  pending: "بانتظار التأكيد", confirmed: "تم التأكيد", processing: "جارٍ التجهيز",
  shipped: "تم الشحن", delivered: "تم التوصيل", cancelled: "ملغي",
  return_requested: "تم طلب الاسترجاع", returned: "تم الاسترجاع",
};
export const STATUS_EN: Record<string, string> = {
  pending: "Pending confirmation", confirmed: "Confirmed", processing: "Being prepared",
  shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled",
  return_requested: "Return requested", returned: "Returned",
};
export const statusLabel = (s: string, lang: Lang) =>
  (lang === "ar" ? STATUS_AR[s] : STATUS_EN[s]) || s.replace(/_/g, " ");

export const productName = (p: Pick<Product, "name" | "name_ar">, lang: Lang) =>
  lang === "ar" && p.name_ar ? p.name_ar : p.name;
export const bundleName = (b: Pick<Bundle, "name" | "name_ar">, lang: Lang) =>
  lang === "ar" && b.name_ar ? b.name_ar : b.name;
export const localized = (en: string, ar: string | undefined, lang: Lang) =>
  lang === "ar" && ar ? ar : en;
export function settingsAnnouncement(s: Settings | null, lang: Lang): string {
  if (!s) return "";
  return lang === "ar" && s.announcement_ar ? s.announcement_ar : s.announcement || "";
}
export function deliveryEstimate(s: Settings | null, lang: Lang, t: (k: string) => string): string {
  if (lang === "ar") {
    if (s?.delivery_estimate_ar) return s.delivery_estimate_ar;
    if (!s || !s.delivery_estimate || s.delivery_estimate === "2-5 business days")
      return t("deliveryEstimateDefault");
    return s.delivery_estimate;
  }
  return s?.delivery_estimate || t("deliveryEstimateDefault");
}
export function offerLabelLocalized(o: Offer, t: (k: string, v?: Record<string, string | number>) => string): string {
  if (o.offer_type === "buy_x_get_y") return t("buyGetOffer", { buy: o.buy_quantity, get: o.get_quantity });
  if (o.offer_type === "percent_at_qty") return t("percentAtQtyOffer", { percent: Number(o.percent), qty: o.buy_quantity });
  return t("percentOffOffer", { percent: Number(o.percent) });
}
export const offerName = (o: Offer, lang: Lang) => (lang === "ar" && o.name_ar ? o.name_ar : o.name);

/* Backend error/notice strings are English; map the known ones for Arabic
   shoppers so no English leaks into the Arabic UI. Unknown -> generic. */
const API_AR: [RegExp, string][] = [
  [/could not reach the store/i, "تعذّر الوصول إلى المتجر. تحقق من الاتصال وحاول مرة أخرى."],
  [/request failed/i, "فشل الطلب. حاول مرة أخرى."],
  [/email or password is incorrect/i, "البريد الإلكتروني أو كلمة المرور غير صحيحة."],
  [/account with this email already exists/i, "يوجد حساب بهذا البريد الإلكتروني بالفعل. جرّب تسجيل الدخول."],
  [/password updated/i, "تم تحديث كلمة المرور. سجّل الدخول بكلمة المرور الجديدة."],
  [/reset link is invalid or has expired/i, "رابط إعادة التعيين غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا من «نسيت كلمة المرور»."],
  [/if an account exists/i, "إذا كان هناك حساب بهذا البريد الإلكتروني، فقد أرسلنا تعليمات إعادة تعيين كلمة المرور."],
  [/could not find an order with that code/i, "لم نجد طلبًا بهذا الكود ورقم الموبايل."],
  [/could not find an order with those details/i, "لم نجد طلبًا بهذه البيانات."],
  [/enter your order code and the phone/i, "أدخل كود الطلب ورقم الموبايل المستخدم عند الشراء."],
  [/enter the name, email and phone/i, "أدخل الاسم والبريد الإلكتروني ورقم الموبايل المستخدم عند الشراء."],
  [/valid egyptian mobile/i, "أدخل رقم موبايل مصري صحيح، مثال: 01012345678."],
  [/choose your governorate/i, "من فضلك اختر المحافظة من القائمة."],
  [/please enter your/i, "من فضلك أكمل بياناتك."],
  [/valid email/i, "أدخل بريدًا إلكترونيًا صحيحًا، أو اتركه فارغًا."],
  [/cart is empty/i, "سلة التسوق فارغة."],
  [/no longer available/i, "أحد المنتجات في سلتك لم يعد متاحًا."],
  [/not enough stock|only \d+ left/i, "الكمية المتاحة غير كافية."],
  [/card payment is coming soon/i, "الدفع بالبطاقة قادم قريبًا. اختر الدفع عند الاستلام."],
  [/already submitted/i, "تم إرسال هذا الطلب بالفعل. تحقق من «طلباتي وتتبع الطلب»."],
  [/could not place your order/i, "تعذّر تأكيد الطلب. حاول مرة أخرى."],
  [/checkout details are not valid/i, "بيانات الشراء غير صحيحة."],
  [/too many different items/i, "عدد المنتجات المختلفة في السلة كبير جدًا."],
  [/quantity must/i, "الكمية يجب أن تكون بين 1 و99."],
  [/cart item is not valid/i, "أحد منتجات السلة غير صالح. حدّث سلتك من فضلك."],
  [/delivered order cannot be cancelled/i, "لا يمكن إلغاء طلب تم توصيله."],
  [/already cancelled/i, "هذا الطلب ملغي بالفعل."],
  [/not found/i, "غير موجود."],
  [/password/i, "تحقق من كلمة المرور: 8 أحرف على الأقل وليست أرقامًا فقط."],
];
export function translateApiMessage(msg: string, lang: Lang): string {
  if (lang !== "ar" || !msg) return msg;
  for (const [re, ar] of API_AR) if (re.test(msg)) return ar;
  // Field-error prefixes like "email: ..." would leak English; genericise.
  return "حدث خطأ ما. تحقق من البيانات وحاول مرة أخرى.";
}
export function currentLang(): Lang {
  try {
    if (typeof document !== "undefined" && document.documentElement.lang === "ar") return "ar";
    return localStorage.getItem(LANG_KEY) === "ar" ? "ar" : "en";
  } catch { return "en"; }
}

type I18n = {
  lang: Lang; dir: "ltr" | "rtl"; setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  money: (v: string | number) => string;
  size: (ml: number) => string;
};
const Ctx = createContext<I18n | null>(null);
export const useLang = () => { const c = useContext(Ctx); if (!c) throw new Error("i18n"); return c; };

const TITLES: Record<Lang, { title: string; description: string }> = {
  en: { title: "ANPU — Fragrances", description: "ANPU fragrances for Egypt. Perfumes and bundles, prices in EGP, Cash on Delivery." },
  ar: { title: "ANPU — للعطور", description: "عطور ANPU لمصر. عطور ومجموعات، الأسعار بالجنيه المصري، والدفع عند الاستلام." },
};

export function LangProvider({ children, initialLang = "en" }: { children: React.ReactNode; initialLang?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const apply = useCallback((l: Lang, persist: boolean) => {
    setLangState(l);
    const root = document.documentElement;
    root.lang = l; root.dir = l === "ar" ? "rtl" : "ltr";
    document.title = TITLES[l].title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", TITLES[l].description);
    if (persist) {
      try { localStorage.setItem(LANG_KEY, l); } catch { /* private mode */ }
      document.cookie = `${LANG_KEY}=${l}; path=/; max-age=31536000; samesite=lax`;
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("lang", l);
        window.history.replaceState(null, "", url.toString());
      } catch { /* ignore */ }
    }
  }, []);

  useEffect(() => {
    // URL ?lang= wins (shared links), then saved choice, then server cookie.
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    let saved: string | null = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch { /* ignore */ }
    const wanted: Lang = fromUrl === "ar" || fromUrl === "en" ? fromUrl
      : saved === "ar" || saved === "en" ? saved : initialLang;
    apply(wanted, fromUrl === "ar" || fromUrl === "en");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLang = useCallback((l: Lang) => apply(l, true), [apply]);

  // Next metadata can reset <title> after navigation; re-apply Arabic title.
  useEffect(() => {
    const fix = () => {
      document.title = TITLES[lang].title;
      document.querySelector('meta[name="description"]')
        ?.setAttribute("content", TITLES[lang].description);
    };
    fix();
    const t1 = setTimeout(fix, 400); const t2 = setTimeout(fix, 1500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [lang]);

  const value = useMemo<I18n>(() => ({
    lang, dir: lang === "ar" ? "rtl" : "ltr", setLang,
    t: (key, vars) => {
      let s = D[key] ? D[key][lang] : key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
      return s;
    },
    // Western numerals in both languages (Egyptian commerce convention).
    money: (v) => {
      const n = Number(v);
      const num = n.toLocaleString("en-US", { maximumFractionDigits: n % 1 ? 2 : 0 });
      return lang === "ar" ? `${num} ج.م` : `${num} EGP`;
    },
    size: (ml) => (lang === "ar" ? `${ml} مل` : `${ml}ml`),
  }), [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
