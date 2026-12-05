import type { Gap } from './card.ts'

export const locales = ['en', 'hi', 'bn', 'hinglish'] as const
export type Locale = typeof locales[number]
export function isLocale(value: unknown): value is Locale {
  return locales.some(locale => locale === value)
}

type Copy = {
  welcome: string
  completed: string
  redirect?: string
  clarification?: string
  solution?: string
  summary?: [string, string, string]
  next?: [string, string]
  hints?: Record<Gap, [string, string]>
}

export const tutorCopy: Record<Locale, Copy> = {
  en: { welcome: 'Try the practice problem in your own words, or ask for a hint.', completed: 'Your reasoning was correct: you connected the bounds, midpoint checks, boundary updates, result, and comparison count.' },
  hi: {
    welcome: 'पहले अपने शब्दों में खोज के चरण समझाएँ, या एक संकेत माँगें।',
    completed: 'आपकी reasoning सही थी—आपने शुरुआती सीमाएँ, हर मध्य स्थिति और सीमा का बदलाव, अंतिम परिणाम और तुलनाओं की संख्या ठीक से बताई।',
    redirect: 'इस बारी में बताएँ कि Binary Search लक्ष्य को कैसे खोजता है।',
    clarification: 'पिछले संदेश में आप कौन-से चरण बताना चाहते थे? उन्हें स्पष्ट करें।',
    solution: 'नीचे चरण-दर-चरण समाधान देखें।',
    summary: ['आपने बिना संकेत के पूरा ट्रेस समझाया।', 'संकेत मिलने के बाद आपने पूरा ट्रेस समझाया।', 'पूरा ट्रेस समझने के लिए इस बारी में समाधान देखा गया।'],
    next: ['एक और Binary Search ट्रेस बनाएँ और हर तुलना के बाद सीमाएँ लिखें।', 'ऐसा लक्ष्य खोजें जो ऐरे में नहीं है और बताएँ कि खोज कब रुकती है।'],
    hints: {
      bounds: ['पहली तुलना से पहले खोज में कौन-से स्थान शामिल हैं?', 'पहली और आखिरी स्थिति को शुरुआती सीमाएँ मानें। उनके इंडेक्स क्या हैं?'],
      midpoints: ['वर्तमान सीमाओं से बीच का इंडेक्स कैसे निकालेंगे?', 'हर बार नई सीमाओं का औसत नीचे की ओर पूर्णांक करें और उस इंडेक्स का मान पढ़ें।'],
      updates: ['तुलना के बाद किस सीमा को बदलना होगा?', 'जिस भाग को हटाएँ, उसमें जाँचा हुआ मध्य इंडेक्स भी शामिल करें।'],
      result: ['मान लक्ष्य के बराबर हो तो मध्य इंडेक्स क्या बताता है?', 'परिणाम देते समय ऐरे के मान और उसके इंडेक्स को अलग रखें।'],
      count: ['आपने किन तुलनाओं में मध्य मान पढ़ा?', 'हर जाँचे गए मध्य मान को गिनें, उस तुलना को भी जिसमें लक्ष्य मिलता है।'],
      linear: ['आपने सही पहचाना—एक-एक करके जाँचना Linear Search है और इससे 31 मिल सकता है। लेकिन यह सवाल sorted array पर Binary Search का है। पूरी range का बीच वाला index कौन-सा है?', 'आपकी Linear Search वाली पहचान सही है। अब Binary Search से तुलना करें: 9 positions वाली sorted array में सबसे पहले कौन-सा middle index देखेंगे?'],
      direction: ['क्रमबद्ध मानों को देखकर कौन-सा हिस्सा हटाया जा सकता है?', 'उस ओर खोजें जहाँ मान लक्ष्य के बराबर हो सकता है। जाँचा हुआ मध्य स्थान हटाएँ।'],
      index: ['कौन-सी संख्या स्थान है और कौन-सी संख्या वहाँ रखा मान?', 'सीमाओं से मध्य इंडेक्स निकालें, फिर उस इंडेक्स का मान लक्ष्य से मिलाएँ।'],
      sorted: ['क्रमबद्ध ऐरे में मध्य मान के दोनों ओर के मान कैसे होते हैं?', 'जिस ओर के सभी मान लक्ष्य से छोटे या बड़े होने तय हैं, उसे हटाएँ।'],
      termination: ['किन परिस्थितियों में अगली तुलना की ज़रूरत नहीं रहती?', 'पहले बराबरी देखें। फिर जाँचें कि सीमाओं के बीच खोजने के लिए कोई स्थान बचा है या नहीं।'],
      unspecified: ['लक्ष्य से तुलना करने से पहले मध्य इंडेक्स कैसे निकालेंगे?', 'तुलना के बाद बची हुई सीमाओं का इस्तेमाल करके नया मध्य निकालें।'],
    },
  },
  bn: {
    welcome: 'নিজের ভাষায় অনুসন্ধানের ধাপগুলো লিখুন, অথবা একটি ইঙ্গিত চান।',
    completed: 'আপনার যুক্তিটি সঠিক ছিল—আপনি শুরুর সীমা, প্রতিটি মধ্যবর্তী অবস্থান ও সীমার পরিবর্তন, চূড়ান্ত ফল এবং তুলনার সংখ্যা ঠিকভাবে বলেছেন।',
    redirect: 'এই বারে লিখুন কীভাবে Binary Search লক্ষ্যটি খুঁজে পায়।',
    clarification: 'আগের বার কোন ধাপগুলো বোঝাতে চেয়েছিলেন? একটু স্পষ্ট করে লিখুন।',
    solution: 'নিচে ধাপে ধাপে সমাধান দেখুন।',
    summary: ['ইঙ্গিত ছাড়াই আপনি সম্পূর্ণ ট্রেস ব্যাখ্যা করেছেন।', 'ইঙ্গিত পাওয়ার পর আপনি সম্পূর্ণ ট্রেস ব্যাখ্যা করেছেন।', 'সম্পূর্ণ ট্রেস পর্যালোচনা করতে এই বারে সমাধান দেখা হয়েছে।'],
    next: ['আরেকটি Binary Search ট্রেস লিখুন এবং প্রতিটি তুলনার পর সীমা লিখে রাখুন।', 'অ্যারেতে নেই এমন একটি লক্ষ্য খুঁজুন এবং অনুসন্ধান কখন থামে বুঝিয়ে বলুন।'],
    hints: {
      bounds: ['প্রথম তুলনার আগে অনুসন্ধানে কোন অবস্থানগুলো আছে?', 'প্রথম ও শেষ অবস্থানকে শুরুর সীমা ধরুন। তাদের ইনডেক্স কত?'],
      midpoints: ['বর্তমান সীমা থেকে মাঝের ইনডেক্স কীভাবে পাবেন?', 'নতুন সীমার গড় নিচের পূর্ণসংখ্যায় নামিয়ে সেই ইনডেক্সের মান পড়ুন।'],
      updates: ['তুলনার পর কোন সীমাটি সরাতে হবে?', 'বাদ দেওয়া অংশের সঙ্গে ইতিমধ্যে দেখা মাঝের ইনডেক্সটিও বাদ দিন।'],
      result: ['মানটি লক্ষ্যের সমান হলে মাঝের ইনডেক্স কী বোঝায়?', 'ফল লেখার সময় অ্যারের মান ও তার ইনডেক্স আলাদা রাখুন।'],
      count: ['কোন তুলনাগুলোতে মাঝের মান দেখেছেন?', 'লক্ষ্য পাওয়ার তুলনাসহ প্রতিবার মাঝের মান দেখাকে গুনুন।'],
      linear: ['আপনি ঠিকই ধরেছেন—একটি একটি করে দেখা হলো Linear Search, এতে ৩১ পাওয়া যাবে। তবে এই প্রশ্নে sorted array-এর Binary Search ব্যবহার করতে হবে। পুরো range-এর মাঝের index কোনটি?', 'Linear Search-কে আপনি ঠিকভাবে চিনেছেন। এবার Binary Search-এর সঙ্গে তুলনা করুন: ৯টি position-এর sorted array-তে প্রথমে কোন মাঝের index দেখবেন?'],
      direction: ['সাজানো মানগুলো দেখে কোন অংশটি বাদ দিতে পারেন?', 'যে দিকে মানটি লক্ষ্যের সমান হতে পারে সেই দিক রাখুন এবং দেখা মাঝের অবস্থানটি বাদ দিন।'],
      index: ['কোন সংখ্যাটি অবস্থান আর কোনটি সেখানে রাখা মান?', 'সীমা থেকে মাঝের ইনডেক্স বের করুন এবং সেই ইনডেক্সের মান লক্ষ্যের সঙ্গে তুলনা করুন।'],
      sorted: ['সাজানো অ্যারেতে মাঝের মানের দুই দিকে কী ধরনের মান আছে?', 'যে দিকে সব মান লক্ষ্য থেকে ছোট বা বড় হওয়া নিশ্চিত, সেই দিকটি বাদ দিন।'],
      termination: ['কোন অবস্থায় আরেকটি তুলনা করতে হবে না?', 'আগে সমান কি না দেখুন। এরপর সীমার মধ্যে খোঁজার মতো কোনো অবস্থান আছে কি না দেখুন।'],
      unspecified: ['লক্ষ্যের সঙ্গে তুলনা করার আগে মাঝের ইনডেক্স কীভাবে বের করবেন?', 'তুলনার পর বাকি সীমাগুলো নিয়ে নতুন মাঝের ইনডেক্স বের করুন।'],
    },
  },
  hinglish: {
    welcome: 'Apni language mein search ke steps samjhaao, ya ek hint maango.',
    completed: 'Bilkul sahi—tumhari reasoning ne starting bounds, har midpoint aur boundary update, final result aur comparison count ko sahi tarah joda.',
    redirect: 'Is turn mein batao ki Binary Search target ko kaise dhoondhta hai.',
    clarification: 'Pichhle message mein kaun-se steps samjhaana chahte the? Thoda clear karo.',
    solution: 'Neeche step-by-step solution dekho.',
    summary: [
      'Aapne bina hint ke poora trace samjhaya.',
      'Hint ke baad aapne poora trace samjhaya.',
      'Poora trace review karne ke liye is turn mein solution dekha gaya.',
    ],
    next: [
      'Ek aur Binary Search trace banao aur har comparison ke baad bounds likho.',
      'Aisa target search karo jo array mein nahi hai; samjhao search kab rukti hai.',
    ],
    hints: {
      bounds: ['First comparison se pehle search mein kaun-se positions hain?', 'Pehli aur aakhri position ko starting bounds samjho. Unke indices kya hain?'],
      midpoints: ['Current bounds se middle index kaise nikaaloge?', 'Har baar naye bounds ka average neeche ke integer tak round karke us index ki value dekho.'],
      updates: ['Comparison ke baad kaunsa bound badlega?', 'Jo hissa hata rahe ho, usmein already-checked middle index ko bhi hatao.'],
      result: ['Value target ke barabar ho toh middle index kya batata hai?', 'Result mein array ki value aur uska index alag rakho.'],
      count: ['Kaun-se comparisons mein tumne middle value dekhi?', 'Har checked middle value ko count karo, target milne waali comparison ko bhi.'],
      linear: ['Sahi pehchana—elements ko one by one check karna Linear Search hai, aur isse 31 mil sakta hai. Lekin yeh question sorted array par Binary Search ka hai. Puri range ka middle index kaunsa hai?', 'Tumne Linear Search ko sahi identify kiya. Ab Binary Search se compare karo: 9 positions wali sorted array mein sabse pehle kaunsa middle index check hoga?'],
      direction: ['Sorted values dekhkar kaunsa hissa hata sakte ho?', 'Us taraf search rakho jahan value target ke barabar ho sakti hai; checked middle position hatao.'],
      index: ['Kaunsi number position hai aur kaunsi wahan rakhi value?', 'Bounds se middle index nikaalo, phir us index ki value ko target se compare karo.'],
      sorted: ['Sorted array mein middle value ke dono taraf kis tarah ki values hoti hain?', 'Jis taraf ki saari values target se chhoti ya badi pakki hain, us hissa ko hatao.'],
      termination: ['Kab next comparison ki zaroorat nahi hoti?', 'Pehle equality check karo. Phir dekho bounds ke beech koi position search ke liye bachi hai ya nahi.'],
      unspecified: ['Target se compare karne se pehle middle index kaise nikaaloge?', 'Comparison ke baad bache hue bounds se naya middle index nikaalo.'],
    },
  },
}
