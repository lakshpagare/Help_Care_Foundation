/**
 * Default bilingual content for seva categories. Used by the seed script and as the
 * public-site fallback before the database is configured. Admins edit the DB copy.
 * Marathi copy should be reviewed by the foundation before launch.
 */
type L = { en: string; mr: string };
export type SevaContent = {
  slug: string;
  icon: string;
  donationPurpose: string;
  order: number;
  name: L;
  shortDescription: L;
  description: L;
  activities: L[];
};

export const SEVA_CONTENT: SevaContent[] = [
  {
    slug: "education", icon: "GraduationCap", donationPurpose: "education", order: 1,
    name: { en: "Education Seva", mr: "शिक्षण सेवा" },
    shortDescription: {
      en: "Scholarships, school kits and learning support so no child leaves school for lack of means.",
      mr: "शिष्यवृत्ती, शालेय साहित्य आणि अभ्यास सहाय्य — जेणेकरून कोणतेही मूल पैशांअभावी शाळा सोडणार नाही.",
    },
    description: {
      en: "Education opens every other door. Through Education Seva we support children and young people from low-income families with fees, books, uniforms, digital learning and mentoring, working closely with schools and parents.",
      mr: "शिक्षण हे प्रत्येक संधीचे दार उघडते. शिक्षण सेवेअंतर्गत आम्ही गरजू कुटुंबांतील मुलांना शुल्क, पुस्तके, गणवेश, डिजिटल शिक्षण आणि मार्गदर्शन यासाठी शाळा व पालकांसोबत मिळून सहाय्य करतो.",
    },
    activities: [
      { en: "Merit-cum-need scholarships", mr: "गुणवत्ता व गरजेवर आधारित शिष्यवृत्ती" },
      { en: "School kits and uniforms", mr: "शालेय साहित्य आणि गणवेश" },
      { en: "After-school study centres", mr: "शाळेनंतरची अभ्यास केंद्रे" },
      { en: "Career guidance and mentoring", mr: "करिअर मार्गदर्शन" },
    ],
  },
  {
    slug: "senior-citizen", icon: "HeartHandshake", donationPurpose: "senior-citizen", order: 2,
    name: { en: "Senior Citizen Seva", mr: "ज्येष्ठ नागरिक सेवा" },
    shortDescription: {
      en: "Companionship, health check-ups and daily-living support for elders who live alone.",
      mr: "एकटे राहणाऱ्या ज्येष्ठांसाठी सोबत, आरोग्य तपासणी आणि दैनंदिन सहाय्य.",
    },
    description: {
      en: "Our elders deserve dignity, care and company. Volunteers visit senior citizens, organise health camps, help with medicines and essentials, and create spaces where elders can meet and share.",
      mr: "आपल्या ज्येष्ठांना सन्मान, काळजी आणि सोबत मिळायला हवी. स्वयंसेवक ज्येष्ठ नागरिकांना भेटी देतात, आरोग्य शिबिरे घेतात, औषधे व जीवनावश्यक वस्तूंसाठी मदत करतात.",
    },
    activities: [
      { en: "Home visits and companionship", mr: "गृहभेटी आणि सोबत" },
      { en: "Health and eye check-up camps", mr: "आरोग्य व नेत्र तपासणी शिबिरे" },
      { en: "Medicine and essentials support", mr: "औषधे व जीवनावश्यक वस्तू सहाय्य" },
    ],
  },
  {
    slug: "medical", icon: "Stethoscope", donationPurpose: "medical", order: 3,
    name: { en: "Medical Seva", mr: "वैद्यकीय सेवा" },
    shortDescription: {
      en: "Free medical camps, medicines and treatment support for families who cannot afford care.",
      mr: "मोफत वैद्यकीय शिबिरे, औषधे आणि उपचारासाठी आर्थिक सहाय्य.",
    },
    description: {
      en: "With doctors and partner hospitals we run health camps, support essential treatment and medicines, and help patients navigate government health schemes.",
      mr: "डॉक्टर व सहयोगी रुग्णालयांसोबत आम्ही आरोग्य शिबिरे घेतो, आवश्यक उपचार व औषधांसाठी मदत करतो आणि सरकारी आरोग्य योजनांबाबत मार्गदर्शन करतो.",
    },
    activities: [
      { en: "Free health camps", mr: "मोफत आरोग्य शिबिरे" },
      { en: "Medicine support", mr: "औषध सहाय्य" },
      { en: "Treatment assistance", mr: "उपचार सहाय्य" },
      { en: "Blood donation drives", mr: "रक्तदान शिबिरे" },
    ],
  },
  {
    slug: "food-donation", icon: "Soup", donationPurpose: "food", order: 4,
    name: { en: "Food & Donation", mr: "अन्नदान" },
    shortDescription: {
      en: "Nutritious meals and monthly ration kits for families facing food insecurity.",
      mr: "अन्नटंचाईचा सामना करणाऱ्या कुटुंबांसाठी पौष्टिक जेवण आणि मासिक धान्य किट.",
    },
    description: {
      en: "Hunger should never be a barrier to a dignified life. We distribute cooked meals and ration kits, and coordinate food drives during festivals and emergencies.",
      mr: "भूक कधीही सन्मानाने जगण्याच्या आड येऊ नये. आम्ही तयार जेवण व धान्य किट वाटप करतो आणि सण व आपत्तीच्या काळात अन्नदान मोहिमा राबवतो.",
    },
    activities: [
      { en: "Monthly ration kits", mr: "मासिक धान्य किट" },
      { en: "Community meals", mr: "सामूहिक भोजन" },
      { en: "Emergency food relief", mr: "आपत्कालीन अन्न मदत" },
    ],
  },
  {
    slug: "jeev-daya", icon: "PawPrint", donationPurpose: "jeev-daya", order: 5,
    name: { en: "Jeev Daya", mr: "जीवदया" },
    shortDescription: {
      en: "Food, water and veterinary care for stray animals, cattle and birds.",
      mr: "भटक्या प्राण्यांसाठी, गोवंश व पक्ष्यांसाठी अन्न, पाणी आणि पशुवैद्यकीय सेवा.",
    },
    description: {
      en: "Compassion extends to every living being. Jeev Daya supports feeding, water points, rescue and veterinary treatment for animals and birds in need.",
      mr: "करुणा प्रत्येक जीवापर्यंत पोहोचायला हवी. जीवदया उपक्रमांतर्गत प्राणी व पक्ष्यांसाठी अन्न, पाण्याची सोय, बचाव आणि पशुवैद्यकीय उपचार केले जातात.",
    },
    activities: [
      { en: "Stray animal feeding", mr: "भटक्या प्राण्यांना अन्न" },
      { en: "Veterinary treatment", mr: "पशुवैद्यकीय उपचार" },
      { en: "Summer water points for birds", mr: "उन्हाळ्यात पक्ष्यांसाठी पाणपोई" },
    ],
  },
  {
    slug: "family-support", icon: "Home", donationPurpose: "general", order: 6,
    name: { en: "Family Support", mr: "कुटुंब सहाय्य" },
    shortDescription: {
      en: "Targeted help for families in crisis — essentials, livelihood and guidance.",
      mr: "संकटातील कुटुंबांसाठी — जीवनावश्यक वस्तू, उपजीविका आणि मार्गदर्शन.",
    },
    description: {
      en: "When a family faces illness, job loss or tragedy, timely help can change everything. After verification, we provide essentials, livelihood support and guidance on government schemes.",
      mr: "आजारपण, रोजगार गमावणे किंवा दुर्घटनेच्या वेळी वेळेवर मिळालेली मदत सर्व काही बदलू शकते. पडताळणीनंतर आम्ही जीवनावश्यक वस्तू, उपजीविका सहाय्य आणि सरकारी योजनांबाबत मार्गदर्शन करतो.",
    },
    activities: [
      { en: "Essentials for families in crisis", mr: "संकटातील कुटुंबांना जीवनावश्यक वस्तू" },
      { en: "Livelihood support", mr: "उपजीविका सहाय्य" },
      { en: "Help with government schemes", mr: "सरकारी योजनांसाठी मदत" },
    ],
  },
  {
    slug: "other-social-work", icon: "Sprout", donationPurpose: "general", order: 7,
    name: { en: "Other Social Work", mr: "इतर सामाजिक कार्य" },
    shortDescription: {
      en: "Tree plantation, cleanliness drives, awareness campaigns and disaster relief.",
      mr: "वृक्षारोपण, स्वच्छता मोहीम, जनजागृती आणि आपत्ती निवारण.",
    },
    description: {
      en: "Beyond our core programmes we join hands with the community for environment, awareness and relief work whenever there is a need.",
      mr: "मुख्य उपक्रमांव्यतिरिक्त, गरज असेल तेव्हा आम्ही पर्यावरण, जनजागृती आणि मदतकार्यासाठी समाजासोबत काम करतो.",
    },
    activities: [
      { en: "Tree plantation drives", mr: "वृक्षारोपण मोहीम" },
      { en: "Cleanliness campaigns", mr: "स्वच्छता अभियान" },
      { en: "Disaster relief", mr: "आपत्ती निवारण" },
    ],
  },
];
