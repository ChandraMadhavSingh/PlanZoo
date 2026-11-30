'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { safeSetLocalStorage } from './safe-browser';

export type LanguageCode = 'EN' | 'HI' | 'TA' | 'TE' | 'KN' | 'ML' | 'BN' | 'MR';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  label: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'EN', name: 'English', nativeName: 'English - EN', label: 'English - EN' },
  { code: 'HI', name: 'Hindi', nativeName: 'हिन्दी - HI', label: 'हिन्दी - HI' },
  { code: 'TA', name: 'Tamil', nativeName: 'தமிழ் - TA', label: 'தமிழ் - TA' },
  { code: 'TE', name: 'Telugu', nativeName: 'తెలుగు - TE', label: 'తెలుగు - TE' },
  { code: 'KN', name: 'Kannada', nativeName: 'ಕನ್ನಡ - KN', label: 'ಕನ್ನಡ - KN' },
  { code: 'ML', name: 'Malayalam', nativeName: 'മലയാളം - ML', label: 'മലയാളം - ML' },
  { code: 'BN', name: 'Bengali', nativeName: 'বাংলা - BN', label: 'বাংলা - BN' },
  { code: 'MR', name: 'Marathi', nativeName: 'मराठी - MR', label: 'मराठी - MR' },
];

