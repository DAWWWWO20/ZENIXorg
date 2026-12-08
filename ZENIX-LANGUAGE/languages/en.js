
(function (root) {
    "use strict";

    const language = {
        code: "en",
        name: "English",
        direction: "ltr",

        messages: {
            welcome: "Welcome to ZENIX.",
            goodbye: "Goodbye.",
            loading: "Loading...",
            thinking: "Thinking...",
            listening: "I'm listening...",
            speaking: "Speaking...",
            error: "An error occurred.",
            notFound: "Not found.",
            languageChanged: "Language changed."
        },
home: {
    quickAccess: "YOUR QUICK ACCESS"
},
   
navigation: {
    home: "Home",
    chats: "Chats",
    about: "About Us",
    favorites: "Favorites",
    back: "← Home",
    buy: "Buy",
    pricing: "Pricing",
    privacy: "Privacy",
    contact: "Contact Us"
},


        interface: {
            title: "ZENIX Artificial Intelligence",
            description: "Your personal artificial intelligence",
            greeting: "Hello! I'm ready to help you ❤️",
            placeholder: "Write your message...",
            send: "Send",
            clear: "Clear",
            settings: "Settings",
            language: "Language",
            languageDescription: "Choose ZENIX's working language.",
            selectLanguage: "Select a language:",
            voice: "Voice",
            microphone: "Microphone",
            stop: "Stop",
            start: "Start",
            close: "Close",
            save: "Save",
            cancel: "Cancel",
            login: "Login / Register"
        },

aboutUs: {
    eyebrow: "INTELLIGENCE BEYOND LIMITS",
    heroTitle: "DISCOVER THE POSSIBILITIES OF ZENIX",
    heroDescription: "Ideas, questions, discoveries. Everything begins with a single question. ZENIX is your AI assistant, helping you explore new topics, learn, develop ideas, and solve everyday challenges more easily.",
    missionTitle: "OUR MISSION",
    missionText: "We believe technology should make people's lives easier, not more complicated. Our mission is to create an accessible and useful AI environment.",
    visionTitle: "OUR VISION",
    visionText: "We imagine a future where people and artificial intelligence work together. A future where learning, creating, and discovering new things become more accessible.",
    specialTitle: "WHAT YOU CAN DO WITH ZENIX",
    specialText: "Ask questions, get explanations of complex topics, develop your ideas, use voice features, and continue conversations in the language you prefer.",
    honestyNote: "ZENIX may make mistakes. Always verify important information.",
    closingTitle: "YOUR IDEAS. YOUR QUESTIONS. YOUR ZENIX.",
    brandLine: "ZENIX — INTELLIGENCE BEYOND LIMITS"
},

buy: {
    title: "Buy",
    message: "This section is still under development. New details and features will be announced later."
},
pricing: {
    title: "Pricing",
    description: "Choose the plan that suits you.",
    free: "FREE",
    pro: "PRO",
    ultra: "ULTRA",
    detailsPending: "Plan details will be announced later.",
    footer: "ZENIX — Intelligence Beyond Limits"
},

contact: {
    title: "CONTACT US",

    introduction: "Have a question, suggestion, or need assistance? ZENIX values user feedback. Choose your preferred contact method and get in touch with us.",

    phoneTitle: "PHONE",
    phoneDescription: "Contact us by phone.",

    emailTitle: "EMAIL",
    emailDescription: "Send your questions, suggestions, and messages to our email address.",

    instagramDescription: "Follow ZENIX news, updates, and project developments on Instagram.",

    facebookDescription: "Join the ZENIX Facebook community and follow important announcements.",

    youtubeDescription: "Watch ZENIX videos, news, and project presentations.",

    telegramDescription: "Get in touch with us through Telegram and follow our updates.",

    closingTitle: "WE ARE HERE TO CONNECT"
},

help: {
    eyebrow: "ZENIX HELP CENTER",
    title: "HELP CENTER",
    introduction: "Find answers to frequently asked questions about using ZENIX.",
    faqTitle: "FREQUENTLY ASKED QUESTIONS",

    q1: "What is ZENIX?",
    a1: "ZENIX is a personal AI assistant that helps you ask questions, explore topics, develop ideas, and have conversations.",

    q2: "How can I register or sign in?",
    a2: "Open the Login / Register section and complete the displayed fields. After creating an account, sign in using your credentials.",

    q3: "How can I start a new conversation?",
    a3: "Open the new conversation option, type your question in the message field, and press the send button.",

    q4: "Where can I find previous conversations?",
    a4: "Open the Chats page to view and manage your available conversation history.",

    q5: "How can I add a conversation to Favorites?",
    a5: "Choose the add to Favorites option from the conversation actions. You can find saved conversations on the Favorites page.",

    q6: "How can I change the ZENIX language?",
    a6: "Open Settings and choose Armenian, English, or Russian from the language selector.",

    q7: "How can I use voice features?",
    a7: "Press the microphone button and allow your browser to access the microphone. Availability depends on browser permissions and support.",

    q8: "Can ZENIX make mistakes?",
    a8: "Yes. AI responses may contain mistakes. Verify important information using reliable sources.",

    q9: "Where can I read about personal data processing?",
    a9: "Visit the Privacy page for information about data processing and protection.",

    footerTitle: "DIDN'T FIND YOUR ANSWER?",
    footerText: "Visit the Contact Us page for further assistance."
},

terms: {
    eyebrow: "ZENIX TERMS OF USE",
    title: "TERMS OF USE",
    introduction: "This page presents the main rules for using the ZENIX AI service. Please read these terms before using the service.",

    section1Title: "1. General Provisions",
    section1Text: "These terms establish the general rules for using the ZENIX AI website and its available features. By using the service, you confirm that you have read these terms. If you do not agree with them, please do not use the service.",

    section2Title: "2. Account Registration and Security",
    section2Text: "The information provided during registration must be accurate. You are responsible for keeping your login credentials confidential and for activities performed through your account. If you notice unusual or unauthorized access, contact the service support team.",

    section3Title: "3. Rules for Using the Service",
    section3Text: "ZENIX must be used for lawful and responsible purposes. You must not attempt unauthorized access to the system, disrupt the service, distribute malicious software, or use the platform to violate the rights of others.",

    section4Title: "4. User Content",
    section4Text: "You are responsible for messages, files, and other content submitted to ZENIX. Only submit information that you have the right to use. Avoid sharing passwords, payment information, and other highly sensitive information.",

    section5Title: "5. Artificial Intelligence Responses",
    section5Text: "ZENIX AI responses may be inaccurate, incomplete, or incorrect. They should not be considered professional medical, legal, or financial advice. Verify important information using reliable sources before making important decisions.",

    section6Title: "6. Intellectual Property",
    section6Text: "The ZENIX name, logo, design, software structure, and other platform elements are protected by applicable rights. Unauthorized copying, distribution, or commercial use of these elements is prohibited.",

    section7Title: "7. Privacy and Personal Data",
    section7Text: "The collection, processing, and storage of users' personal data are governed by the ZENIX Privacy Policy. You are encouraged to read that policy before using the service.",

    section8Title: "8. Third-Party Services",
    section8Text: "ZENIX may rely on external technology and infrastructure providers. Information about data transfers and processing involving these providers is described in the Privacy Policy. Their services may also be subject to their own terms.",

    section9Title: "9. Service Availability and Changes",
    section9Text: "ZENIX may undergo maintenance, updates, or temporary interruptions. Some features may change or become temporarily unavailable. We aim to provide stable service but cannot guarantee uninterrupted availability.",

    section10Title: "10. Usage Restrictions and Liability",
    section10Text: "Account access or certain features may be restricted in response to violations of these terms, unauthorized activities, or security risks. Any limitation of liability applies only to the extent permitted by applicable law and does not remove rights protected by law.",

    section11Title: "11. Changes to These Terms and Contact",
    section11Text: "ZENIX may update these terms as the service develops or when necessary changes arise. The updated version will be published on this page. For questions about these terms, use the Contact Us section.",

    footerTitle: "THANK YOU FOR USING ZENIX",
    footerText: "ZENIX — INTELLIGENCE BEYOND LIMITS"
},

pricing: {
    title: "Pricing",
    description: "Choose the plan that suits you.",

    eyebrow: "ZENIX AI MEMBERSHIP",
    heading: "Choose Your ZENIX Plan",
    free: "FREE",
    pro: "PRO",
    ultra: "ULTRA",

    freeLabel: "STARTER",
    proLabel: "ADVANCED",
    ultraLabel: "PREMIUM",

    freeSubtitle: "Start your AI journey.",
    proSubtitle: "More features. More freedom.",
    ultraSubtitle: "Unlock the full potential of ZENIX AI.",

    freePrice: "Free",
    freePeriod: "Always free",
    monthly: "/ month",
    days30: "/ 30 days",
    priceSoon: "Price to be announced",

    featuresTitle: "Plan Features",
    recommended: "RECOMMENDED",

    imageAnalysis: "Image Analysis",
    imageGeneration: "AI Image Generation",
    imageEditing: "AI Image Editing",
    documents: "Document Analysis",
    videos: "Video Analysis",
    attachments: "Attachments per Message",
    documentSize: "Maximum File Size",
    videoSize: "Maximum Video Size",
    videoDuration: "Maximum Duration per Video",
    monthlyVideo: "Total Monthly Video Duration",

    freeFooter: "Essential AI features, completely free.",
    proFooter: "Advanced AI features.",
    ultraFooter: "Maximum features for 30 days.",

    limitsNote: "Limits reset every 30 days.",

    detailsPending: "Plan details will be announced later.",
    footer: "ZENIX — Intelligence Beyond Limits"
},

privacy: {
  title: "PRIVACY POLICY",
  introduction: "ZENIX values its users' privacy and the protection of their personal data. This policy explains the main principles governing how information is processed, used, and stored.",

  sections: [
    {
      title: "1. General Provisions",
      text: "This Privacy Policy applies to the ZENIX AI website, user accounts, and features available through the website. It explains the principles of personal data processing, the purposes for which data is used, and users' rights. By using the service, users can review this policy and its terms.",
      icon: "👤"
    },
    {
      title: "2. Data Collected and Processed",
      text: "When an account is created, the user's provided name, email address, and information necessary for account registration and authentication are processed. While using the service, messages, chat history, favorite chat information, information stored in memory, session identifiers, and technical data related to requests may also be processed.",
      icon: "💬"
    },
    {
      title: "3. Chats and Personal Memory",
      text: "ZENIX stores the chat history between the user and the AI assistant to make previous conversations available and allow users to continue them. The memory system may store information shared by users, such as preferences, interests, goals, and project-related details. This information is intended for the corresponding user account. User data is processed separately, and one user's personal memory is not intended to be displayed to another user.",
      icon: "🎙️"
    },
    {
      title: "4. Voice Data",
      text: "When ZENIX voice features are enabled and the user grants microphone permission, voice data may be processed to recognize speech, convert it into text, or prepare voice responses. If external voice services are used, data may be transferred to the relevant service provider. The processing and storage of voice data must comply with the terms of the services actually being used.",
      icon: "⚙️"
    },
    {
      title: "5. Purposes of Data Use",
      text: "Data is used to create and maintain user accounts, authenticate access, respond to AI conversations, store chat history and favorites, provide memory functionality, and remember user preferences. Technical information may also be used to identify errors, maintain service functionality, and investigate security issues.",
      icon: "🌐"
    },
    {
      title: "6. Third-Party Services",
      text: "ZENIX's current technical infrastructure uses Render hosting, the Neon PostgreSQL database, and Google's Gemini AI service. User messages and necessary context may be transferred to Google Gemini to generate AI responses. Render and Neon are involved in the website's server infrastructure and data storage. These services have their own terms and privacy policies. Data processing and transfer conditions also depend on the providers' applicable settings and policies.",
      icon: "🔐"
    },
    {
      title: "7. Data Security",
      text: "ZENIX uses user authentication, access control, and data isolation mechanisms. The system is designed to process each user's account data separately. The technical measures in place aim to reduce the risks of unauthorized access, modification, or disclosure of data. However, no internet service can guarantee absolute security.",
      icon: "💾"
    },
    {
      title: "8. Data Storage and Retention Period",
      text: "Account, chat, and memory data are stored in ZENIX's server-side data system to ensure the service operates properly. Some information may also be stored in the browser's local storage. Backup copies may be created for technical recovery purposes. The exact retention and final deletion periods for backups must be established in ZENIX's final data retention rules.",
      icon: "🗑️"
    },
    {
      title: "9. Data and Chat Deletion",
      text: "Users can use the features available on the website to remove individual chats from favorites or delete chats. Deleting active chat data does not necessarily mean that all its backup copies are immediately removed. The procedure for completely deleting an account and all associated data must be clarified in ZENIX's official support and data management policies.",
      icon: "🛡️"
    },
    {
      title: "10. User Rights",
      text: "Users have the right to obtain information about the processing of their personal data, request the correction of inaccurate information, and submit requests for data deletion or restriction of processing, subject to the conditions established by applicable law. Users may also request clarification about how their data is used. Official methods for submitting such requests must be published in ZENIX's support section.",
      icon: "📱"
    },
    {
      title: "11. Local Storage and Settings",
      text: "ZENIX uses local and temporary storage in the browser. This may include the authentication token, session identifier, selected language, appearance settings, and other preferences necessary for the service to function. Users can manage local browser data through their browser settings. Removing this data may require users to sign in to their accounts again.",
      icon: "💳"
    },
    {
      title: "12. Payment Information",
      text: "ZENIX's payment system is not currently enabled. Therefore, there is no active feature on the website for entering payment information. Before introducing payment services, this policy will be updated to include information about the payment service provider, transferred data, storage, and transaction processing conditions.",
      icon: "📝"
    },
    {
      title: "13. Changes to This Policy",
      text: "ZENIX may modify or update this Privacy Policy when service features, technical infrastructure, or data processing conditions change. The updated version will be published on this page with the relevant changes. Users are encouraged to review the published policy periodically.",
      icon: "✉️"
    },
   {
    title: "14. Contact Us",
    text: "For questions about privacy, personal data, or their processing, users may contact ZENIX through its official support channel. The official email address, legal details of the service operator, and additional contact methods should be published in the Contact / Support section.",
    icon: "✉️"
}
  ],

  footer: "YOUR PRIVACY MATTERS TO ZENIX",
  slogan: "ZENIX — INTELLIGENCE BEYOND LIMITS"
},

        chats: {
            description: "View and manage your conversations.",
            search: "Search conversations...",
            new: "New chat",
            recent: "Recent conversations",
            history: "Chat history",
            all: "All conversations",
            emptyTitle: "No conversations yet",
            emptyDescription: "Your conversations will appear here.",
            footer: "Your conversations are saved securely."
        },

        voice: {
            startListening: "Press to speak.",
            stopListening: "Listening stopped.",
            permissionDenied: "Microphone permission denied.",
            notSupported: "Voice system is not supported.",
            recognitionError: "Speech recognition error.",
            speechError: "Speech synthesis error."
        },

        chat: {
            user: "You",
            assistant: "ZENIX",
            empty: "No messages yet.",
            thinking: "ZENIX is thinking...",
            connectionError: "Connection error. Try again."
        },

        favorites: {
            empty: "Your favorite responses will be saved here.",
            description: "Your saved favorite responses.",
            search: "Search favorites...",
            collection: "My collection",
            collectionDescription: "Your saved responses in one place.",
            filter: "All favorites",
            emptyTitle: "No favorites yet",
            emptyDescription: "Save responses you like, and they will appear here.",
            footer: "Your favorite responses are always available here."
        },

        settings: {
            description: "Customize your ZENIX experience.",
            general: "General settings",
            generalDescription: "Manage the basic application settings.",
            appearance: "Appearance",
            appearanceDescription: "Customize the appearance of ZENIX.",
            darkMode: "Dark mode",
            darkModeDescription: "Use a dark interface.",
            neon: "Neon effects",
            neonDescription: "Enable neon visual effects.",
            active: "Active",
            ai: "Artificial intelligence",
            aiDescription: "Manage ZENIX AI settings.",
            footer: "ZENIX — Intelligence Beyond Limits."
        },

        memory: {
            saved: "Information saved.",
            updated: "Information updated.",
            deleted: "Information deleted.",
            empty: "No saved information.",
            confirmation: "Do you want to save this information?"
        }
    };
// PRIVACY TRANSLATION COMPATIBILITY
if (language.privacy && Array.isArray(language.privacy.sections)) {
    language.privacy.sections.forEach((section, index) => {
        const number = index + 1;

        language.privacy[`section${number}Title`] = section.title;
        language.privacy[`section${number}Text`] = section.text;
    });
}
    root.ZENIX_LANGUAGES = root.ZENIX_LANGUAGES || {};
    root.ZENIX_LANGUAGES.en = language;
    root.ZENIX_EN = language;

    if (typeof module !== "undefined" && module.exports) {
        module.exports = language;
    }

})(typeof window !== "undefined" ? window : globalThis);
