import { AirSnapshot } from '@/types/air';
import { HouseholdProfile, AdviceResponse } from '@/types/advice';

/**
 * Deterministic Rule-Based Advice Engine
 * Fallback when Gemini API key is absent, rate-limited, or network fails.
 * Provides equivalent high-utility structured recommendations.
 */
export function generateRuleBasedAdvice(
  snapshot: AirSnapshot,
  profile: HouseholdProfile,
  language: 'en' | 'hi' = 'en'
): AdviceResponse {
  const isHi = language === 'hi';
  const aqi = snapshot.aqi;
  const cat = snapshot.category;

  // Determine risk level
  let riskLevel: AdviceResponse['riskLevel'] = 'Low';
  if (aqi > 400) riskLevel = 'Hazardous';
  else if (aqi > 300) riskLevel = 'Severe';
  else if (aqi > 200) riskLevel = 'High';
  else if (aqi > 100) riskLevel = 'Moderate';
  else riskLevel = 'Low';

  // Compute clean air score
  let cleanAirScore = 85;
  if (aqi > 400) cleanAirScore = profile.hasAirPurifier ? 65 : 45;
  else if (aqi > 300) cleanAirScore = profile.hasAirPurifier ? 72 : 55;
  else if (aqi > 200) cleanAirScore = profile.hasAirPurifier ? 80 : 65;

  // Headline
  let headline = '';
  if (isHi) {
    if (aqi > 400) headline = `गंभीर वायु गुणवत्ता (AQI ${aqi}): घर के अंदर रहें और बाहरी गतिविधियों को पूरी तरह टालें।`;
    else if (aqi > 300) headline = `बहुत खराब वायु गुणवत्ता (AQI ${aqi}): बाहर निकलते समय प्रमाणित N95 मास्क अवश्य पहनें।`;
    else if (aqi > 200) headline = `खराब वायु गुणवत्ता (AQI ${aqi}): संवेदनशील लोग और बच्चे बाहरी व्यायाम से बचें।`;
    else if (aqi > 100) headline = `मध्यम वायु गुणवत्ता (AQI ${aqi}): सामान्य कामकाज जारी रख सकते हैं, लेकिन लंबी दौड़ से बचें।`;
    else headline = `संतोषजनक/अच्छी वायु गुणवत्ता (AQI ${aqi}): बाहर की ताजी हवा का आनंद लें और कमरे हवादार रखें।`;
  } else {
    if (aqi > 400) headline = `Severe Air Emergency (AQI ${aqi}): Remain indoors and avoid all unessential outdoor exposure.`;
    else if (aqi > 300) headline = `Very Poor Air (AQI ${aqi}): Strict N95 respirator usage required outdoors; seal living spaces.`;
    else if (aqi > 200) headline = `Poor Air Quality (AQI ${aqi}): Limit prolonged outdoor exertion, particularly for sensitive groups.`;
    else if (aqi > 100) headline = `Moderate Air (AQI ${aqi}): Acceptable for most, but vulnerable individuals may feel mild irritation.`;
    else headline = `Good/Satisfactory Air (AQI ${aqi}): Favorable conditions for outdoor exercise and cross-ventilation.`;
  }

  // Daily Routine
  const dailyRoutine: AdviceResponse['dailyRoutine'] = [];
  if (aqi > 200) {
    dailyRoutine.push({
      action: isHi
        ? 'सुबह और देर शाम की सैर/जॉगिंग दोपहर के समय स्थानांतरित करें'
        : 'Reschedule morning and late evening jogs to mid-afternoon (12:00 PM - 3:30 PM)',
      why: isHi
        ? 'सर्दियों में रात की ठंडी हवा प्रदूषकों को जमीन के करीब दबा देती है (टेंपरेचर इन्वर्जन)। दोपहर में धूप से हवा फैलती है।'
        : 'Winter temperature inversions trap toxic particles close to ground level during chilly dawns. Afternoon sunlight lifts the boundary layer.',
      impact: isHi
        ? 'गहरे फेफड़ों में सूक्ष्म कणों के जमाव को 40% तक कम कर सकता है।'
        : 'Can meaningfully cut peak sub-micron particulate inhalation by exercising when dispersion is highest.',
      whenToDo: '12:00 PM - 3:30 PM',
    });

    dailyRoutine.push({
      action: isHi
        ? 'खुली बाइक या पैदल के बजाय दिल्ली मेट्रो / बस या कारपूल चुनें'
        : 'Prioritize Metro/subway or enclosed AC buses over open two-wheelers or roadside walking',
      why: isHi
        ? 'ट्रैफिक जाम में दोपहिया सवार सीधे टेलपाइप धुएं और सड़क की धूल के संपर्क में आते हैं।'
        : 'Roadside corridors and idling tailpipes concentrate ultra-fine carbon nanoparticles directly at commuter breathing height.',
      impact: isHi
        ? 'सफर के दौरान विषैले धुएं के सीधे संपर्क में भारी कमी।'
        : 'Substantially reduces direct exposure to toxic direct vehicular exhaust plumes.',
      whenToDo: 'Peak commute hours (8:30 AM - 10:30 AM & 6:00 PM - 8:30 PM)',
    });

    dailyRoutine.push({
      action: isHi
        ? 'कपड़े के मास्क के स्थान पर उचित सील वाला N95 या FFP2 रेस्पिरेटर पहनें'
        : 'Wear a well-fitted N95 or FFP2 respirator outdoors rather than cloth or surgical masks',
      why: isHi
        ? 'कपड़े के मास्क सूक्ष्म PM2.5 कणों को नहीं रोक पाते और किनारों से लीक होते हैं।'
        : 'Cloth and surgical masks lack electrostatic sub-micron filters and leak significantly around the nasal bridge and jawline.',
      impact: isHi
        ? 'फेफड़ों में जाने वाले हानिकारक कणों में 90%+ तक की रुकावट।'
        : 'Filters up to 95% of airborne particulate matter when properly fitted and sealed.',
      whenToDo: 'Whenever stepping outdoors or in transit',
    });
  } else {
    dailyRoutine.push({
      action: isHi
        ? 'सामान्य बाहरी गतिविधियां और खेलकूद जारी रखें'
        : 'Enjoy standard outdoor activities and daily walk schedules',
      why: isHi
        ? 'वर्तमान प्रदूषण स्तर निर्धारित राष्ट्रीय मानकों के भीतर है।'
        : 'Ambient PM concentrations are currently within acceptable national thresholds.',
      impact: isHi
        ? 'शारीरिक और मानसिक स्वास्थ्य के लिए लाभकारी।'
        : 'Supports cardiovascular resilience and circadian rhythm balance.',
      whenToDo: 'Morning or late afternoon',
    });
  }

  // Indoor Air
  const indoorAir: AdviceResponse['indoorAir'] = [];
  if (profile.hasAirPurifier) {
    indoorAir.push({
      action: isHi
        ? 'एयर प्यूरीफायर को बेडरूम के केंद्र में फर्श से 1-2 फीट ऊपर चलाएं, खिड़कियां बंद रखें'
        : 'Run HEPA air purifier in the primary bedroom away from walls with doors and windows latched',
      why: isHi
        ? 'हवा का मुक्त प्रवाह पूरे कमरे को साफ करता है। दीवार या पर्दे के पास रखने से सर्कुलेशन रुकता है।'
        : 'Central placement ensures unobstructed airflow vortex. Placing purifiers against curtains or corners bottlenecks air change cycles.',
      impact: isHi
        ? 'सोने के कमरे में PM2.5 को 70% से अधिक घटाने में सक्षम।'
        : 'Can maintain indoor PM2.5 levels below WHO targets inside well-sealed sleeping quarters.',
    });
  } else {
    indoorAir.push({
      action: isHi
        ? 'कम लागत वाला DIY बॉक्स-फैन + MERV13/HEPA फिल्टर बनाएं'
        : 'Construct a low-cost DIY Box-Fan filter (Corsi-Rosenthal principle) with a MERV-13 filter',
      why: isHi
        ? 'एक मानक टेबल फैन के पीछे सील किया गया HEPA/MERV फिल्टर व्यावसायिक प्यूरीफायर जैसी ही हवा साफ करता है।'
        : 'Passing ambient room air through an affordable pleated MERV-13 filter with a fan provides substantial Clean Air Delivery Rate (CADR).',
      impact: isHi
        ? 'सस्ती लागत में इनडोर कणों में 50-60% तक की कमी।'
        : 'Provides high CADR particulate filtration at a fraction of commercial purifier costs.',
    });
  }

  indoorAir.push({
    action: isHi
      ? 'घर के अंदर अगरबत्ती, धूपबत्ती, मच्छर कॉइल और सूखा झाड़ू लगाने से बचें'
      : 'Eliminate indoor incense (agarbatti), dhoop, mosquito coils, and dry broom sweeping',
    why: isHi
      ? 'एक अगरबत्ती या मच्छर कॉइल सैकड़ों सिगरेट जितना कार्बन और सूक्ष्म धुआं छोड़ती है।'
      : 'Combustion of scented wood resins and mosquito coils generates dense plumes of benzene, formaldehyde, and ultrafine PM2.5.',
    impact: isHi
      ? 'घर के अंदर के प्रदूषण को तत्काल आधे से कम करता है।'
      : 'Prevents acute indoor pollution spikes that frequently surpass ambient roadside levels.',
  });

  indoorAir.push({
    action: isHi
      ? 'पौधों को सजावट समझें; वे धूल नहीं सोखते — गीले पोछे (Wet Mopping) का उपयोग करें'
      : 'Use wet mopping instead of dry brooms, and recognize that houseplants do not clean smog',
    why: isHi
      ? 'सूखी झाड़ू से बैठी हुई धूल दोबारा हवा में उड़ जाती है। पौधे हवा का भारी स्मॉग साफ नहीं कर सकते।'
      : 'Dry sweeping resuspends deposited toxic heavy metal dust into respiratory zones. Houseplants lack the convective air exchange rate needed to reduce ambient PM.',
    impact: isHi
      ? 'कमरे में मौजूद धूल के कणों को सुरक्षित रूप से पोंछकर समाप्त करता है।'
      : 'Physically traps settled particulate matter without resuspending hazardous dust clouds.',
  });

  // Sustainable Alternatives
  const sustainableAlternatives: AdviceResponse['sustainableAlternatives'] = [
    {
      action: isHi
        ? 'पड़ोसियों या सहकर्मियों के साथ साझा यात्रा (कारपूल) या सार्वजनिक मेट्रो का प्रयोग करें'
        : 'Shift individual short car trips to shared public transit (Metro / Electric feeder buses)',
      why: isHi
        ? 'सर्दियों में गाड़ियों का धुआं वायुमंडल में फंसकर खतरनाक स्मॉग का मुख्य कारण बनता है।'
        : 'Vehicular emissions account for up to 40% of urban ground-level particulate and nitrogen dioxide burden in winter inversions.',
      impact: isHi
        ? 'सड़क पर गाड़ियों की संख्या और हानिकारक गैसों में सीधी कमी।'
        : 'Cuts per-capita urban transport carbon footprint and local smog precursors.',
    },
    {
      action: isHi
        ? 'सूखे पत्ते, कूड़ा या प्लास्टिक जलाने पर तुरंत स्थानीय नागरिक ऐप पर शिकायत करें'
        : 'Strictly avoid burning garden leaves, waste or biomass, and report open fires on municipal apps',
      why: isHi
        ? 'प्लास्टिक और कचरे के जलने से अत्यंत विषैले डायऑक्सिन और कैंसरकारी धुआं फैलता है।'
        : 'Low-temperature open biomass and plastic smoldering produces high concentrations of black carbon and carcinogenic polycyclic aromatic hydrocarbons.',
      impact: isHi
        ? 'स्थानीय मोहल्ले में गंभीर धुआं फैलने से रोकथाम।'
        : 'Eliminates acute, highly toxic ground-level neighborhood smoke spikes.',
    },
    {
      action: isHi
        ? '2-3 किलोमीटर के छोटे घरेलू कामों के लिए साइकिल या पैदल चलें (दोपहर के समय)'
        : 'Consolidate multiple brief automobile trips into single off-peak journeys or walking',
      why: isHi
        ? 'गाड़ी का इंजन ठंडा होने पर शुरुआती कुछ मिनटों में सबसे ज्यादा धुआं छोड़ता है।'
        : 'Cold-start vehicle engines operate with rich fuel mixtures, emitting multiples more hydrocarbons and particulate matter per kilometer.',
      impact: isHi
        ? 'अनावश्यक ईंधन बर्बादी और स्थानीय प्रदूषण में कमी।'
        : 'Reduces avoidable local emissions during engine warmup cycles.',
    },
  ];

  // Profile-specific notes
  const profileSpecificNotes: AdviceResponse['profileSpecificNotes'] = [];
  if (profile.hasChildren || profile.hasInfants) {
    profileSpecificNotes.push({
      memberType: isHi ? 'शिशु एवं बच्चे' : 'Infants & Young Children',
      advice: isHi
        ? 'बच्चों की सांस लेने की दर वयस्कों से दोगुनी होती है। प्रदूषण के उच्च घंटों में उन्हें बाहर मैदान में न खेलने दें।'
        : 'Children inhale up to twice as much air per pound of body weight as adults. Suspend early morning sports drills and restrict playground time to indoors.',
    });
  }
  if (profile.hasSeniors || profile.hasRespiratoryOrHeartCondition) {
    profileSpecificNotes.push({
      memberType: isHi ? 'वरिष्ठ नागरिक एवं अस्थमा/हृदय मरीज' : 'Senior Citizens & Respiratory/Cardiac Patients',
      advice: isHi
        ? 'अपने आपातकालीन इनहेलर या दवाएं पास रखें। छाती में भारीपन या सांस फूलने पर तुरंत डॉक्टर से संपर्क करें।'
        : 'Keep prescribed rescue inhalers immediately accessible. PM2.5 triggers systemic vascular inflammation; avoid rapid temperature shifts from warm rooms to cold smog.',
    });
  }
  if (profile.isDailyCommuter) {
    profileSpecificNotes.push({
      memberType: isHi ? 'दैनिक यात्री (कम्यूटर)' : 'Daily Commuters',
      advice: isHi
        ? 'सफर के दौरान कार की खिड़कियां बंद रखें और रीसर्क्युलेशन (AC Recirculation) मोड चालू रखें।'
        : 'Keep vehicle windows shut with cabin air recirculation mode enabled to avoid sucking exhaust from preceding vehicles into the cabin.',
    });
  }

  if (profileSpecificNotes.length === 0) {
    profileSpecificNotes.push({
      memberType: isHi ? 'सामान्य परिवार' : 'General Household',
      advice: isHi
        ? 'पर्याप्त पानी पिएं और गले की खराश कम करने के लिए गर्म भाप या गुनगुने पानी का सेवन करें।'
        : 'Maintain adequate hydration to support mucosal barrier defense against inhaled particulate irritants.',
    });
  }

  const whatToWatch = isHi
    ? 'अगले 24 घंटों में हवा की गति और तापमान पर नजर रखें। यदि हवा शांत रहती है तो स्मॉग बढ़ सकता है।'
    : 'Monitor wind velocity and overnight temperatures. Low surface wind (<5 km/h) and nocturnal cooling will maintain high surface particulate trapping.';

  const healthDisclaimer = isHi
    ? 'यह जानकारी केवल पर्यावरण जागरूकता और बचाव के लिए है, चिकित्सीय परामर्श नहीं। किसी भी स्वास्थ्य समस्या में डॉक्टर से परामर्श लें।'
    : 'This guidance is for environmental health risk mitigation only and does not constitute medical diagnosis or advice. Consult a licensed physician for any respiratory symptoms.';

  return {
    headline,
    riskLevel,
    dailyRoutine,
    indoorAir,
    sustainableAlternatives,
    profileSpecificNotes,
    whatToWatch,
    healthDisclaimer,
    cleanAirScore,
  };
}