export const translations: Record<LanguageCode, Record<string, string>> = {
  EN: {
    // Navbar & Header
    'Change Language': 'Change Language',
    'Deliver to': 'Deliver to',
    'Select delivery location': 'Select delivery location',
    'Select Delivery Location': 'Select Delivery Location',
    'Search for venues, caterers, photographers, decorators...': 'Search for venues, caterers, photographers, decorators...',
    'Login': 'Log In / Sign Up',
    'Log In / Sign Up': 'Log In / Sign Up',
    'log in/sign up': 'Log In / Sign Up',
    'Sign In': 'Log In / Sign Up',
    'Sign in': 'Log In / Sign Up',
    'Hello, Sign in': 'Hello, Sign in',
    'Account Center': 'Account Center',
    'Account holder': 'Account holder',
    'Active': 'Active',
    'Switch to profile': 'Switch to profile',
    'Add profile': 'Add profile',
    'Add Profile': 'Add Profile',
    'Profile Name': 'Profile Name',
    'Cancel': 'Cancel',
    'Creating...': 'Creating...',
    'Manage Profiles': 'Manage Profiles',
    'My Profile': 'My Profile',
    'My Bookings': 'My Bookings',
    'My Booking': 'My Booking',
    'My Dashboard': 'My Dashboard',
    'Saved Vendors': 'Saved Vendors',
    'Settings': 'Settings',
    'Logout': 'Logout',
    'Sign Out': 'Sign Out',
    'More': 'More',
    'Cart': 'Cart',
    'Plan Event': 'Plan Event',
    'Plan My Event': 'Plan My Event',
    'Become a Vendor': 'Become a Vendor',
    'Vendor Hub': 'Vendor Hub',
    'Help': 'Help',
    'Help & Support': 'Help & Support',
    '24/7 Support': '24/7 Support',
    'New customer?': 'New customer?',
    'Start here.': 'Start here.',
    'Home': 'Home',
    'Explore': 'Explore',
    'Bookings': 'Bookings',
    'Messages': 'Messages',
    'Profile': 'Profile',

    // Category Nav Strip & Categories
    'Venues': 'Venues',
    'Food & Catering': 'Food & Catering',
    'Catering': 'Catering',
    'Photography': 'Photography',
    'Decoration': 'Decoration',
    'Entertainment': 'Entertainment',
    'Beauty & Fashion': 'Beauty & Fashion',
    'Beauty & Hair': 'Beauty & Hair',
    'Planners': 'Planners',
    'Cakes': 'Cakes',
    'Invitations': 'Invitations',
    'Gifts & Favors': 'Gifts & Favors',
    'Mehendi': 'Mehendi',
    'Bridal Wear': 'Bridal Wear',
    'Luxury Cars': 'Luxury Cars',
    '8 subcategories': '8 subcategories',
    '7 subcategories': '7 subcategories',
    '6 subcategories': '6 subcategories',
    '5 subcategories': '5 subcategories',
    '4 subcategories': '4 subcategories',
    'subcategories': 'subcategories',
    'subcategory': 'subcategory',

    // Hero & Search Form
    'Everything You Need to': 'Everything You Need to',
    'Celebrate,': 'Celebrate,',
    'All in One Place.': 'All in One Place.',
    'What are you planning?': 'What are you planning?',
    'e.g. Wedding, Birthday, Corporate...': 'e.g. Wedding, Birthday, Corporate...',
    'Wedding, Birthday, Corporate...': 'Wedding, Birthday, Corporate...',
    'Wedding': 'Wedding',
    'Reception': 'Reception',
    'Engagement': 'Engagement',
    'Birthday': 'Birthday',
    'Corporate': 'Corporate',
    'Anniversary': 'Anniversary',
    'Location / City': 'Location / City',
    'Location': 'Location',
    'Enter city or area': 'Enter city or area',
    'Event Date': 'Event Date',
    'Date': 'Date',
    'Select date': 'Select date',
    'Guests': 'Guests',
    'No. of guests': 'No. of guests',
    'Budget': 'Budget',
    'Select budget': 'Select budget',
    'Search': 'Search',
    'Search Vendors': 'Search Vendors',

    // Showcase & Promo Cards
    'Find Exactly What You Need': 'Find Exactly What You Need',
    'View All Categories': 'View All Categories',
    'Make Your': 'Make Your',
    'Event Unforgettable': 'Event Unforgettable',
    'Make Your Event Unforgettable': 'Make Your Event Unforgettable',
    'Premium vendors • Trusted reviews': 'Premium vendors • Trusted reviews',
    'Best prices • 24/7 support': 'Best prices • 24/7 support',
    'Best prices': 'Best prices',
    'Plan Your Event': 'Plan Your Event',

    // Vendors Carousel & Cards
    'Main Service': 'Main Service',
    'Top Rated Vendors Near You': 'Top Rated Vendors Near You',
    'Explore Top Rated Vendors': 'Explore Top Rated Vendors',
    'Explore Top Rated Vendors Near You': 'Explore Top Rated Vendors Near You',
    'View All Vendors': 'View All Vendors',
    'Explore All Vendors': 'Explore All Vendors',
    'reviews': 'reviews',
    'review': 'review',
    'Available': 'Available',
    'Starts at': 'Starts at',
    'Book Now': 'Book Now',
    'Book': 'Book',
    'View Details': 'View Details',
    'Details': 'Details',
    'Verified Partner': 'Verified Partner',
    'Verified': 'Verified',
    'onwards': 'onwards',
    'per plate': 'per plate',
    'per day': 'per day',
    'per event': 'per event',

    // Promotional Banner
    'Special Offer': 'Special Offer',
    'Plan Bigger, Save More!': 'Plan Bigger, Save More!',
    'Get up to 20% off on selected vendors and services. Limited time offer!':
      'Get up to 20% off on selected vendors and services. Limited time offer!',
    'Explore Offers': 'Explore Offers',
    'Wedding Packages': 'Wedding Packages',
    'Birthday Celebrations': 'Birthday Celebrations',
    'Corporate Events': 'Corporate Events',
    'Festive Events': 'Festive Events',
    'Celebrate Life ♡': 'Celebrate Life ♡',
    'Celebrate': 'Celebrate',
    'Life ♡': 'Life ♡',

    // How It Works & Bottom CTA
    'How It Works': 'How It Works',
    'Your Event Journey, Simplified': 'Your Event Journey, Simplified',
    'Plan your perfect event in just a few simple steps.':
      'Plan your perfect event in just a few simple steps.',
    'View All Steps': 'View All Steps',
    '1 Discover': '1 Discover',
    'Explore trusted vendors and services': 'Explore trusted vendors and services',
    '2 Plan': '2 Plan',
    'Compare options and create your event': 'Compare options and create your event',
    '3 Chat': '3 Chat',
    'Get in touch with vendors instantly': 'Get in touch with vendors instantly',
    '4 Book': '4 Book',
    'Confirm your booking with ease': 'Confirm your booking with ease',
    '5 Pay': '5 Pay',
    'Secure & flexible payment options': 'Secure & flexible payment options',
    '6 Celebrate': '6 Celebrate',
    'Enjoy your special moments': 'Enjoy your special moments',
    'Ready to Plan Your Dream Event?': 'Ready to Plan Your Dream Event?',
    'Join thousands of happy customers who trust PlanZoo for their special moments.':
      'Join thousands of happy customers who trust PlanZoo for their special moments.',
    'Big Dreams': 'Big Dreams',
    'Beautiful Events': 'Beautiful Events',
    'PlanZoo ♡': 'PlanZoo ♡',

    // Filters & Modals
    'Filter Vendors': 'Filter Vendors',
    'Filters': 'Filters',
    'Price Range': 'Price Range',
    'Rating': 'Rating',
    'Sort By': 'Sort By',
    'All Categories': 'All Categories',
    'All Cities': 'All Cities',
    'Enter 6-digit Pincode': 'Enter 6-digit Pincode',
    'Use Current Location': 'Use Current Location',
    'Detecting your location...': 'Detecting your location...',
    'Popular Event Hubs:': 'Popular Event Hubs:',
    'Apply': 'Apply',
  },

  HI: {
    // Navbar & Header
    'Change Language': 'भाषा बदलें',
    'Deliver to': 'डिलीवर करें',
    'Select delivery location': 'डिलीवरी स्थान चुनें',
    'Select Delivery Location': 'डिलीवरी स्थान चुनें',
    'Search for venues, caterers, photographers, decorators...': 'वेन्यू, कैटरर्स, फोटोग्राफर्स, डेकोरेटर्स खोजें...',
    'Login': 'लॉग इन',
    'Sign In': 'साइन इन',
    'Sign in': 'साइन इन',
    'Hello, Sign in': 'नमस्ते, साइन इन करें',
    'Account Center': 'खाता केंद्र',
    'Account holder': 'खाता धारक',
    'Active': 'सक्रिय',
    'Switch to profile': 'प्रोफ़ाइल बदलें',
    'Add profile': 'प्रोफ़ाइल जोड़ें',
    'Add Profile': 'प्रोफ़ाइल जोड़ें',
    'Profile Name': 'प्रोफ़ाइल नाम',
    'Cancel': 'रद्द करें',
    'Creating...': 'बनाया जा रहा है...',
    'Manage Profiles': 'प्रोफ़ाइल प्रबंधित करें',
    'My Profile': 'मेरी प्रोफाइल',
    'My Bookings': 'मेरी बुकिंग',
    'My Booking': 'मेरी बुकिंग',
    'My Dashboard': 'मेरा डैशबोर्ड',
    'Saved Vendors': 'सहेजे गए विक्रेता',
    'Settings': 'सेटिंग्स',
    'Logout': 'लॉग आउट',
    'Sign Out': 'लॉग आउट',
    'More': 'अधिक',
    'Cart': 'कार्ट',
    'Plan Event': 'इवेंट प्लान करें',
    'Plan My Event': 'मेरा इवेंट प्लान करें',
    'Become a Vendor': 'विक्रेता बनें',
    'Vendor Hub': 'विक्रेता हब',
    'Help': 'सहायता',
    'Help & Support': 'मदद और सहायता',
    '24/7 Support': '24/7 सहायता',
    'New customer?': 'नए ग्राहक?',
    'Start here.': 'यहाँ से शुरू करें।',
    'Home': 'होम',
    'Explore': 'एक्सप्लोर',
    'Bookings': 'बुकिंग',
    'Messages': 'संदेश',
    'Profile': 'प्रोफाइल',

    // Category Nav Strip & Categories
    'Venues': 'वेन्यू (स्थान)',
    'Food & Catering': 'कैटरिंग और भोजन',
    'Catering': 'कैटरिंग',
    'Photography': 'फोटोग्राफी',
    'Decoration': 'डेकोरेशन',
    'Entertainment': 'मनोरंजन',
    'Beauty & Fashion': 'ब्यूटी और मेकअप',
    'Beauty & Hair': 'ब्यूटी और मेकअप',
    'Planners': 'इवेंट प्लानर्स',
    'Cakes': 'केक',
    'Invitations': 'निमंत्रण पत्र',
    'Gifts & Favors': 'उपहार और फेवर',
    'Mehendi': 'मेहंदी',
    'Bridal Wear': 'दुल्हन पोशाक',
    'Luxury Cars': 'लक्ज़री कारें',
    '8 subcategories': '8 उपश्रेणियाँ',
    '7 subcategories': '7 उपश्रेणियाँ',
    '6 subcategories': '6 उपश्रेणियाँ',
    '5 subcategories': '5 उपश्रेणियाँ',
    '4 subcategories': '4 उपश्रेणियाँ',
    'subcategories': 'उपश्रेणियाँ',
    'subcategory': 'उपश्रेणी',

    // Hero & Search Form
    'Everything You Need to': 'सब कुछ जो आपको चाहिए',
    'Celebrate,': 'जश्न मनाने के लिए,',
    'All in One Place.': 'सब एक ही स्थान पर।',
    'What are you planning?': 'आप क्या प्लान कर रहे हैं?',
    'e.g. Wedding, Birthday, Corporate...': 'उदा. शादी, जन्मदिन, कॉर्पोरेट...',
    'Wedding, Birthday, Corporate...': 'शादी, जन्मदिन, कॉर्पोरेट...',
    'Wedding': 'विवाह (शादी)',
    'Reception': 'रिसेप्शन',
    'Engagement': 'सगाई',
    'Birthday': 'जन्मदिन',
    'Corporate': 'कॉर्पोरेट इवेंट',
    'Anniversary': 'सालगिरह',
    'Location / City': 'स्थान / शहर',
    'Location': 'स्थान',
    'Enter city or area': 'शहर या क्षेत्र दर्ज करें',
    'Event Date': 'इवेंट की तारीख',
    'Date': 'तारीख',
    'Select date': 'तारीख चुनें',
    'Guests': 'अतिथि',
    'No. of guests': 'अतिथियों की संख्या',
    'Budget': 'बजट',
    'Select budget': 'बजट चुनें',
    'Search': 'खोजें',
    'Search Vendors': 'विक्रेता खोजें',

    // Showcase & Promo Cards
    'Find Exactly What You Need': 'अपनी जरूरत के अनुसार सटीक खोजें',
    'View All Categories': 'सभी श्रेणियां देखें',
    'Make Your': 'बनाएं अपने',
    'Event Unforgettable': 'इवेंट को यादगार',
    'Make Your Event Unforgettable': 'अपने इवेंट को यादगार बनाएं',
    'Premium vendors • Trusted reviews': 'प्रीमियम विक्रेता • विश्वसनीय समीक्षाएं',
    'Best prices • 24/7 support': 'सर्वोत्तम मूल्य • 24/7 सहायता',
    'Best prices': 'सर्वोत्तम मूल्य',
    'Plan Your Event': 'अपना इवेंट प्लान करें',

    // Vendors Carousel & Cards
    'Main Service': 'मुख्य सेवा',
    'Top Rated Vendors Near You': 'आपके आस-पास टॉप रेटेड विक्रेता',
    'Explore Top Rated Vendors': 'टॉप रेटेड विक्रेता खोजें',
    'Explore Top Rated Vendors Near You': 'आपके आस-पास के टॉप रेटेड विक्रेता खोजें',
    'View All Vendors': 'सभी विक्रेता देखें',
    'Explore All Vendors': 'सभी विक्रेता खोजें',
    'reviews': 'समीक्षाएं',
    'review': 'समीक्षा',
    'Available': 'उपलब्ध',
    'Starts at': 'शुरुआती कीमत',
    'Book Now': 'अभी बुक करें',
    'Book': 'बुक करें',
    'View Details': 'विवरण देखें',
    'Details': 'विवरण',
    'Verified Partner': 'सत्यापित पार्टनर',
    'Verified': 'सत्यापित',
    'onwards': 'से शुरू',
    'per plate': 'प्रति प्लेट',
    'per day': 'प्रति दिन',
    'per event': 'प्रति कार्यक्रम',

    // Promotional Banner
    'Special Offer': 'विशेष ऑफर',
    'Plan Bigger, Save More!': 'बड़ा प्लान करें, ज्यादा बचत करें!',
    'Get up to 20% off on selected vendors and services. Limited time offer!':
      'चयनित विक्रेताओं और सेवाओं पर 20% तक की छूट प्राप्त करें। सीमित समय का ऑफर!',
    'Explore Offers': 'ऑफर देखें',
    'Wedding Packages': 'वेडिंग पैकेज',
    'Birthday Celebrations': 'जन्मदिन समारोह',
    'Corporate Events': 'कॉर्पोरेट इवेंट्स',
    'Festive Events': 'त्योहारी कार्यक्रम',
    'Celebrate Life ♡': 'जीवन का जश्न मनाएं ♡',
    'Celebrate': 'जश्न मनाएं',
    'Life ♡': 'जीवन ♡',

    // How It Works & Bottom CTA
    'How It Works': 'यह कैसे काम करता है',
    'Your Event Journey, Simplified': 'आपकी इवेंट यात्रा, अब और भी आसान',
    'Plan your perfect event in just a few simple steps.':
      'बस कुछ सरल चरणों में अपने सही इवेंट की योजना बनाएं।',
    'View All Steps': 'सभी चरण देखें',
    '1 Discover': '1 खोजें',
    'Explore trusted vendors and services': 'विश्वसनीय विक्रेताओं और सेवाओं को खोजें',
    '2 Plan': '2 योजना बनाएं',
    'Compare options and create your event': 'विकल्पों की तुलना करें और अपना इवेंट बनाएं',
    '3 Chat': '3 चैट करें',
    'Get in touch with vendors instantly': 'विक्रेताओं से तुरंत संपर्क करें',
    '4 Book': '4 बुक करें',
    'Confirm your booking with ease': 'आसानी से अपनी बुकिंग पक्की करें',
    '5 Pay': '5 भुगतान करें',
    'Secure & flexible payment options': 'सुरक्षित और लचीले भुगतान विकल्प',
    '6 Celebrate': '6 जश्न मनाएं',
    'Enjoy your special moments': 'अपने खास पलों का आनंद लें',
    'Ready to Plan Your Dream Event?': 'अपने सपनों का इवेंट प्लान करने के लिए तैयार हैं?',
    'Join thousands of happy customers who trust PlanZoo for their special moments.':
      'हजारों खुशहाल ग्राहकों से जुड़ें जो अपने खास पलों के लिए PlanZoo पर भरोसा करते हैं।',
    'Big Dreams': 'बड़े सपने',
    'Beautiful Events': 'खूबसूरत इवेंट्स',
    'PlanZoo ♡': 'PlanZoo ♡',

    // Filters & Modals
    'Filter Vendors': 'फ़िल्टर करें',
    'Filters': 'फ़िल्टर',
    'Price Range': 'मूल्य सीमा',
    'Rating': 'रेटिंग',
    'Sort By': 'क्रमबद्ध करें',
    'All Categories': 'सभी श्रेणियां',
    'All Cities': 'सभी शहर',
    'Enter 6-digit Pincode': '6 अंकों का पिनकोड दर्ज करें',
    'Use Current Location': 'वर्तमान स्थान का उपयोग करें',
    'Detecting your location...': 'आपका स्थान पता लगाया जा रहा है...',
    'Popular Event Hubs:': 'लोकप्रिय इवेंट हब:',
    'Apply': 'लागू करें',
  },

  TA: {
    // Navbar & Header
    'Change Language': 'மொழியை மாற்றவும்',
    'Deliver to': 'டெலிவரி இடம்',
    'Select delivery location': 'டெலிவரி இடத்தை தேர்ந்தெடுக்கவும்',
    'Select Delivery Location': 'டெலிவரி இடத்தை தேர்ந்தெடுக்கவும்',
    'Search for venues, caterers, photographers, decorators...': 'இடங்கள், கேட்டரிங், புகைப்படக்காரர்கள், அலங்கரிப்பாளர்கள் தேடுங்கள்...',
    'Login': 'உள்நுழைக',
    'Sign In': 'உள்நுழை',
    'Sign in': 'உள்நுழை',
    'Hello, Sign in': 'வணக்கம், உள்நுழைக',
    'Account Center': 'கணக்கு மையம்',
    'Account holder': 'கணக்கு வைத்திருப்பவர்',
    'Active': 'செயலில்',
    'Switch to profile': 'சுயவிவரத்திற்கு மாறவும்',
    'Add profile': 'சுயவிவரத்தைச் சேர்க்கவும்',
    'Add Profile': 'சுயவிவரத்தைச் சேர்க்கவும்',
    'Profile Name': 'சுயவிவரப் பெயர்',
    'Cancel': 'ரத்து செய்',
    'Creating...': 'உருவாக்குகிறது...',
    'Manage Profiles': 'சுயவிவரங்களை நிர்வகிக்கவும்',
    'My Profile': 'எனது சுயவிவரம்',
    'My Bookings': 'எனது முன்பதிவுகள்',
    'My Booking': 'எனது முன்பதிவு',
    'My Dashboard': 'எனது டாஷ்போர்டு',
    'Saved Vendors': 'சேமிக்கப்பட்ட விற்பனையாளர்கள்',
    'Settings': 'அமைப்புகள்',
    'Logout': 'வெளியேறு',
    'Sign Out': 'வெளியேறு',
    'More': 'மேலும்',
    'Cart': 'கார்ட்',
    'Plan Event': 'நிகழ்வைத் திட்டமிடுங்கள்',
    'Plan My Event': 'எனது நிகழ்வைத் திட்டமிடுங்கள்',
    'Become a Vendor': 'விற்பனையாளராகுங்கள்',
    'Vendor Hub': 'விற்பனையாளர் மையம்',
    'Help': 'உதவி',
    'Help & Support': 'உதவி மற்றும் ஆதரவு',
    '24/7 Support': '24/7 ஆதரவு',
    'New customer?': 'புதிய வாடிக்கையாளரா?',
    'Start here.': 'இங்கே தொடங்குங்கள்.',
    'Home': 'முகப்பு',
    'Explore': 'ஆராயுங்கள்',
    'Bookings': 'முன்பதிவுகள்',
    'Messages': 'செய்திகள்',
    'Profile': 'சுயவிவரம்',

    // Category Nav Strip & Categories
    'Venues': 'திருமண மண்டபங்கள்',
    'Food & Catering': 'உணவு & கேட்டரிங்',
    'Catering': 'கேட்டரிங்',
    'Photography': 'புகைப்படம்',
    'Decoration': 'அலங்காரம்',
    'Entertainment': 'பொழுதுபோக்கு',
    'Beauty & Fashion': 'அழகு & சிகை அலங்காரம்',
    'Beauty & Hair': 'அழகு & சிகை அலங்காரம்',
    'Planners': 'நிகழ்வு திட்டமிடுபவர்கள்',
    'Cakes': 'கேக்குகள்',
    'Invitations': 'அழைப்பிதழ்கள்',
    'Gifts & Favors': 'பரிசுகள்',
    'Mehendi': 'மருதாணி',
    'Bridal Wear': 'மணப்பெண் ஆடைகள்',
    'Luxury Cars': 'சொகுசு கார்கள்',
    '8 subcategories': '8 துணைப்பிரிவுகள்',
    '7 subcategories': '7 துணைப்பிரிவுகள்',
    '6 subcategories': '6 துணைப்பிரிவுகள்',
    '5 subcategories': '5 துணைப்பிரிவுகள்',
    '4 subcategories': '4 துணைப்பிரிவுகள்',
    'subcategories': 'துணைப்பிரிவுகள்',
    'subcategory': 'துணைப்பிரிவு',

    // Hero & Search Form
    'Everything You Need to': 'உங்களுக்கு தேவையான அனைத்தும்',
    'Celebrate,': 'கொண்டாட,',
    'All in One Place.': 'அனைத்தும் ஒரே இடத்தில்.',
    'What are you planning?': 'நீங்கள் என்ன திட்டமிடுகிறீர்கள்?',
    'e.g. Wedding, Birthday, Corporate...': 'உதா. திருமணம், பிறந்தநாள், கார்ப்பரேட்...',
    'Wedding, Birthday, Corporate...': 'திருமணம், பிறந்தநாள், கார்ப்பரேட்...',
    'Wedding': 'திருமணம்',
    'Reception': 'வரவேற்பு',
    'Engagement': 'நிச்சயதார்த்தம்',
    'Birthday': 'பிறந்தநாள்',
    'Corporate': 'கார்ப்பரேட் நிகழ்வு',
    'Anniversary': 'ஆண்டுவிழா',
    'Location / City': 'இடம் / நகரம்',
    'Location': 'இடம்',
    'Enter city or area': 'நகரம் அல்லது பகுதியை உள்ளிடவும்',
    'Event Date': 'நிகழ்வு தேதி',
    'Date': 'தேதி',
    'Select date': 'தேதியைத் தேர்ந்தெடுக்கவும்',
    'Guests': 'விருந்தினர்கள்',
    'No. of guests': 'விருந்தினர்களின் எண்ணிக்கை',
    'Budget': 'பட்ஜெட்',
    'Select budget': 'பட்ஜெட்டைத் தேர்ந்தெடுக்கவும்',
    'Search': 'தேடு',
    'Search Vendors': 'விற்பனையாளர்களைத் தேடுங்கள்',

    // Showcase & Promo Cards
    'Find Exactly What You Need': 'உங்களுக்குத் தேவையானதை சரியாகக் கண்டறியவும்',
    'View All Categories': 'அனைத்து வகைகளையும் காண்க',
    'Make Your': 'உங்கள் நிகழ்வை',
    'Event Unforgettable': 'மறக்க முடியாததாக மாற்றவும்',
    'Make Your Event Unforgettable': 'உங்கள் நிகழ்வை மறக்க முடியாததாக மாற்றவும்',
    'Premium vendors • Trusted reviews': 'பிரீமியம் விற்பனையாளர்கள் • நம்பகமான மதிப்புரைகள்',
    'Best prices • 24/7 support': 'சிறந்த விலைகள் • 24/7 ஆதரவு',
    'Best prices': 'சிறந்த விலைகள்',
    'Plan Your Event': 'உங்கள் நிகழ்வைத் திட்டமிடுங்கள்',

    // Vendors Carousel & Cards
    'Main Service': 'முக்கிய சேவை',
    'Top Rated Vendors Near You': 'உங்களுக்கு அருகிலுள்ள சிறந்த விற்பனையாளர்கள்',
    'Explore Top Rated Vendors': 'சிறந்த விற்பனையாளர்களை ஆராயுங்கள்',
    'View All Vendors': 'அனைத்து விற்பனையாளர்களையும் காண்க',
    'Explore All Vendors': 'அனைத்து விற்பனையாளர்களையும் ஆராயுங்கள்',
    'reviews': 'மதிப்புரைகள்',
    'review': 'மதிப்புரை',
    'Available': 'கிடைக்கிறது',
    'Starts at': 'தொடங்கும் விலை',
    'Book Now': 'இப்போது முன்பதிவு செய்',
    'Book': 'முன்பதிவு செய்',
    'View Details': 'விவரங்களைக் காண்க',
    'Details': 'விவரங்கள்',
    'Verified Partner': 'சரிபார்க்கப்பட்ட கூட்டாளர்',
    'Verified': 'சரிபார்க்கப்பட்டது',
    'onwards': 'முதல்',
    'per plate': 'தட்டு ஒன்றுக்கு',
    'per day': 'ஒரு நாளைக்கு',
    'per event': 'நிகழ்வுக்கு',

    // Promotional Banner
    'Special Offer': 'சிறப்பு சலுகை',
    'Plan Bigger, Save More!': 'பெரிதாகத் திட்டமிடுங்கள், அதிகம் சேமிக்கவும்!',
    'Get up to 20% off on selected vendors and services. Limited time offer!':
      'தேர்ந்தெடுக்கப்பட்ட விற்பனையாளர்கள் மற்றும் சேவைகளில் 20% வரை தள்ளுபடி பெறுங்கள். குறிப்பிட்ட கால சலுகை!',
    'Explore Offers': 'சலுகைகளை ஆராயுங்கள்',
    'Wedding Packages': 'திருமண பேக்கேஜ்கள்',
    'Birthday Celebrations': 'பிறந்தநாள் கொண்டாட்டங்கள்',
    'Corporate Events': 'கார்ப்பரேட் நிகழ்வுகள்',
    'Festive Events': 'திருவிழா நிகழ்வுகள்',
    'Celebrate Life ♡': 'வாழ்க்கையைக் கொண்டாடுங்கள் ♡',
    'Celebrate': 'கொண்டாடுங்கள்',
    'Life ♡': 'வாழ்க்கை ♡',

    // How It Works & Bottom CTA
    'How It Works': 'இது எவ்வாறு செயல்படுகிறது',
    'Your Event Journey, Simplified': 'உங்கள் நிகழ்வுப் பயணம், எளிமையாக்கப்பட்டது',
    'Plan your perfect event in just a few simple steps.':
      'சில எளிய படிகளில் உங்கள் சரியான நிகழ்வைத் திட்டமிடுங்கள்.',
    'View All Steps': 'அனைத்து படிகளையும் காண்க',
    '1 Discover': '1 கண்டறியவும்',
    'Explore trusted vendors and services': 'நம்பகமான விற்பனையாளர்கள் மற்றும் சேவைகளை ஆராயுங்கள்',
    '2 Plan': '2 திட்டமிடுங்கள்',
    'Compare options and create your event': 'விருப்பங்களை ஒப்பிட்டு உங்கள் நிகழ்வை உருவாக்கவும்',
    '3 Chat': '3 உரையாடுங்கள்',
    'Get in touch with vendors instantly': 'விற்பனையாளர்களை உடனடியாக தொடர்பு கொள்ளுங்கள்',
    '4 Book': '4 முன்பதிவு செய்யுங்கள்',
    'Confirm your booking with ease': 'உங்கள் முன்பதிவை எளிதாக உறுதிப்படுத்தவும்',
    '5 Pay': '5 பணம் செலுத்துங்கள்',
    'Secure & flexible payment options': 'பாதுகாப்பான மற்றும் நெகிழ்வான கட்டண முறைகள்',
    '6 Celebrate': '6 கொண்டாடுங்கள்',
    'Enjoy your special moments': 'உங்கள் சிறப்பு தருணங்களை அனுபவிக்கவும்',
    'Ready to Plan Your Dream Event?': 'உங்கள் கனவு நிகழ்வைத் திட்டமிட தயாரா?',
    'Join thousands of happy customers who trust PlanZoo for their special moments.':
      'தங்களின் சிறப்பு தருணங்களுக்காக PlanZoo-வை நம்பும் ஆயிரக்கணக்கான வாடிக்கையாளர்களுடன் இணையுங்கள்.',
    'Big Dreams': 'பெரிய கனவுகள்',
    'Beautiful Events': 'அழகான நிகழ்வுகள்',
    'PlanZoo ♡': 'PlanZoo ♡',

    // Filters & Modals
    'Filter Vendors': 'வடிகட்டிகள்',
    'Filters': 'வடிகட்டிகள்',
    'Price Range': 'விலை வரம்பு',
    'Rating': 'மதிப்பீடு',
    'Sort By': 'வரிசைப்படுத்து',
    'All Categories': 'அனைத்து வகைகளும்',
    'All Cities': 'அனைத்து நகரங்களும்',
    'Enter 6-digit Pincode': '6 இலக்க அஞ்சல் குறியீட்டை உள்ளிடவும்',
    'Use Current Location': 'தற்போதைய இடத்தைப் பயன்படுத்தவும்',
    'Detecting your location...': 'உங்கள் இருப்பிடத்தைக் கண்டறிகிறது...',
    'Popular Event Hubs:': 'பிரபலமான நிகழ்வு மையங்கள்:',
    'Apply': 'பயன்படுத்து',
  },

  TE: {
    // Navbar & Header
    'Change Language': 'భాషను మార్చండి',
    'Deliver to': 'డెలివరీ స్థానం',
    'Select delivery location': 'డెలివరీ స్థానాన్ని ఎంచుకోండి',
    'Select Delivery Location': 'డెలివరీ స్థానాన్ని ఎంచుకోండి',
    'Search for venues, caterers, photographers, decorators...': 'వేదికలు, క్యాటరర్లు, ఫోటోగ్రాఫర్లు, డెకరేటర్ల కోసం వెతకండి...',
    'Login': 'లాగిన్',
    'Sign In': 'సైన్ ఇన్',
    'Sign in': 'సైన్ ఇన్',
    'Hello, Sign in': 'నమస్కారం, సైన్ ఇన్ చేయండి',
    'Account Center': 'ఖాతా కేంద్రం',
    'Account holder': 'ఖాతాదారుడు',
    'Active': 'యాక్టివ్',
    'Switch to profile': 'ప్రొఫైల్‌కు మారండి',
    'Add profile': 'ప్రొఫైల్ జోడించండి',
    'Add Profile': 'ప్రొఫైల్ జోడించండి',
    'Profile Name': 'ప్రొఫైల్ పేరు',
    'Cancel': 'రద్దు చేయి',
    'Creating...': 'సృష్టిస్తోంది...',
    'Manage Profiles': 'ప్రొఫైల్‌లను నిర్వహించండి',
    'My Profile': 'నా ప్రొఫైల్',
    'My Bookings': 'నా బుకింగ్‌లు',
    'My Booking': 'నా బుకింగ్',
    'My Dashboard': 'నా డ్యాష్‌బోర్డ్',
    'Saved Vendors': 'సేవ్ చేసిన విక్రేతలు',
    'Settings': 'సెట్టింగ్‌లు',
    'Logout': 'లాగ్ అవుట్',
    'Sign Out': 'లాగ్ అవుట్',
    'More': 'మరిన్ని',
    'Cart': 'కార్ట్',
    'Plan Event': 'ఈవెంట్‌ను ప్లాన్ చేయండి',
    'Plan My Event': 'నా ఈవెంట్‌ను ప్లాన్ చేయండి',
    'Become a Vendor': 'విక్రేతగా అవ్వండి',
    'Vendor Hub': 'విక్రేత హబ్',
    'Help': 'సహాయం',
    'Help & Support': 'సహాయం & మద్దతు',
    '24/7 Support': '24/7 మద్దతు',
    'New customer?': 'కొత్త కస్టమర్?',
    'Start here.': 'ఇక్కడ ప్రారంభించండి.',
    'Home': 'హోమ్',
    'Explore': 'అన్వేషించండి',
    'Bookings': 'బుకింగ్‌లు',
    'Messages': 'సందేశాలు',
    'Profile': 'ప్రొఫైల్',

    // Category Nav Strip & Categories
    'Venues': 'వేదికలు',
    'Food & Catering': 'ఫుడ్ & క్యాటరింగ్',
    'Catering': 'క్యాటరింగ్',
    'Photography': 'ఫోటోగ్రఫీ',
    'Decoration': 'డెకరేషన్',
    'Entertainment': 'వినోదం',
    'Beauty & Fashion': 'బ్యూటీ & ఫ్యాషన్',
    'Beauty & Hair': 'బ్యూటీ & హెయిర్',
    'Planners': 'ఈవెంట్ ప్లానర్లు',
    'Cakes': 'కేకులు',
    'Invitations': 'ఆహ్వానాలు',
    'Gifts & Favors': 'బహుమతులు',
    'Mehendi': 'మెహందీ',
    'Bridal Wear': 'బ్రైడల్ వేర్',
    'Luxury Cars': 'లగ్జరీ కార్లు',
    '8 subcategories': '8 ఉపవర్గాలు',
    '7 subcategories': '7 ఉపవర్గాలు',
    '6 subcategories': '6 ఉపవర్గాలు',
    '5 subcategories': '5 ఉపవర్గాలు',
    '4 subcategories': '4 ఉపవర్గాలు',
    'subcategories': 'ఉపవర్గాలు',
    'subcategory': 'ఉపవర్గం',

    // Hero & Search Form
    'Everything You Need to': 'మీకు కావలసిన ప్రతిదీ',
    'Celebrate,': 'వేడుక చేసుకోండి,',
    'All in One Place.': 'అన్నీ ఒకే చోట.',
    'What are you planning?': 'మీరు ఏమి ప్లాన్ చేస్తున్నారు?',
    'e.g. Wedding, Birthday, Corporate...': 'ఉదా. పెళ్లి, పుట్టినరోజు, కార్పొరేట్...',
    'Wedding, Birthday, Corporate...': 'పెళ్లి, పుట్టినరోజు, కార్పొరేట్...',
    'Wedding': 'వివాహం (పెళ్లి)',
    'Reception': 'రిసెప్షన్',
    'Engagement': 'నిశ్చితార్థం',
    'Birthday': 'పుట్టినరోజు',
    'Corporate': 'కార్పొరేట్ ఈవెంట్',
    'Anniversary': 'వార్షికోత్సవం',
    'Location / City': 'స్థానం / నగరం',
    'Location': 'స్థానం',
    'Enter city or area': 'నగరం లేదా ప్రాంతాన్ని నమోదు చేయండి',
    'Event Date': 'ఈవెంట్ తేదీ',
    'Date': 'తేదీ',
    'Select date': 'తేదీని ఎంచుకోండి',
    'Guests': 'అతిథులు',
    'No. of guests': 'అతిథుల సంఖ్య',
    'Budget': 'బడ్జెట్',
    'Select budget': 'బడ్జెట్‌ను ఎంచుకోండి',
    'Search': 'శోధించండి',
    'Search Vendors': 'విక్రేతలను వెతకండి',

    // Showcase & Promo Cards
    'Find Exactly What You Need': 'మీకు అవసరమైనదాన్ని ఖచ్చితంగా కనుగొనండి',
    'View All Categories': 'అన్ని వర్గాలను చూడండి',
    'Make Your': 'మీ ఈవెంట్‌ను',
    'Event Unforgettable': 'మరిచిపోలేనిదిగా చేయండి',
    'Make Your Event Unforgettable': 'మీ ఈవెంట్‌ను మరిచిపోలేనిదిగా చేయండి',
    'Premium vendors • Trusted reviews': 'ప్రీమియం విక్రేతలు • నమ్మకమైన సమీక్షలు',
    'Best prices • 24/7 support': 'ఉత్తమ ధరలు • 24/7 మద్దతు',
    'Best prices': 'ఉత్తమ ధరలు',
    'Plan Your Event': 'మీ ఈవెంట్‌ను ప్లాన్ చేయండి',

    // Vendors Carousel & Cards
    'Main Service': 'ప్రధాన సేవ',
    'Top Rated Vendors Near You': 'మీ దగ్గరలోని టాప్ రేటెడ్ విక్రేతలు',
    'Explore Top Rated Vendors': 'టాప్ రేటెడ్ విక్రేతలను అన్వేషించండి',
    'View All Vendors': 'అన్ని విక్రేతలను చూడండి',
    'Explore All Vendors': 'అన్ని విక్రేతలను అన్వేషించండి',
    'reviews': 'సమీక్షలు',
    'review': 'సమీక్ష',
    'Available': 'అందుబాటులో ఉంది',
    'Starts at': 'ప్రారంభ ధర',
    'Book Now': 'ఇప్పుడే బుక్ చేయండి',
    'Book': 'బుక్ చేయండి',
    'View Details': 'వివరాలు చూడండి',
    'Details': 'వివరాలు',
    'Verified Partner': 'ధృవీకరించబడిన భాగస్వామి',
    'Verified': 'ధృవీకరించబడింది',
    'onwards': 'నుండి',
    'per plate': 'ప్లేట్‌కి',
    'per day': 'రోజుకు',
    'per event': 'ఈవెంట్‌కు',

    // Promotional Banner
    'Special Offer': 'ప్రత్యేక ఆఫర్',
    'Plan Bigger, Save More!': 'పెద్దగా ప్లాన్ చేయండి, మరింత ఆదా చేయండి!',
    'Get up to 20% off on selected vendors and services. Limited time offer!':
      'ఎంపిక చేసిన విక్రేతలు మరియు సేవలపై 20% వరకు తగ్గింపు పొందండి. పరిమిత సమయ ఆఫర్!',
    'Explore Offers': 'ఆఫర్లను అన్వేషించండి',
    'Wedding Packages': 'వివాహ ప్యాకేజీలు',
    'Birthday Celebrations': 'పుట్టినరోజు వేడుకలు',
    'Corporate Events': 'కార్పొరేట్ ఈవెంట్‌లు',
    'Festive Events': 'పండుగ ఈవెంట్‌లు',
    'Celebrate Life ♡': 'జీవితాన్ని జరుపుకోండి ♡',
    'Celebrate': 'వేడుక చేసుకోండి',
    'Life ♡': 'జీవితం ♡',

    // How It Works & Bottom CTA
    'How It Works': 'ఇది ఎలా పనిచేస్తుంది',
    'Your Event Journey, Simplified': 'మీ ఈవెంట్ ప్రయాణం, మరింత సులభం',
    'Plan your perfect event in just a few simple steps.':
      'కొన్ని సాధారణ దశల్లో మీ ఖచ్చితమైన ఈవెంట్‌ను ప్లాన్ చేయండి.',
    'View All Steps': 'అన్ని దశలను చూడండి',
    '1 Discover': '1 కనుగొనండి',
    'Explore trusted vendors and services': 'విశ్వసనీయ విక్రేతలు మరియు సేవలను అన్వేషించండి',
    '2 Plan': '2 ప్లాన్ చేయండి',
    'Compare options and create your event': 'ఎంపికలను సరిపోల్చండి మరియు మీ ఈవెంట్‌ను సృష్టించండి',
    '3 Chat': '3 చాట్ చేయండి',
    'Get in touch with vendors instantly': 'విక్రేతలతో తక్షణమే మాట్లాడండి',
    '4 Book': '4 బుక్ చేయండి',
    'Confirm your booking with ease': 'మీ బుకింగ్‌ను సులభంగా నిర్ధారించండి',
    '5 Pay': '5 చెల్లించండి',
    'Secure & flexible payment options': 'సురక్షితమైన మరియు అనుకూలమైన చెల్లింపు ఎంపికలు',
    '6 Celebrate': '6 వేడుక చేసుకోండి',
    'Enjoy your special moments': 'మీ ప్రత్యేక క్షణాలను ఆస్వాదించండి',
    'Ready to Plan Your Dream Event?': 'మీ డ్రీమ్ ఈవెంట్‌ను ప్లాన్ చేయడానికి సిద్ధంగా ఉన్నారా?',
    'Join thousands of happy customers who trust PlanZoo for their special moments.':
      'తమ ప్రత్యేక క్షణాల కోసం PlanZooని విశ్వసించే వేలాది మంది కస్టమర్‌లతో చేరండి.',
    'Big Dreams': 'పెద్ద కలలు',
    'Beautiful Events': 'అందమైన ఈవెంట్‌లు',
    'PlanZoo ♡': 'PlanZoo ♡',

    // Filters & Modals
    'Filter Vendors': 'ఫిల్టర్లు',
    'Filters': 'ఫిల్టర్లు',
    'Price Range': 'ధర పరిధి',
    'Rating': 'రేటింగ్',
    'Sort By': 'క్రమబద్ధీకరించు',
    'All Categories': 'అన్ని వర్గాలు',
    'All Cities': 'అన్ని నగరాలు',
    'Enter 6-digit Pincode': '6-అంకెల పిన్‌కోడ్‌ను నమోదు చేయండి',
    'Use Current Location': 'ప్రస్తుత స్థానాన్ని ఉపయోగించండి',
    'Detecting your location...': 'మీ స్థానాన్ని గుర్తిస్తోంది...',
    'Popular Event Hubs:': 'ప్రసిద్ధ ఈవెంట్ హబ్‌లు:',
    'Apply': 'వర్తింపజేయి',
  },

  KN: {
    // Navbar & Header
    'Change Language': 'ಭಾಷೆಯನ್ನು ಬದಲಾಯಿಸಿ',
    'Deliver to': 'ಡೆಲಿವರಿ ಸ್ಥಳ',
    'Select delivery location': 'ವಿತರಣಾ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    'Select Delivery Location': 'ವಿತರಣಾ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    'Search for venues, caterers, photographers, decorators...': 'ಸ್ಥಳಗಳು, ಕ್ಯಾಟರರ್‌ಗಳು, ಛಾಯಾಗ್ರಾಹಕರು, ಅಲಂಕಾರಕಾರರನ್ನು ಹುಡುಕಿ...',
    'Login': 'ಲಾಗಿನ್',
    'Sign In': 'ಸೈನ್ ಇನ್',
    'Sign in': 'ಸೈನ್ ಇನ್',
    'Hello, Sign in': 'ನಮಸ್ಕಾರ, ಸೈನ್ ಇನ್ ಮಾಡಿ',
    'Account Center': 'ಖಾತೆ ಕೇಂದ್ರ',
    'Account holder': 'ಖಾತೆದಾರರು',
    'Active': 'ಸಕ್ರಿಯ',
    'Switch to profile': 'ಪ್ರೊಫೈಲ್‌ಗೆ ಬದಲಾಯಿಸಿ',
    'Add profile': 'ಪ್ರೊಫೈಲ್ ಸೇರಿಸಿ',
    'Add Profile': 'ಪ್ರೊಫೈಲ್ ಸೇರಿಸಿ',
    'Profile Name': 'ಪ್ರೊಫೈಲ್ ಹೆಸರು',
    'Cancel': 'ರದ್ದುಮಾಡಿ',
    'Creating...': 'ರಚಿಸಲಾಗುತ್ತಿದೆ...',
    'Manage Profiles': 'ಪ್ರೊಫೈಲ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ',
    'My Profile': 'ನನ್ನ ಪ್ರೊಫೈಲ್',
    'My Bookings': 'ನನ್ನ ಬುಕಿಂಗ್‌ಗಳು',
    'My Booking': 'ನನ್ನ ಬುಕಿಂಗ್',
    'My Dashboard': 'ನನ್ನ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    'Saved Vendors': 'ಉಳಿಸಿದ ಮಾರಾಟಗಾರರು',
    'Settings': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    'Logout': 'ಲಾಗ್ ಔಟ್',
    'Sign Out': 'ಲಾಗ್ ಔಟ್',
    'More': 'ಇನ್ನಷ್ಟು',
    'Cart': 'ಕಾರ್ಟ್',
    'Plan Event': 'ಕಾರ್ಯಕ್ರಮವನ್ನು ಯೋಜಿಸಿ',
    'Plan My Event': 'ನನ್ನ ಕಾರ್ಯಕ್ರಮವನ್ನು ಯೋಜಿಸಿ',
    'Become a Vendor': 'ಮಾರಾಟಗಾರರಾಗಿ',
    'Vendor Hub': 'ಮಾರಾಟಗಾರರ ಹಬ್',
    'Help': 'ಸಹಾಯ',
    'Help & Support': 'ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ',
    '24/7 Support': '24/7 ಬೆಂಬಲ',
    'New customer?': 'ಹೊಸ ಗ್ರಾಹಕರೇ?',
    'Start here.': 'ಇಲ್ಲಿ ಪ್ರಾರಂಭಿಸಿ.',
    'Home': 'ಮುಖಪುಟ',
    'Explore': 'ಅನ್ವೇಷಿಸಿ',
    'Bookings': 'ಬುಕಿಂಗ್‌ಗಳು',
    'Messages': 'ಸಂದೇಶಗಳು',
    'Profile': 'ಪ್ರೊಫೈಲ್',

    // Category Nav Strip & Categories
    'Venues': 'ಸ್ಥಳಗಳು',
    'Food & Catering': 'ಆಹಾರ & ಕ್ಯಾಟರಿಂಗ್',
    'Catering': 'ಕ್ಯಾಟರಿಂಗ್',
    'Photography': 'ಛಾಯಾಗ್ರಹಣ',
    'Decoration': 'ಅಲಂಕಾರ',
    'Entertainment': 'ಮನರಂಜನೆ',
    'Beauty & Fashion': 'ಸೌಂದರ್ಯ & ಫ್ಯಾಷನ್',
    'Beauty & Hair': 'ಸೌಂದರ್ಯ & ಕೇಶವಿನ್ಯಾಸ',
    'Planners': 'ಪ್ಲಾನರ್‌ಗಳು',
    'Cakes': 'ಕೇಕ್‌ಗಳು',
    'Invitations': 'ಆಹ್ವಾನ ಪತ್ರಿಕೆಗಳು',
    'Gifts & Favors': 'ಉಡುಗೊರೆಗಳು',
    'Mehendi': 'ಮೆಹಂದಿ',
    'Bridal Wear': 'ವಧುವಿನ ಉಡುಪು',
    'Luxury Cars': 'ಐಷಾರಾಮಿ ಕಾರುಗಳು',
    '8 subcategories': '8 ಉಪವರ್ಗಗಳು',
    '7 subcategories': '7 ಉಪವರ್ಗಗಳು',
    '6 subcategories': '6 ಉಪವರ್ಗಗಳು',
    '5 subcategories': '5 ಉಪವರ್ಗಗಳು',
    '4 subcategories': '4 ಉಪವರ್ಗಗಳು',
    'subcategories': 'ಉಪವರ್ಗಗಳು',
    'subcategory': 'ಉಪವರ್ಗ',

    // Hero & Search Form
    'Everything You Need to': 'ನಿಮಗೆ ಬೇಕಾಗಿರುವುದೆಲ್ಲವೂ',
    'Celebrate,': 'ಸಂಭ್ರಮಿಸಲು,',
    'All in One Place.': 'ಎಲ್ಲವೂ ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ.',
    'What are you planning?': 'ನೀವು ಏನನ್ನು ಯೋಜಿಸುತ್ತಿದ್ದೀರಿ?',
    'e.g. Wedding, Birthday, Corporate...': 'ಉದಾ. ಮದುವೆ, ಜನ್ಮದಿನ, ಕಾರ್ಪೊರೇಟ್...',
    'Wedding, Birthday, Corporate...': 'ಮದುವೆ, ಜನ್ಮದಿನ, ಕಾರ್ಪೊರೇಟ್...',
    'Wedding': 'ವಿವಾಹ (ಮದುವೆ)',
    'Reception': 'ರಿಸೆಪ್ಷನ್',
    'Engagement': 'ನಿಶ್ಚಿತಾರ್ಥ',
    'Birthday': 'ಜನ್ಮದಿನ',
    'Corporate': 'ಕಾರ್ಪೊರೇಟ್ ಇವೆಂಟ್',
    'Anniversary': 'ವಾರ್ಷಿಕೋತ್ಸವ',
    'Location / City': 'ಸ್ಥಳ / ನಗರ',
    'Location': 'ಸ್ಥಳ',
    'Enter city or area': 'ನಗರ ಅಥವಾ ಪ್ರದೇಶವನ್ನು ನಮೂದಿಸಿ',
    'Event Date': 'ದಿನಾಂಕ',
    'Date': 'ದಿನಾಂಕ',
    'Select date': 'ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    'Guests': 'ಅತಿಥಿಗಳು',
    'No. of guests': 'ಅತಿಥಿಗಳ ಸಂಖ್ಯೆ',
    'Budget': 'ಬಜೆಟ್',
    'Select budget': 'ಬಜೆಟ್ ಆಯ್ಕೆಮಾಡಿ',
    'Search': 'ಹುಡುಕಿ',
    'Search Vendors': 'ಮಾರಾಟಗಾರರನ್ನು ಹುಡುಕಿ',

    // Showcase & Promo Cards
    'Find Exactly What You Need': 'ನಿಮಗೆ ಬೇಕಾದುದನ್ನು ನಿಖರವಾಗಿ ಹುಡುಕಿ',
    'View All Categories': 'ಎಲ್ಲಾ ವರ್ಗಗಳನ್ನು ವೀಕ್ಷಿಸಿ',
    'Make Your': 'ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮವನ್ನು',
    'Event Unforgettable': 'ಮರೆಯಲಾಗದಂತೆ ಮಾಡಿ',
    'Make Your Event Unforgettable': 'ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮವನ್ನು ಮರೆಯಲಾಗದಂತೆ ಮಾಡಿ',
    'Premium vendors • Trusted reviews': 'ಪ್ರೀಮಿಯಂ ಮಾರಾಟಗಾರರು • ವಿಶ್ವಾಸಾರ್ಹ ವಿಮರ್ಶೆಗಳು',
    'Best prices • 24/7 support': 'ಉತ್ತಮ ಬೆಲೆಗಳು • 24/7 ಬೆಂಬಲ',
    'Best prices': 'ಉತ್ತಮ ಬೆಲೆಗಳು',
    'Plan Your Event': 'ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮವನ್ನು ಯೋಜಿಸಿ',

    // Vendors Carousel & Cards
    'Main Service': 'ಮುಖ್ಯ ಸೇವೆ',
    'Top Rated Vendors Near You': 'ನಿಮ್ಮ ಹತ್ತಿರವಿರುವ ಉನ್ನತ ದರ್ಜೆಯ ಮಾರಾಟಗಾರರು',
    'Explore Top Rated Vendors': 'ಟಾಪ್ ರೇಟೆಡ್ ಮಾರಾಟಗಾರರನ್ನು ಅನ್ವೇಷಿಸಿ',
    'View All Vendors': 'ಎಲ್ಲಾ ಮಾರಾಟಗಾರರನ್ನು ನೋಡಿ',
    'Explore All Vendors': 'ಎಲ್ಲಾ ಮಾರಾಟಗಾರರನ್ನು ಅನ್ವೇಷಿಸಿ',
    'reviews': 'ವಿಮರ್ಶೆಗಳು',
    'review': 'ವಿಮರ್ಶೆ',
    'Available': 'ಲಭ್ಯವಿದೆ',
    'Starts at': 'ಆರಂಭಿಕ ಬೆಲೆ',
    'Book Now': 'ಈಗಲೇ ಬುಕ್ ಮಾಡಿ',
    'Book': 'ಬುಕ್ ಮಾಡಿ',
    'View Details': 'ವಿವರಗಳನ್ನು ನೋಡಿ',
    'Details': 'ವಿವರಗಳು',
    'Verified Partner': 'ಪರಿಶೀಲಿಸಿದ ಪಾಲುದಾರ',
    'Verified': 'ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
    'onwards': 'ಇಂದ',
    'per plate': 'ಪ್ಲೇಟ್‌ಗೆ',
    'per day': 'ಪ್ರತಿ ದಿನಕ್ಕೆ',
    'per event': 'ಕಾರ್ಯಕ್ರಮಕ್ಕೆ',

    // Promotional Banner
    'Special Offer': 'ವಿಶೇಷ ಕೊಡುಗೆ',
    'Plan Bigger, Save More!': 'ದೊಡ್ಡದಾಗಿ ಯೋಜಿಸಿ, ಹೆಚ್ಚು ಉಳಿಸಿ!',
    'Get up to 20% off on selected vendors and services. Limited time offer!':
      'ಆಯ್ದ ಮಾರಾಟಗಾರರು ಮತ್ತು ಸೇವೆಗಳ ಮೇಲೆ 20% ವರೆಗೆ ರಿಯಾಯಿತಿ ಪಡೆಯಿರಿ. ಸೀಮಿತ ಅವಧಿಯ ಕೊಡುಗೆ!',
    'Explore Offers': 'ಕೊಡುಗೆಗಳನ್ನು ನೋಡಿ',
    'Wedding Packages': 'ಮದುವೆ ಪ್ಯಾಕೇಜ್‌ಗಳು',
    'Birthday Celebrations': 'ಜನ್ಮದಿನದ ಆಚರಣೆಗಳು',
    'Corporate Events': 'ಕಾರ್ಪೊರೇಟ್ ಕಾರ್ಯಕ್ರಮಗಳು',
    'Festive Events': 'ಹಬ್ಬದ ಕಾರ್ಯಕ್ರಮಗಳು',
    'Celebrate Life ♡': 'ಜೀವನವನ್ನು ಸಂಭ್ರಮಿಸಿ ♡',
    'Celebrate': 'ಸಂಭ್ರಮಿಸಿ',
    'Life ♡': 'ಜೀವನ ♡',

    // How It Works & Bottom CTA
    'How It Works': 'ಇದು ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ',
    'Your Event Journey, Simplified': 'ನಿಮ್ಮ ಈವೆಂಟ್ ಪ್ರಯಾಣ, ಸರಳವಾಗಿದೆ',
    'Plan your perfect event in just a few simple steps.':
      'ಕೆಲವೇ ಸರಳ ಹಂತಗಳಲ್ಲಿ ನಿಮ್ಮ ಪರಿಪೂರ್ಣ ಕಾರ್ಯಕ್ರಮವನ್ನು ಯೋಜಿಸಿ.',
    'View All Steps': 'ಎಲ್ಲಾ ಹಂತಗಳನ್ನು ವೀಕ್ಷಿಸಿ',
    '1 Discover': '1 ಅನ್ವೇಷಿಸಿ',
    'Explore trusted vendors and services': 'ವಿಶ್ವಾಸಾರ್ಹ ಮಾರಾಟಗಾರರು ಮತ್ತು ಸೇವೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ',
    '2 Plan': '2 ಯೋಜಿಸಿ',
    'Compare options and create your event': 'ಆಯ್ಕೆಗಳನ್ನು ಹೋಲಿಕೆ ಮಾಡಿ ಮತ್ತು ನಿಮ್ಮ ಈವೆಂಟ್ ರಚಿಸಿ',
    '3 Chat': '3 ಚಾಟ್ ಮಾಡಿ',
    'Get in touch with vendors instantly': 'ಮಾರಾಟಗಾರರೊಂದಿಗೆ ತಕ್ಷಣ ಸಂಪರ್ಕದಲ್ಲಿರಿ',
    '4 Book': '4 ಬುಕ್ ಮಾಡಿ',
    'Confirm your booking with ease': 'ನಿಮ್ಮ ಬುಕಿಂಗ್ ಅನ್ನು ಸುಲಭವಾಗಿ ದೃಢೀಕರಿಸಿ',
    '5 Pay': '5 ಪಾವತಿಸಿ',
    'Secure & flexible payment options': 'ಸುರಕ್ಷಿತ ಮತ್ತು ಹೊಂದಿಕೊಳ್ಳುವ ಪಾವತಿ ಆಯ್ಕೆಗಳು',
    '6 Celebrate': '6 ಸಂಭ್ರಮಿಸಿ',
    'Enjoy your special moments': 'ನಿಮ್ಮ ವಿಶೇಷ ಕ್ಷಣಗಳನ್ನು ಆನಂದಿಸಿ',
    'Ready to Plan Your Dream Event?': 'ನಿಮ್ಮ ಕನಸಿನ ಈವೆಂಟ್ ಯೋಜಿಸಲು ಸಿದ್ಧರಿದ್ದೀರಾ?',
    'Join thousands of happy customers who trust PlanZoo for their special moments.':
      'ತಮ್ಮ ವಿಶೇಷ ಕ್ಷಣಗಳಿಗಾಗಿ PlanZoo ಅನ್ನು ನಂಬುವ ಸಾವಿರಾರು ಗ್ರಾಹಕರೊಂದಿಗೆ ಸೇರಿ.',
    'Big Dreams': 'ದೊಡ್ಡ ಕನಸುಗಳು',
    'Beautiful Events': 'ಸುಂದರವಾದ ಕಾರ್ಯಕ್ರಮಗಳು',
    'PlanZoo ♡': 'PlanZoo ♡',

    // Filters & Modals
    'Filter Vendors': 'ಫಿಲ್ಟರ್‌ಗಳು',
    'Filters': 'ಫಿಲ್ಟರ್‌ಗಳು',
    'Price Range': 'ಬೆಲೆ ಶ್ರೇಣಿ',
    'Rating': 'ರೇಟಿಂಗ್',
    'Sort By': 'ವಿಂಗಡಿಸಿ',
    'All Categories': 'ಎಲ್ಲಾ ವರ್ಗಗಳು',
    'All Cities': 'ಎಲ್ಲಾ ನಗರಗಳು',
    'Enter 6-digit Pincode': '6-ಅಂಕಿಯ ಪಿನ್‌ಕೋಡ್ ನಮೂದಿಸಿ',
    'Use Current Location': 'ಪ್ರಸ್ತುತ ಸ್ಥಳ ಬಳಸಿ',
    'Detecting your location...': 'ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಪತ್ತೆಹಚ್ಚಲಾಗುತ್ತಿದೆ...',
    'Popular Event Hubs:': 'ಜನಪ್ರಿಯ ಈವೆಂಟ್ ಕೇಂದ್ರಗಳು:',
    'Apply': 'ಅನ್ವಯಿಸಿ',
  },

  ML: {
    // Navbar & Header
    'Change Language': 'ഭാഷ മാറ്റുക',
    'Deliver to': 'ഡെലിവറി ചെയ്യുക',
    'Select delivery location': 'ഡെലിവറി ലൊക്കേഷൻ തിരഞ്ഞെടുക്കുക',
    'Select Delivery Location': 'ഡെലിവറി ലൊക്കേഷൻ തിരഞ്ഞെടുക്കുക',
    'Search for venues, caterers, photographers, decorators...': 'വേദികൾ, കാറ്ററർമാർ, ഫോട്ടോഗ്രാഫർമാർ, ഡെക്കറേറ്റർമാർ തിരയുക...',
    'Login': 'ലോഗിൻ',
    'Sign In': 'സൈൻ ഇൻ',
    'Sign in': 'സൈൻ ഇൻ',
    'Hello, Sign in': 'നമസ്കാരം, സൈൻ ഇൻ ചെയ്യുക',
    'Account Center': 'അക്കൗണ്ട് സെന്റർ',
    'Account holder': 'അക്കൗണ്ട് ഉടമ',
    'Active': 'ആക്ടീവ്',
    'Switch to profile': 'പ്രൊഫൈലിലേക്ക് മാറുക',
    'Add profile': 'പ്രൊഫൈൽ ചേർക്കുക',
    'Add Profile': 'പ്രൊഫൈൽ ചേർക്കുക',
    'Profile Name': 'പ്രൊഫൈൽ പേര്',
    'Cancel': 'റദ്ദാക്കുക',
    'Creating...': 'സൃഷ്ടിക്കുന്നു...',
    'Manage Profiles': 'പ്രൊഫൈലുകൾ കൈകാര്യം ചെയ്യുക',
    'My Profile': 'എന്റെ പ്രൊഫൈൽ',
    'My Bookings': 'എന്റെ ബുക്കിംഗുകൾ',
    'My Booking': 'എന്റെ ബുക്കിംഗ്',
    'My Dashboard': 'എന്റെ ഡാഷ്‌ബോർഡ്',
    'Saved Vendors': 'സേവ് ചെയ്ത വെണ്ടർമാർ',
    'Settings': 'ക്രമീകരണങ്ങൾ',
    'Logout': 'ലോഗ് ഔട്ട്',
    'Sign Out': 'ലോഗ് ഔട്ട്',
    'More': 'കൂടുതൽ',
    'Cart': 'കാർട്ട്',
    'Plan Event': 'ഇവന്റ് പ്ലാൻ ചെയ്യുക',
    'Plan My Event': 'എന്റെ ഇവന്റ് പ്ലാൻ ചെയ്യുക',
    'Become a Vendor': 'ഒരു വെണ്ടർ ആകുക',
    'Vendor Hub': 'വെണ്ടർ ഹബ്ബ്',
    'Help': 'സഹായം',
    'Help & Support': 'സഹായവും പിന്തുണയും',
    '24/7 Support': '24/7 പിന്തുണ',
    'New customer?': 'പുതിയ ഉപഭോക്താവ്?',
    'Start here.': 'ഇവിടെ തുടങ്ങുക.',
    'Home': 'ഹോം',
    'Explore': 'പര്യവേക്ഷണം',
    'Bookings': 'ബുക്കിംഗുകൾ',
    'Messages': 'സന്ദേശങ്ങൾ',
    'Profile': 'പ്രൊഫൈൽ',

    // Category Nav Strip & Categories
    'Venues': 'വേദികൾ',
    'Food & Catering': 'ഭക്ഷണവും കാറ്ററിംഗും',
    'Catering': 'കാറ്ററിംഗ്',
    'Photography': 'ഫോട്ടോഗ്രാഫി',
    'Decoration': 'ഡെക്കറേഷൻ',
    'Entertainment': 'വിനോദം',
    'Beauty & Fashion': 'സൗന്ദര്യവും ഫാഷനും',
    'Beauty & Hair': 'സൗന്ദര്യവും മേക്കപ്പും',
    'Planners': 'പ്ലാനർമാർ',
    'Cakes': 'കേക്കുകൾ',
    'Invitations': 'ക്ഷണക്കത്തുകൾ',
    'Gifts & Favors': 'സമ്മാനങ്ങൾ',
    'Mehendi': 'മൈലാഞ്ചി',
    'Bridal Wear': 'വിവാഹ വസ്ത്രങ്ങൾ',
    'Luxury Cars': 'ആഡംബര കാറുകൾ',
    '8 subcategories': '8 ഉപവിഭാഗങ്ങൾ',
    '7 subcategories': '7 ഉപവിഭാഗങ്ങൾ',
    '6 subcategories': '6 ഉപവിഭാഗങ്ങൾ',
    '5 subcategories': '5 ഉപവിഭാഗങ്ങൾ',
    '4 subcategories': '4 ഉപവിഭാഗങ്ങൾ',
    'subcategories': 'ഉപവിഭാഗങ്ങൾ',
    'subcategory': 'ഉപവിഭാഗം',

    // Hero & Search Form
    'Everything You Need to': 'നിങ്ങൾക്ക് ആവശ്യമുള്ളതെല്ലാം',
    'Celebrate,': 'ആഘോഷിക്കാൻ,',
    'All in One Place.': 'എല്ലാം ഒരിടത്ത്.',
    'What are you planning?': 'നിങ്ങൾ എന്താണ് പ്ലാൻ ചെയ്യുന്നത്?',
    'e.g. Wedding, Birthday, Corporate...': 'ഉദാ. വിവാഹം, ജന്മദിനം, കോർപ്പറേറ്റ്...',
    'Wedding, Birthday, Corporate...': 'വിവാഹം, ജന്മദിനം, കോർപ്പറേറ്റ്...',
    'Wedding': 'വിവാഹം',
    'Reception': 'വിവാഹ സൽക്കാരം',
    'Engagement': 'വിവാഹനിശ്ചയം',
    'Birthday': 'ജന്മദിനം',
    'Corporate': 'കോർപ്പറേറ്റ് ഇവന്റ്',
    'Anniversary': 'വാർഷികം',
    'Location / City': 'സ്ഥലം / നഗരം',
    'Location': 'സ്ഥലം',
    'Enter city or area': 'നഗരമോ പ്രദേശമോ നൽകുക',
    'Event Date': 'ഇവന്റ് തീയതി',
    'Date': 'തീയതി',
    'Select date': 'തീയതി തിരഞ്ഞെടുക്കുക',
    'Guests': 'അതിഥികൾ',
    'No. of guests': 'അതിഥികളുടെ എണ്ണം',
    'Budget': 'ബജറ്റ്',
    'Select budget': 'ബജറ്റ് തിരഞ്ഞെടുക്കുക',
    'Search': 'തിരയുക',
    'Search Vendors': 'വെണ്ടർമാരെ തിരയുക',

    // Showcase & Promo Cards
    'Find Exactly What You Need': 'നിങ്ങൾക്ക് ആവശ്യമുള്ളത് കൃത്യമായി കണ്ടെത്തുക',
    'View All Categories': 'എല്ലാ വിഭാഗങ്ങളും കാണുക',
    'Make Your': 'നിങ്ങളുടെ ഇവന്റ്',
    'Event Unforgettable': 'അവിസ്മരണീയമാക്കുക',
    'Make Your Event Unforgettable': 'നിങ്ങളുടെ ഇവന്റ് അവിസ്മരണീയമാക്കുക',
    'Premium vendors • Trusted reviews': 'പ്രീമിയം വെണ്ടർമാർ • വിശ്വസനീയമായ അവലോകനങ്ങൾ',
    'Best prices • 24/7 support': 'മികച്ച നിരക്കുകൾ • 24/7 പിന്തുണ',
    'Best prices': 'മികച്ച നിരക്കുകൾ',
    'Plan Your Event': 'നിങ്ങളുടെ ഇവന്റ് പ്ലാൻ ചെയ്യുക',

    // Vendors Carousel & Cards
    'Main Service': 'പ്രധാന സേവനം',
    'Top Rated Vendors Near You': 'നിങ്ങളുടെ അടുത്തുള്ള മികച്ച വെണ്ടർമാർ',
    'Explore Top Rated Vendors': 'മികച്ച വെണ്ടർമാരെ കണ്ടെത്തുക',
    'View All Vendors': 'എല്ലാ വെണ്ടർമാരെയും കാണുക',
    'Explore All Vendors': 'എല്ലാ വെണ്ടർമാരെയും കണ്ടെത്തുക',
    'reviews': 'അവലോകനങ്ങൾ',
    'review': 'അവലോകനം',
    'Available': 'ലഭ്യമാണ്',
    'Starts at': 'ആരംഭിക്കുന്നത്',
    'Book Now': 'ഇപ്പോൾ ബുക്ക് ചെയ്യുക',
    'Book': 'ബുക്ക് ചെയ്യുക',
    'View Details': 'വിവരങ്ങൾ കാണുക',
    'Details': 'വിവരങ്ങൾ',
    'Verified Partner': 'സ്ഥിരീകരിച്ച പങ്കാളി',
    'Verified': 'പരിശോധിച്ചു',
    'onwards': 'മുതൽ',
    'per plate': 'പ്ലേറ്റിന്',
    'per day': 'ദിവസത്തിന്',
    'per event': 'ഇവന്റിന്',

    // Promotional Banner
    'Special Offer': 'പ്രത്യേക ഓഫർ',
    'Plan Bigger, Save More!': 'വലുതായി പ്ലാൻ ചെയ്യുക, കൂടുതൽ ലാഭിക്കുക!',
    'Get up to 20% off on selected vendors and services. Limited time offer!':
      'തിരഞ്ഞെടുത്ത വെണ്ടർമാർക്കും സേവനങ്ങൾക്കും 20% വരെ കിഴിവ് നേടൂ. പരിമിത കാല ഓഫർ!',
    'Explore Offers': 'ഓഫറുകൾ കാണുക',
    'Wedding Packages': 'വിവാഹ പാക്കേജുകൾ',
    'Birthday Celebrations': 'ജന്മദിനാഘോഷങ്ങൾ',
    'Corporate Events': 'കോർപ്പറേറ്റ് ഇവന്റുകൾ',
    'Festive Events': 'ഉത്സവ പരിപാടികൾ',
    'Celebrate Life ♡': 'ജീവിതം ആഘോഷിക്കൂ ♡',
    'Celebrate': 'ആഘോഷിക്കൂ',
    'Life ♡': 'ജീവിതം ♡',

    // How It Works & Bottom CTA
    'How It Works': 'ഇത് എങ്ങനെ പ്രവർത്തിക്കുന്നു',
    'Your Event Journey, Simplified': 'നിങ്ങളുടെ ഇവന്റ് യാത്ര, ലളിതമാക്കി',
    'Plan your perfect event in just a few simple steps.':
      'കുറച്ച് ലളിതമായ ഘട്ടങ്ങളിലൂടെ നിങ്ങളുടെ മികച്ച ഇവന്റ് ആസൂത്രണം ചെയ്യുക.',
    'View All Steps': 'എല്ലാ ഘട്ടങ്ങളും കാണുക',
    '1 Discover': '1 കണ്ടെത്തുക',
    'Explore trusted vendors and services': 'വിശ്വസനീയമായ വെണ്ടർമാരെയും സേവനങ്ങളെയും പര്യവേക്ഷണം ചെയ്യുക',
    '2 Plan': '2 പ്ലാൻ ചെയ്യുക',
    'Compare options and create your event': 'ഓപ്ഷനുകൾ താരതമ്യം ചെയ്ത് നിങ്ങളുടെ ഇവന്റ് സൃഷ്ടിക്കുക',
    '3 Chat': '3 ചാറ്റ് ചെയ്യുക',
    'Get in touch with vendors instantly': 'വെണ്ടർമാരുമായി തൽക്ഷണം ബന്ധപ്പെടുക',
    '4 Book': '4 ബുക്ക് ചെയ്യുക',
    'Confirm your booking with ease': 'നിങ്ങളുടെ ബുക്കിംഗ് എളുപ്പത്തിൽ സ്ഥിരീകരിക്കുക',
    '5 Pay': '5 പണം നൽകുക',
    'Secure & flexible payment options': 'സുരക്ഷിതവും വഴക്കമുള്ളതുമായ പേയ്‌മെന്റ് ഓപ്ഷനുകൾ',
    '6 Celebrate': '6 ആഘോഷിക്കൂ',
    'Enjoy your special moments': 'നിങ്ങളുടെ പ്രത്യേക നിമിഷങ്ങൾ ആസ്വദിക്കൂ',
    'Ready to Plan Your Dream Event?': 'നിങ്ങളുടെ സ്വപ്ന ഇവന്റ് ആസൂത്രണം ചെയ്യാൻ തയ്യാറാണോ?',
    'Join thousands of happy customers who trust PlanZoo for their special moments.':
      'തങ്ങളുടെ പ്രത്യേക നിമിഷങ്ങൾക്കായി PlanZoo-യെ വിശ്വസിക്കുന്ന ആയിരക്കണക്കിന് ഉപഭോക്താക്കൾക്കൊപ്പം ചേരൂ.',
    'Big Dreams': 'വലിയ സ്വപ്നങ്ങൾ',
    'Beautiful Events': 'മനോഹരമായ ഇവന്റുകൾ',
    'PlanZoo ♡': 'PlanZoo ♡',

    // Filters & Modals
    'Filter Vendors': 'ഫിൽട്ടറുകൾ',
    'Filters': 'ഫിൽട്ടറുകൾ',
    'Price Range': 'വില പരിധി',
    'Rating': 'റേറ്റിംഗ്',
    'Sort By': 'ക്രമീകരിക്കുക',
    'All Categories': 'എല്ലാ വിഭാഗങ്ങളും',
    'All Cities': 'എല്ലാ നഗരങ്ങളും',
    'Enter 6-digit Pincode': '6 അക്ക പിൻകോഡ് നൽകുക',
    'Use Current Location': 'നിലവിലെ സ്ഥലം ഉപയോഗിക്കുക',
    'Detecting your location...': 'നിങ്ങളുടെ സ്ഥലം കണ്ടെത്തുന്നു...',
    'Popular Event Hubs:': 'ജനപ്രിയ ഇവന്റ് ഹബ്ബുകൾ:',
    'Apply': 'പ്രയോഗിക്കുക',
  },

  BN: {
    // Navbar & Header
    'Change Language': 'ভাষা পরিবর্তন করুন',
    'Deliver to': 'ডেলিভারি দিন',
    'Select delivery location': 'ডেলিভারি লোকেশন বেছে নিন',
    'Select Delivery Location': 'ডেলিভারি লোকেশন বেছে নিন',
    'Search for venues, caterers, photographers, decorators...': 'ভেন্যু, ক্যাটারার, ফটোগ্রাফার, ডেকোরেটর খুঁজুন...',
    'Login': 'লগইন',
    'Sign In': 'সাইন ইন',
    'Sign in': 'সাইন ইন',
    'Hello, Sign in': 'নমস্কার, সাইন ইন করুন',
    'Account Center': 'অ্যাকাউন্ট সেন্টার',
    'Account holder': 'অ্যাকাউন্ট ধারক',
    'Active': 'সক্রিয়',
    'Switch to profile': 'প্রোফাইলে স্যুইচ করুন',
    'Add profile': 'প্রোফাইল যোগ করুন',
    'Add Profile': 'প্রোফাইল যোগ করুন',
    'Profile Name': 'প্রোফাইলের নাম',
    'Cancel': 'বাতিল',
    'Creating...': 'তৈরি করা হচ্ছে...',
    'Manage Profiles': 'প্রোফাইল পরিচালনা করুন',
    'My Profile': 'আমার প্রোফাইল',
    'My Bookings': 'আমার বুকিং',
    'My Booking': 'আমার বুকিং',
    'My Dashboard': 'আমার ড্যাশবোর্ড',
    'Saved Vendors': 'সংরক্ষিত বিক্রেতারা',
    'Settings': 'সেটিংস',
    'Logout': 'লগ আউট',
    'Sign Out': 'লগ আউট',
    'More': 'আরও',
    'Cart': 'কার্ট',
    'Plan Event': 'ইভেন্ট পরিকল্পনা করুন',
    'Plan My Event': 'আমার ইভেন্ট পরিকল্পনা করুন',
    'Become a Vendor': 'বিক্রেতা হন',
    'Vendor Hub': 'ভেন্ডর হাব',
    'Help': 'সাহায্য',
    'Help & Support': 'সাহায্য ও সহায়তা',
    '24/7 Support': '২৪/৭ সহায়তা',
    'New customer?': 'নতুন গ্রাহক?',
    'Start here.': 'এখানে শুরু করুন।',
    'Home': 'হোম',
    'Explore': 'এক্সপ্লোর',
    'Bookings': 'বুকিং',
    'Messages': 'মেসেজ',
    'Profile': 'প্রোফাইল',

    // Category Nav Strip & Categories
    'Venues': 'ভেন্যু',
    'Food & Catering': 'খাবার ও ক্যাটারিং',
    'Catering': 'ক্যাটারিং',
    'Photography': 'ফটোগ্রাফি',
    'Decoration': 'সাজসজ্জা',
    'Entertainment': 'বিনোদন',
    'Beauty & Fashion': 'সৌন্দর্য ও ফ্যাশন',
    'Beauty & Hair': 'সৌন্দর্য ও সাজগোজ',
    'Planners': 'প্ল্যানার',
    'Cakes': 'কেক',
    'Invitations': 'আমন্ত্রণপত্র',
    'Gifts & Favors': 'উপহার',
    'Mehendi': 'মেহেদি',
    'Bridal Wear': 'ব্রাইডাল পোশাক',
    'Luxury Cars': 'বিলাসবহুল গাড়ি',
    '8 subcategories': '8 উপশ্রেণী',
    '7 subcategories': '7 উপশ্রেণী',
    '6 subcategories': '6 উপশ্রেণী',
    '5 subcategories': '5 উপশ্রেণী',
    '4 subcategories': '4 উপশ্রেণী',
    'subcategories': 'উপশ্রেণী',
    'subcategory': 'উপশ্রেণী',

    // Hero & Search Form
    'Everything You Need to': 'আপনার যা কিছু প্রয়োজন',
    'Celebrate,': 'উদযাপন করতে,',
    'All in One Place.': 'সব এক জায়গায়।',
    'What are you planning?': 'আপনি কী পরিকল্পনা করছেন?',
    'e.g. Wedding, Birthday, Corporate...': 'যেমন বিয়ে, জন্মদিন, কর্পোরেট...',
    'Wedding, Birthday, Corporate...': 'বিয়ে, জন্মদিন, কর্পোরেট...',
    'Wedding': 'বিয়ে (বিবাহ)',
    'Reception': 'বউভাত / সংবর্ধনা',
    'Engagement': 'বাগদান',
    'Birthday': 'জন্মদিন',
    'Corporate': 'কর্পোরেট ইভেন্ট',
    'Anniversary': 'বিবাহবার্ষিকী',
    'Location / City': 'স্থান / শহর',
    'Location': 'স্থান',
    'Enter city or area': 'শহর বা এলাকা লিখুন',
    'Event Date': 'অনুষ্ঠানের তারিখ',
    'Date': 'তারিখ',
    'Select date': 'তারিখ বেছে নিন',
    'Guests': 'অতিথি',
    'No. of guests': 'অতিথির সংখ্যা',
    'Budget': 'বাজেট',
    'Select budget': 'বাজেট নির্বাচন করুন',
    'Search': 'অনুসন্ধান',
    'Search Vendors': 'বিক্রেতা খুঁজুন',

    // Showcase & Promo Cards
    'Find Exactly What You Need': 'আপনার যা প্রয়োজন তা অবিকল খুঁজুন',
    'View All Categories': 'সব বিভাগ দেখুন',
    'Make Your': 'আপনার ইভেন্টকে',
    'Event Unforgettable': 'স্মরণীয় করে তুলুন',
    'Make Your Event Unforgettable': 'আপনার অনুষ্ঠানকে অবিস্মরণীয় করে তুলুন',
    'Premium vendors • Trusted reviews': 'প্রিমিয়াম বিক্রেতা • নির্ভরযোগ্য রিভিউ',
    'Best prices • 24/7 support': 'সেরা দাম • ২৪/৭ সহায়তা',
    'Best prices': 'সেরা দাম',
    'Plan Your Event': 'আপনার ইভেন্ট প্ল্যান করুন',

    // Vendors Carousel & Cards
    'Main Service': 'প্রধান পরিষেবা',
    'Top Rated Vendors Near You': 'আপনার কাছাকাছি শীর্ষ রেটেড বিক্রেতারা',
    'Explore Top Rated Vendors': 'টপ রেটেড বিক্রেতাদের দেখুন',
    'View All Vendors': 'সব বিক্রেতা দেখুন',
    'Explore All Vendors': 'সব বিক্রেতাদের দেখুন',
    'reviews': 'রিভিউ',
    'review': 'রিভিউ',
    'Available': 'উপলব্ধ',
    'Starts at': 'শুরুর দাম',
    'Book Now': 'এখনই বুক করুন',
    'Book': 'বুক করুন',
    'View Details': 'বিস্তারিত দেখুন',
    'Details': 'বিস্তারিত',
    'Verified Partner': 'যাচাইকৃত অংশীদার',
    'Verified': 'যাচাইকৃত',
    'onwards': 'থেকে',
    'per plate': 'প্রতি প্লেট',
    'per day': 'প্রতি দিন',
    'per event': 'প্রতি ইভেন্ট',

    // Promotional Banner
    'Special Offer': 'বিশেষ অফার',
    'Plan Bigger, Save More!': 'বড় পরিকল্পনা করুন, বেশি সাশ্রয় করুন!',
    'Get up to 20% off on selected vendors and services. Limited time offer!':
      'নির্বাচিত বিক্রেতা ও সেবার উপর ২০% পর্যন্ত ছাড় পান। সীমিত সময়ের অফার!',
    'Explore Offers': 'অফারগুলো দেখুন',
    'Wedding Packages': 'ওয়েডিং প্যাকেজ',
    'Birthday Celebrations': 'জন্মদিনের অনুষ্ঠান',
    'Corporate Events': 'কর্পোরেট ইভেন্ট',
    'Festive Events': 'উৎসবের অনুষ্ঠান',
    'Celebrate Life ♡': 'জীবন উদযাপন করুন ♡',
    'Celebrate': 'উদযাপন করুন',
    'Life ♡': 'জীবন ♡',

    // How It Works & Bottom CTA
    'How It Works': 'এটি কীভাবে কাজ করে',
    'Your Event Journey, Simplified': 'আপনার ইভেন্ট যাত্রা, আরও সহজ',
    'Plan your perfect event in just a few simple steps.':
      'মাত্র কয়েকটি সহজ পদক্ষেপে আপনার পারফেক্ট ইভেন্ট প্ল্যান করুন।',
    'View All Steps': 'সব ধাপ দেখুন',
    '1 Discover': '১ সন্ধান করুন',
    'Explore trusted vendors and services': 'বিশ্বস্ত বিক্রেতা ও পরিষেবাগুলো অন্বেষণ করুন',
    '2 Plan': '২ পরিকল্পনা করুন',
    'Compare options and create your event': 'বিকল্পগুলো তুলনা করুন এবং আপনার ইভেন্ট তৈরি করুন',
    '3 Chat': '৩ চ্যাট করুন',
    'Get in touch with vendors instantly': 'বিক্রেতাদের সাথে সাথে যোগাযোগ করুন',
    '4 Book': '৪ বুক করুন',
    'Confirm your booking with ease': 'সহজেই আপনার বুকিং নিশ্চিত করুন',
    '5 Pay': '৫ পেমেন্ট করুন',
    'Secure & flexible payment options': 'নিরাপদ এবং সুবিধাজনক পেমেন্ট বিকল্প',
    '6 Celebrate': '৬ উদযাপন করুন',
    'Enjoy your special moments': 'আপনার বিশেষ মুহূর্তগুলো উপভোগ করুন',
    'Ready to Plan Your Dream Event?': 'আপনার স্বপ্নের ইভেন্ট প্ল্যান করতে প্রস্তুত?',
    'Join thousands of happy customers who trust PlanZoo for their special moments.':
      'হাজারো সন্তুষ্ট গ্রাহকের সাথে যোগ দিন যারা তাদের বিশেষ মুহূর্তের জন্য PlanZoo-কে বিশ্বাস করেন।',
    'Big Dreams': 'বড় স্বপ্ন',
    'Beautiful Events': 'সুন্দর অনুষ্ঠান',
    'PlanZoo ♡': 'PlanZoo ♡',

    // Filters & Modals
    'Filter Vendors': 'ফিল্টার',
    'Filters': 'ফিল্টার',
    'Price Range': 'মূল্যের পরিসর',
    'Rating': 'রেটিং',
    'Sort By': 'সাজান',
    'All Categories': 'সব বিভাগ',
    'All Cities': 'সকল শহর',
    'Enter 6-digit Pincode': '৬ ডিজিটের পিনকোড দিন',
    'Use Current Location': 'বর্তমান অবস্থান ব্যবহার করুন',
    'Detecting your location...': 'আপনার অবস্থান চিহ্নিত করা হচ্ছে...',
    'Popular Event Hubs:': 'জনপ্রিয় ইভেন্ট কেন্দ্র:',
    'Apply': 'প্রয়োগ করুন',
  },

  MR: {
    // Navbar & Header
    'Change Language': 'भाषा बदला',
    'Deliver to': 'इथे पोहोचवा',
    'Select delivery location': 'वितरण स्थान निवडा',
    'Select Delivery Location': 'वितरण स्थान निवडा',
    'Search for venues, caterers, photographers, decorators...': 'वेन्यू, केटरर्स, छायाचित्रकार, डेकोरेटर्स शोधा...',
    'Login': 'लॉगिन',
    'Sign In': 'साइन इन',
    'Sign in': 'साइन इन',
    'Hello, Sign in': 'नमस्कार, साइन इन करा',
    'Account Center': 'खाते केंद्र',
    'Account holder': 'खातेधारक',
    'Active': 'सक्रिय',
    'Switch to profile': 'प्रोफाइल बदला',
    'Add profile': 'प्रोफाइल जोडा',
    'Add Profile': 'प्रोफाइल जोडा',
    'Profile Name': 'प्रोफाइल नाव',
    'Cancel': 'रद्द करा',
    'Creating...': 'तयार होत आहे...',
    'Manage Profiles': 'प्रोफाइल व्यवस्थापित करा',
    'My Profile': 'माझी प्रोफाइल',
    'My Bookings': 'माझे बुकिंग्स',
    'My Booking': 'माझे बुकिंग',
    'My Dashboard': 'माझे डॅशबोर्ड',
    'Saved Vendors': 'जतन केलेले विक्रेते',
    'Settings': 'सेटिंग्ज',
    'Logout': 'लॉग आउट',
    'Sign Out': 'लॉग आउट',
    'More': 'अधिक',
    'Cart': 'कार्ट',
    'Plan Event': 'इव्हेंट प्लॅन करा',
    'Plan My Event': 'माझा इव्हेंट प्लॅन करा',
    'Become a Vendor': 'विक्रेता व्हा',
    'Vendor Hub': 'विक्रेता केंद्र',
    'Help': 'मदत',
    'Help & Support': 'मदत आणि सहकार्य',
    '24/7 Support': '२४/७ सहकार्य',
    'New customer?': 'नवीन ग्राहक?',
    'Start here.': 'इथून सुरुवात करा.',
    'Home': 'होम',
    'Explore': 'एक्सप्लोर',
    'Bookings': 'बुकिंग्स',
    'Messages': 'संदेश',
    'Profile': 'प्रोफाइल',

    // Category Nav Strip & Categories
    'Venues': 'वेन्यू',
    'Food & Catering': 'केटरिंग आणि जेवण',
    'Catering': 'केटरिंग',
    'Photography': 'छायाचित्रण',
    'Decoration': 'सजावट',
    'Entertainment': 'मनोरंजन',
    'Beauty & Fashion': 'सौंदर्य आणि फॅशन',
    'Beauty & Hair': 'सौंदर्य आणि मेकअप',
    'Planners': 'इव्हेंट प्लॅनर्स',
    'Cakes': 'केक',
    'Invitations': 'निमंत्रण पत्रिका',
    'Gifts & Favors': 'भेटवस्तू',
    'Mehendi': 'मेहंदी',
    'Bridal Wear': 'वधूचे कपडे',
    'Luxury Cars': 'लक्झरी गाड्या',
    '8 subcategories': '8 उपश्रेण्या',
    '7 subcategories': '7 उपश्रेण्या',
    '6 subcategories': '6 उपश्रेण्या',
    '5 subcategories': '5 उपश्रेण्या',
    '4 subcategories': '4 उपश्रेण्या',
    'subcategories': 'उपश्रेण्या',
    'subcategory': 'उपश्रेणी',

    // Hero & Search Form
    'Everything You Need to': 'आपल्याला आवश्यक असलेले सर्व',
    'Celebrate,': 'साजरे करण्यासाठी,',
    'All in One Place.': 'सर्व एकाच ठिकाणी.',
    'What are you planning?': 'तुम्ही कशाचे नियोजन करत आहात?',
    'e.g. Wedding, Birthday, Corporate...': 'उदा. लग्न, वाढदिवस, कॉर्पोरेट...',
    'Wedding, Birthday, Corporate...': 'लग्न, वाढदिवस, कॉर्पोरेट...',
    'Wedding': 'विवाह (लग्न)',
    'Reception': 'रिसेप्शन',
    'Engagement': 'साखरपुडा',
    'Birthday': 'वाढदिवस',
    'Corporate': 'कॉर्पोरेट इव्हेंट',
    'Anniversary': 'वर्धापन दिन',
    'Location / City': 'स्थान / शहर',
    'Location': 'स्थान',
    'Enter city or area': 'शहर किंवा परिसर टाका',
    'Event Date': 'समारंभाची तारीख',
    'Date': 'तारीख',
    'Select date': 'तारीख निवडा',
    'Guests': 'पाहुणे',
    'No. of guests': 'पाहुण्यांची संख्या',
    'Budget': 'बजेट',
    'Select budget': 'बजेट निवडा',
    'Search': 'शोधा',
    'Search Vendors': 'विक्रेते शोधा',

    // Showcase & Promo Cards
    'Find Exactly What You Need': 'आपल्या गरजेनुसार योग्य निवडा',
    'View All Categories': 'सर्व श्रेणी पहा',
    'Make Your': 'तुमचा सोहळा',
    'Event Unforgettable': 'अविस्मरणीय बनवा',
    'Make Your Event Unforgettable': 'तुमचा सोहळा अविस्मरणीय बनवा',
    'Premium vendors • Trusted reviews': 'प्रीमियम विक्रेते • विश्वसनीय परीक्षणे',
    'Best prices • 24/7 support': 'सर्वोत्कृष्ट दर • २४/७ मदत',
    'Best prices': 'सर्वोत्कृष्ट दर',
    'Plan Your Event': 'तुमचा इव्हेंट प्लॅन करा',

    // Vendors Carousel & Cards
    'Main Service': 'मुख्य सेवा',
    'Top Rated Vendors Near You': 'तुमच्या जवळील टॉप रेटेड विक्रेते',
    'Explore Top Rated Vendors': 'टॉप रेटेड विक्रेते शोधा',
    'View All Vendors': 'सर्व विक्रेते पहा',
    'Explore All Vendors': 'सर्व विक्रेते पहा',
    'reviews': 'पुनरावलोकने',
    'review': 'पुनरावलोकन',
    'Available': 'उपलब्ध',
    'Starts at': 'किमान दर',
    'Book Now': 'आत्ताच बुक करा',
    'Book': 'बुक करा',
    'View Details': 'तपशील पहा',
    'Details': 'तपशील',
    'Verified Partner': 'पडताळणी केलेला भागीदार',
    'Verified': 'पडताळणी केलेले',
    'onwards': 'पासून',
    'per plate': 'प्रति प्लेट',
    'per day': 'प्रति दिवस',
    'per event': 'प्रति कार्यक्रम',

    // Promotional Banner
    'Special Offer': 'खास ऑफर',
    'Plan Bigger, Save More!': 'मोठे नियोजन करा, अधिक बचत करा!',
    'Get up to 20% off on selected vendors and services. Limited time offer!':
      'निवडक विक्रेते आणि सेवांवर २०% पर्यंत सूट मिळवा. मर्यादित वेळेची ऑफर!',
    'Explore Offers': 'ऑफर्स पहा',
    'Wedding Packages': 'विवाह पॅकेज',
    'Birthday Celebrations': 'वाढदिवस सोहळा',
    'Corporate Events': 'कॉर्पोरेट इव्हेंट्स',
    'Festive Events': 'सण-उत्सव कार्यक्रम',
    'Celebrate Life ♡': 'आयुष्य साजरे करा ♡',
    'Celebrate': 'साजरे करा',
    'Life ♡': 'आयुष्य ♡',

    // How It Works & Bottom CTA
    'How It Works': 'हे कसे कार्य करते',
    'Your Event Journey, Simplified': 'तुमचा इव्हेंट प्रवास, अगदी सोपा',
    'Plan your perfect event in just a few simple steps.':
      'फक्त काही सोप्या पायऱ्यांमध्ये तुमच्या परिपूर्ण कार्यक्रमाचे नियोजन करा.',
    'View All Steps': 'सर्व पायऱ्या पहा',
    '1 Discover': '१ शोधा',
    'Explore trusted vendors and services': 'विश्वसनीय विक्रेते आणि सेवा शोधा',
    '2 Plan': '२ नियोजन करा',
    'Compare options and create your event': 'पर्यायांची तुलना करा आणि आपला इव्हेंट तयार करा',
    '3 Chat': '३ संवाद साधा',
    'Get in touch with vendors instantly': 'विक्रेत्यांशी त्वरित संपर्क साधा',
    '4 Book': '४ बुक करा',
    'Confirm your booking with ease': 'सहजतेने आपले बुकिंग निश्चित करा',
    '5 Pay': '५ देयक द्या',
    'Secure & flexible payment options': 'सुरक्षित आणि लवचिक पेमेंट पर्याय',
    '6 Celebrate': '६ सोहळा साजरा करा',
    'Enjoy your special moments': 'आपल्या खास क्षणांचा आनंद घ्या',
    'Ready to Plan Your Dream Event?': 'आपल्या स्वप्नातील इव्हेंटचे नियोजन करण्यास तयार आहात?',
    'Join thousands of happy customers who trust PlanZoo for their special moments.':
      'आपल्या खास क्षणांसाठी PlanZoo वर विश्वास ठेवणाऱ्या हजारो आनंदी ग्राहकांमध्ये सामील व्हा.',
    'Big Dreams': 'मोठी स्वप्ने',
    'Beautiful Events': 'सुंदर सोहळे',
    'PlanZoo ♡': 'PlanZoo ♡',

    // Filters & Modals
    'Filter Vendors': 'फिल्टर्स',
    'Filters': 'फिल्टर्स',
    'Price Range': 'किंमत श्रेणी',
    'Rating': 'रेटिंग',
    'Sort By': 'क्रमवारी लावा',
    'All Categories': 'सर्व श्रेणी',
    'All Cities': 'सर्व शहरे',
    'Enter 6-digit Pincode': '६ अंकी पिनकोड टाका',
    'Use Current Location': 'सध्याचे स्थान वापरा',
    'Detecting your location...': 'तुमचे स्थान शोधत आहे...',
    'Popular Event Hubs:': 'लोकप्रिय इव्हेंट केंद्र:',
    'Apply': 'लागू करा',
  },
};

