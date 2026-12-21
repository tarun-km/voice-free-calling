// Interface strings: [English, Hindi]. The other phrase languages use the English interface for now.
// Hindi is a draft that needs review by a native speaker (docs/translations.md).
const STR = {
  appName: ['Voice-Free Calling', 'वॉइस-फ़्री कॉलिंग'],
  mainMenu: ['Main menu', 'मुख्य मेन्यू'],
  navHome: ['Home', 'होम'], navPhrases: ['Phrases', 'वाक्य'], navTalk: ['Call', 'कॉल'], navHistory: ['History', 'इतिहास'], navSettings: ['Settings', 'सेटिंग'],
  // common
  next: ['Next', 'आगे'], back: ['Back', 'पीछे'], done: ['Finish', 'पूरा करें'], skip: ['Skip', 'छोड़ें'], stop: ['Stop', 'रोकें'], save: ['Save', 'सेव करें'], cancel: ['Cancel', 'रद्द करें'],
  delete: ['Delete', 'हटाएँ'], close: ['Close', 'बंद करें'], copied: ['Copied', 'कॉपी हो गया'], saved: ['Saved', 'सेव हो गया'], copyText: ['Copy', 'कॉपी'], exportText: ['Share', 'शेयर'],
  // welcome
  welcomeTitle: ['Any call.', 'कोई भी कॉल।'], welcomeLime: ['Your words, out loud.', 'आपके शब्द, आवाज़ में।'],
  welcomeBody: ['Type or tap, and your phone speaks for you. What they say appears in writing.', 'लिखिए या छूइए, आपका फ़ोन आपके लिए बोलेगा। उनकी बात लिखकर दिखेगी।'],
  chooseLanguage: ['Which language do you use on calls?', 'आप कॉल पर कौन सी भाषा इस्तेमाल करते हैं?'], interfaceLang: ['App language', 'ऐप की भाषा'], start: ['Get started', 'शुरू करें'],
  whatFits: ['What fits you?', 'आपके लिए क्या सही है?'], chooseAll: ['Pick as many as you like. The whole app changes to suit you.', 'जितने चाहें चुनिए। पूरा ऐप आपके हिसाब से बदलेगा।'],
  introTitle: ['How we introduce you', 'हम आपका परिचय कैसे दें'],
  yourName: ['Your name', 'आपका नाम'], nameHint: ['Optional. We say it first, so people know who is calling.', 'ज़रूरी नहीं। शुरुआत में बोला जाएगा, ताकि पता चले कि किसका कॉल है।'],
  previewOpening: ['When someone answers, they hear', 'कॉल उठते ही वे सुनेंगे'], testVoice: ['Hear it', 'सुनिए'],
  layoutPreview: ['Your call screen', 'आपकी कॉल स्क्रीन'], pvType: ['Typing with suggestions', 'सुझाव के साथ टाइपिंग'], pvPictures: ['Pictures that speak when tapped', 'छूने पर बोलने वाले चित्र'],
  pvCaptions: ['Captions first, keyboard when needed', 'पहले कैप्शन, ज़रूरत पर कीबोर्ड'], pvGuided: ['One step at a time', 'एक बार में एक क़दम'], pvBigCaps: ['Extra large captions, flash and vibration', 'बहुत बड़े कैप्शन, चमक और कंपन'],
  pvContrast: ['High contrast, larger text', 'हाई कंट्रास्ट, बड़े अक्षर'], pvBig: ['Extra large buttons', 'बहुत बड़े बटन'],
  // home
  hello: ['Hello', 'नमस्ते'], helloName: ['Hello, {name}', 'नमस्ते, {name}'], whoCall: ['Who are we calling?', 'किसे कॉल करना है?'], startCall: ['Start a call', 'कॉल शुरू करें'], callWith: ['Call', 'कॉल'],
  faceToFace: ['Face to face', 'आमने-सामने'], faceSub: ['At a counter, clinic or shop', 'काउंटर, क्लिनिक या दुकान पर'], missed: ['Missed a call?', 'कॉल छूट गई?'], missedSub: ['Reply by text', 'लिखकर जवाब दें'],
  recent: ['Recent', 'हाल की बातचीत'], seeAll: ['See all', 'सब देखें'], noHistory: ['After a call, what was said is saved here for you.', 'कॉल के बाद पूरी बातचीत यहाँ सेव रहेगी।'],
  addContact: ['Add', 'जोड़ें'], editContacts: ['Edit contacts', 'संपर्क बदलें'], newContact: ['New contact', 'नया संपर्क'], editContact: ['Edit contact', 'संपर्क बदलें'], contactName: ['Name', 'नाम'], contactNumber: ['Phone number', 'फ़ोन नंबर'],
  scenario: ['Usually about', 'अक्सर किस बारे में'], menuKeys: ['Menu keys to press for you (optional)', 'मेन्यू के बटन (ज़रूरी नहीं)'],
  menuKeysHint: ['If this number always answers with a recorded menu, add the keys, like 1 2. An Android phone presses them after connecting.', 'अगर यह नंबर हमेशा मेन्यू सुनाता है, तो बटन लिखिए, जैसे 1 2। कॉल जुड़ने पर Android फ़ोन उन्हें दबाएगा।'],
  calls: ['Calls', 'कॉल'], completed: ['Worked', 'सफल'], medianReply: ['Reply time', 'जवाब का समय'],
  missedTitle: ['Reply to a missed call', 'छूटी कॉल का जवाब'], message: ['Message', 'संदेश'], sendSms: ['SMS', 'SMS'], sendWhatsApp: ['WhatsApp', 'WhatsApp'], noNumber: ['Add the number first.', 'पहले नंबर लिखिए।'],
  // before a call
  whereCall: ['Where is the call?', 'कॉल कहाँ है?'], thisPhone: ['This phone', 'इसी फ़ोन पर'], otherPhone: ['Another phone', 'दूसरे फ़ोन पर'],
  thisPhoneNote: ['We speak your replies through the speaker. Captions need a second device, because phones do not let apps listen to a call.', 'आपके जवाब स्पीकर से बोले जाएँगे। कैप्शन के लिए दूसरा डिवाइस चाहिए, क्योंकि फ़ोन ऐप को कॉल सुनने नहीं देता।'],
  otherPhoneNote: ['We speak your replies and write down theirs.', 'आपके जवाब बोले जाएँगे और उनकी बात लिखी जाएगी।'],
  thisPhoneCaptions: ['Phones do not let apps listen to a call, so their words cannot appear here. If your phone has Live Caption, press a volume button and turn it on.', 'फ़ोन ऐप को कॉल सुनने नहीं देता, इसलिए उनकी बात यहाँ नहीं दिखेगी। अगर आपके फ़ोन में लाइव कैप्शन है, तो वॉल्यूम बटन दबाकर चालू कीजिए।'],
  number: ['Number to call', 'किस नंबर पर कॉल करना है'], theNumber: ['the number', 'नंबर'],
  stepCall: ['Tap Call, then turn on the speaker.', 'कॉल दबाइए, फिर स्पीकर चालू कीजिए।'], stepReturn: ['Come back to this app. The call stays connected.', 'इस ऐप पर वापस आइए। कॉल जुड़ी रहेगी।'],
  stepDialOther: ['Dial {number} on your phone and turn on its speaker.', 'अपने फ़ोन से {number} मिलाइए और स्पीकर चालू कीजिए।'], stepNear: ['Put the phone next to this device.', 'फ़ोन को इस डिवाइस के पास रखिए।'],
  stepAnswered: ['When someone answers, tap the button below. We introduce you.', 'कॉल उठते ही नीचे का बटन दबाइए। हम आपका परिचय देंगे।'],
  callNow: ['Call', 'कॉल करें'], answered: ['Someone answered', 'कॉल उठ गई'], itsAMenu: ['It’s a recorded menu', 'रिकॉर्ड किया हुआ मेन्यू है'], scriptCard: ['We say this first', 'पहले यह बोला जाएगा'],
  // during a conversation
  yourTurn: ['Your turn', 'आपकी बारी'], theirs: ['They’re talking', 'वे बोल रहे हैं'], speaking: ['Speaking for you', 'आपके लिए बोल रहा है'], listening: ['Listening', 'सुन रहा है'], readyTitle: ['Ready when you are', 'जब आप तैयार हों'],
  subListening: ['Their words appear below.', 'उनकी बात नीचे लिखी जाएगी।'], subReady: ['Type or tap a reply.', 'जवाब लिखिए या छूइए।'], subTheirs: ['Read along below.', 'नीचे पढ़िए।'], subYours: ['Take your time.', 'आराम से जवाब दीजिए।'],
  subHeld: ['We asked them to wait.', 'हमने उन्हें रुकने को कहा है।'], subHoldIn: ['We’ll ask them to wait in {n}s.', '{n} सेकंड में उन्हें रुकने को कहेंगे।'],
  yourReplies: ['Your replies', 'आपके जवाब'], typeHere: ['Type a reply', 'जवाब लिखिए'], speak: ['Speak', 'बोलें'], keypad: ['Keypad', 'कीपैड'], symbols: ['Pictures', 'चित्र'], keyboard: ['Keyboard', 'कीबोर्ड'], again: ['Repeat me', 'फिर बोलें'], stepsTab: ['Steps', 'क़दम'],
  newest: ['Newest', 'नया'], editFirst: ['Edit before speaking', 'बोलने से पहले बदलें'], sayAgainLabel: ['You said: {text}. Tap to say it again.', 'आपने कहा: {text} दोबारा बोलने के लिए छूइए।'], keyLabel: ['Key {d}', 'बटन {d}'],
  endCall: ['End', 'खत्म'], endConfirm: ['End this conversation?', 'बातचीत खत्म करें?'], endYes: ['End it', 'खत्म करें'], keepTalking: ['Keep talking', 'बात जारी रखें'],
  captionsTitle: ['Captions', 'कैप्शन'], captionsEmpty: ['What they say will appear here, big and clear.', 'उनकी बात यहाँ बड़े अक्षरों में दिखेगी।'], captionsOff: ['Captions are off.', 'कैप्शन बंद हैं।'], transcript: ['Transcript', 'लिखी बातचीत'],
  downloadModel: ['Download captions ({size})', 'कैप्शन डाउनलोड करें ({size})'], downloading: ['Downloading… {p}%', 'डाउनलोड हो रहा है… {p}%'], downloadFailed: ['The download did not finish. Check your internet connection and try again.', 'डाउनलोड पूरा नहीं हुआ। इंटरनेट देखकर दोबारा कोशिश कीजिए।'],
  ivrTitle: ['Recorded menu', 'रिकॉर्ड किया हुआ मेन्यू'], ivrPressed: ['Press {digit} on your phone’s keypad', 'अपने फ़ोन के कीपैड पर {digit} दबाइए'],
  guardTitle: ['They asked for a secret code', 'उन्होंने गुप्त कोड माँगा है'], guardBody: ['A bank never asks for an OTP, PIN or CVV on a call. Do not share it.', 'बैंक कॉल पर कभी OTP, PIN या CVV नहीं माँगता। इसे किसी को न बताइए।'], guardSay: ['Say I won’t share it', 'कहें कि नहीं बताएँगे'],
  guidedStep1: ['Say hello', 'नमस्ते कहें'], guidedStep2: ['Answer', 'जवाब दें'], guidedStep3: ['Say goodbye', 'विदा लें'],
  howDidItGo: ['How did it go?', 'कैसा रहा?'], outcomeHint: ['Only you can see this. It shows whether the app is helping.', 'यह सिर्फ़ आपको दिखता है, ताकि पता चले कि ऐप काम आ रहा है।'],
  outcomeCompleted: ['It worked', 'काम हो गया'], outcomeHelp: ['I needed help', 'मदद लेनी पड़ी'], outcomeHungUp: ['They hung up', 'उन्होंने काट दिया'],
  // phrases
  phrasesTitle: ['Phrases', 'वाक्य'], addPhrase: ['Add phrase', 'वाक्य जोड़ें'], phraseText: ['What should it say?', 'क्या बोलना है?'], myDetails: ['My details', 'मेरी जानकारी'],
  myDetailsHint: ['People ask for these on most calls. Fill them in once, then answer with one tap. They stay on this device.', 'ज़्यादातर कॉल पर ये पूछे जाते हैं। एक बार भरिए, फिर एक टैप में जवाब दीजिए। यह इसी डिवाइस पर रहता है।'],
  phone: ['Phone number', 'फ़ोन नंबर'], address: ['Address', 'पता'], dob: ['Date of birth', 'जन्मतिथि'],
  // history
  historyTitle: ['History', 'इतिहास'], lines: ['{n} messages', '{n} संदेश'], deleteAsk: ['Delete this conversation?', 'यह बातचीत हटाएँ?'],
  // insights
  insightsTitle: ['Is it working?', 'क्या यह काम आ रहा है?'], insightsSub: ['Measured on this device. Nothing is sent anywhere.', 'इसी डिवाइस पर मापा गया। कहीं भेजा नहीं जाता।'],
  completionRate: ['Conversations that worked', 'सफल बातचीत'], target: ['Goal 80%', 'लक्ष्य 80%'], noRated: ['Rate a few conversations to see this.', 'कुछ बातचीत को रेट कीजिए, तब यहाँ दिखेगा।'], ofRated: ['{a} of {b} worked', '{b} में से {a} सफल'],
  replyTime: ['How long people wait for you', 'लोग आपके जवाब का कितना इंतज़ार करते हैं'], repliesEmpty: ['Your reply times appear after a few captioned conversations.', 'कैप्शन वाली कुछ बातचीत के बाद यहाँ दिखेगा।'], within10: ['Striped bars took over 10 seconds.', 'धारीदार पट्टियाँ 10 सेकंड से ज़्यादा की हैं।'],
  ksr: ['Typing saved', 'टाइपिंग बची'], wpm: ['Words a minute', 'शब्द प्रति मिनट'], fillers: ['Asked to wait', 'रुकने को कहा'], ivrPresses: ['Menu keys', 'मेन्यू बटन'], repeats: ['Asked to repeat', 'दोहराने को कहा'],
  sources: ['How you reply', 'आप कैसे जवाब देते हैं'], srcTyped: ['Typed', 'लिखकर'], srcSuggestion: ['Suggested', 'सुझाव से'], srcPhrase: ['Phrases', 'वाक्यों से'], srcSymbol: ['Pictures', 'चित्रों से'],
  captionsCheck: ['Captions can be wrong. Check numbers, dates and names by asking again.', 'कैप्शन ग़लत हो सकते हैं। नंबर, तारीख और नाम दोबारा पूछकर पक्का कीजिए।'],
  accessCheck: ['Accessibility check', 'सुलभता जाँच'], research: ['Research mode', 'रिसर्च मोड'], studyHint: ['For studies with a trainer. This device keeps one version of each feature, so results can be compared.', 'ट्रेनर के साथ अध्ययन के लिए। यह डिवाइस हर सुविधा का एक ही रूप रखता है, ताकि नतीजों की तुलना हो सके।'],
  exportData: ['Export numbers', 'आँकड़े निर्यात करें'], resetData: ['Clear numbers', 'आँकड़े मिटाएँ'],
  // settings
  settingsTitle: ['Settings', 'सेटिंग'], profileSection: ['What fits me', 'मेरे लिए क्या सही है'], speechSection: ['My voice', 'मेरी आवाज़'], callSection: ['During a call', 'कॉल के दौरान'], accessSection: ['Look and feel', 'रंग और आकार'], dataSection: ['Privacy', 'निजता'], aboutSection: ['About', 'जानकारी'],
  voice: ['Voice', 'आवाज़'], engineAuto: ['Best available', 'सबसे अच्छी'], rate: ['Speed', 'गति'], pitch: ['Pitch', 'पिच'], theme: ['Colours', 'रंग'], themeDark: ['Dark', 'गहरा'], themeLight: ['Light', 'हल्का'], themeContrast: ['High contrast', 'हाई कंट्रास्ट'], textSize: ['Text size', 'अक्षरों का आकार'],
  autoOpening: ['Introduce me when someone answers', 'कॉल उठने पर मेरा परिचय दें'], holdFiller: ['Ask them to wait while I reply', 'जवाब देते समय उन्हें रुकने को कहें'], holdAfter: ['Ask after {n} seconds', '{n} सेकंड बाद कहें'], yourTurnAfter: ['My turn after {n} seconds of silence', '{n} सेकंड की चुप्पी के बाद मेरी बारी'],
  captionsAuto: ['Turn captions on when a conversation starts', 'बातचीत शुरू होते ही कैप्शन चालू करें'],
  pressHow: ['How do you press?', 'आप कैसे दबाते हैं?'], pressButtons: ['Big buttons', 'बड़े बटन'], pressSwitch: ['One switch', 'एक स्विच'], pressAnywhere: ['Tap anywhere', 'कहीं भी छूएँ'],
  pressButtonsHint: ['Press what you want directly.', 'जो चाहिए, सीधे दबाइए।'], pressSwitchHint: ['Choices light up in turn. Press Space, Enter or your switch to choose.', 'विकल्प बारी-बारी चमकेंगे। चुनने के लिए स्पेस, एंटर या स्विच दबाइए।'], pressAnywhereHint: ['Choices light up in turn. Tap anywhere on the screen to choose.', 'विकल्प बारी-बारी चमकेंगे। चुनने के लिए स्क्रीन पर कहीं भी छूइए।'], scanSpeed: ['Move on every {n} seconds', 'हर {n} सेकंड में आगे बढ़ें'],
  privacyNote: ['No account. Your conversations, phrases and numbers stay on this device.', 'कोई अकाउंट नहीं। आपकी बातचीत, वाक्य और नंबर इसी डिवाइस पर रहते हैं।'],
  privacyWeb: ['In the browser version, captions use your browser’s speech service, which may send sound online.', 'ब्राउज़र में कैप्शन ब्राउज़र की स्पीच सेवा से बनते हैं, जो आवाज़ ऑनलाइन भेज सकती है।'],
  privacyDesktop: ['Captions are written on this computer. No sound is sent online.', 'कैप्शन इसी कंप्यूटर पर बनते हैं। कोई आवाज़ ऑनलाइन नहीं जाती।'],
  privacyAndroid: ['This app has no internet access. Captions use your phone’s own speech service, which may use the internet.', 'इस ऐप को इंटरनेट की अनुमति नहीं है। कैप्शन फ़ोन की स्पीच सेवा से बनते हैं, जो इंटरनेट इस्तेमाल कर सकती है।'],
  wipe: ['Delete everything', 'सब कुछ हटाएँ'], wipeAsk: ['Delete everything on this device?', 'इस डिवाइस से सब कुछ हटाएँ?'], wipeBody: ['Your conversations, phrases, contacts, numbers and settings will be gone for good.', 'आपकी बातचीत, वाक्य, संपर्क, आँकड़े और सेटिंग हमेशा के लिए हट जाएँगे।'],
  emergency: ['This is not an emergency service. For emergencies in India, use the 112 India app.', 'यह आपातकालीन सेवा नहीं है। आपात स्थिति में 112 India ऐप इस्तेमाल कीजिए।'], source: ['Source code', 'सोर्स कोड'],
  noVoice: ['There is no voice for this language here yet. Add one in your device’s text-to-speech settings.', 'इस भाषा की आवाज़ अभी यहाँ नहीं है। डिवाइस की टेक्स्ट-टू-स्पीच सेटिंग में जोड़िए।'],
};

export function translator(lang) {
  const i = lang === 'hi' ? 1 : 0;
  return (key, vars) => {
    let s = STR[key]?.[i] ?? STR[key]?.[0] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  };
}

export const hasString = (key) => key in STR;

export const UI_LANGS = [{ code: 'en', name: 'English' }, { code: 'hi', name: 'हिन्दी' }];