interface LanguageContextType {
  currentLanguage: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string, defaultText?: string) => string;
  languages: LanguageOption[];
}

const LanguageContext = createContext<LanguageContextType>({
  currentLanguage: 'EN',
  setLanguage: () => {},
  t: (key: string, defaultText?: string) => defaultText || key,
  languages: SUPPORTED_LANGUAGES,
});

// Global maps preserving original text/placeholders per node
const originalTextMap = new WeakMap<Node, string>();
const originalPlaceholderMap = new WeakMap<HTMLInputElement | HTMLTextAreaElement, string>();

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [currentLanguage, setCurrentLanguageState] = useState<LanguageCode>('EN');
  const isTranslatingRef = useRef(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLang = localStorage.getItem('planzoo_language') as LanguageCode;
      if (savedLang && SUPPORTED_LANGUAGES.some((l) => l.code === savedLang)) {
        setCurrentLanguageState(savedLang);
      }
    }
  }, []);

  // Continuous, robust DOM translation engine
  useEffect(() => {
    if (typeof window === 'undefined') return;

    document.documentElement.lang = currentLanguage.toLowerCase();
    const dict = translations[currentLanguage] || {};
    const enDict = translations.EN || {};

    // Sort phrases by length descending so longer composite phrases match before shorter words
    const sortedKeys = Object.keys(enDict).sort((a, b) => b.length - a.length);

    const translateDom = () => {
      if (isTranslatingRef.current) return;
      isTranslatingRef.current = true;

      try {
        // 1. Text Nodes
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT,
          {
            acceptNode: (node) => {
              const parent = node.parentElement;
              if (!parent) return NodeFilter.FILTER_REJECT;
              const tag = parent.tagName.toLowerCase();
              if (['script', 'style', 'noscript', 'code', 'pre'].includes(tag)) {
                return NodeFilter.FILTER_REJECT;
              }
              if (parent.closest('.language-selector-wrapper, .notranslate, [data-no-translate]')) {
                return NodeFilter.FILTER_REJECT;
              }
              return NodeFilter.FILTER_ACCEPT;
            },
          }
        );

        let textNode: Text | null = null;
        while ((textNode = walker.nextNode() as Text | null)) {
          const raw = textNode.nodeValue || '';
          if (!raw.trim()) continue;

          let orig = originalTextMap.get(textNode);
          if (!orig) {
            // First time seeing this text node
            orig = raw;
            originalTextMap.set(textNode, orig);
          }

          if (currentLanguage === 'EN') {
            // In English mode, only restore if the node was previously translated to a foreign language.
            // If React dynamically updated the text (e.g. user logged in with "Hello Guest"), keep React's text!
            if (orig && textNode.nodeValue !== orig) {
              const isForeignTranslation = Object.values(translations).some(
                (d) => d && (d[orig] === textNode.nodeValue || d[orig.trim()] === textNode.nodeValue?.trim())
              );
              if (isForeignTranslation) {
                textNode.nodeValue = orig;
              } else {
                // Legitimate dynamic text update by React (e.g. greeting or username change)
                originalTextMap.set(textNode, textNode.nodeValue || orig);
              }
            }
          } else {
            const trimmed = orig.trim();
            // Direct dictionary match
            if (dict[trimmed]) {
              const replaced = orig.replace(trimmed, dict[trimmed]);
              if (textNode.nodeValue !== replaced) {
                textNode.nodeValue = replaced;
              }
            } else {
              // Substring phrase replacement
              let updated = orig;
              let hasChanged = false;
              for (let i = 0; i < sortedKeys.length; i++) {
                const k = sortedKeys[i];
                if (k.length > 2 && updated.includes(k) && dict[k] && dict[k] !== k) {
                  updated = updated.split(k).join(dict[k]);
                  hasChanged = true;
                }
              }
              if (hasChanged && textNode.nodeValue !== updated) {
                textNode.nodeValue = updated;
              }
            }
          }
        }

        // 2. Input & Textarea Placeholders
        const inputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
          'input[placeholder], textarea[placeholder]'
        );
        inputs.forEach((input) => {
          if (input.closest('.language-selector-wrapper, .notranslate, [data-no-translate]')) return;

          let orig = originalPlaceholderMap.get(input);
          if (!orig) {
            orig = input.placeholder || '';
            originalPlaceholderMap.set(input, orig);
          }

          if (currentLanguage === 'EN') {
            if (input.placeholder !== orig) {
              input.placeholder = orig;
            }
          } else if (orig.trim()) {
            const trimmed = orig.trim();
            if (dict[trimmed]) {
              const replaced = orig.replace(trimmed, dict[trimmed]);
              if (input.placeholder !== replaced) {
                input.placeholder = replaced;
              }
            }
          }
        });
      } finally {
        isTranslatingRef.current = false;
      }
    };

    // Run initial pass immediately
    translateDom();

    // Setup persistent MutationObserver to handle dynamic content, React renders & API updates
    let debounceTimer: NodeJS.Timeout | null = null;
    const observer = new MutationObserver(() => {
      if (isTranslatingRef.current) return;
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        observer.disconnect();
        translateDom();
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      }, 30);
    });

    observer.observe(document.body, { childList: true, subtree: true, characterData: true });

    return () => {
      observer.disconnect();
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [currentLanguage]);

  const setLanguage = (lang: LanguageCode) => {
    setCurrentLanguageState(lang);
    if (typeof window !== 'undefined') {
      safeSetLocalStorage('planzoo_language', lang);
      document.documentElement.lang = lang.toLowerCase();
    }
  };

  const t = (key: string, defaultText?: string): string => {
    if (!key) return '';
    const langDict = translations[currentLanguage];
    if (langDict && langDict[key]) {
      return langDict[key];
    }
    // Fallback to English dictionary
    if (translations.EN && translations.EN[key]) {
      return translations.EN[key];
    }
    return defaultText || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        setLanguage,
        t,
        languages: SUPPORTED_LANGUAGES,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
