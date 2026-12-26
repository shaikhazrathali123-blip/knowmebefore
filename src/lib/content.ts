export const PICKS = 5;
export const ANSWERS = 3;
export const ANSWER_MAX = 80;
/** The line someone can send with a like. */
export const NOTE_MAX = 200;

/** `color` is the colour of its icon. Keep it deep enough for a white picture. */
export const INTERESTS = [
  { id: "songs", label: "Old Hindi songs", color: "#8E3FA8", group: "Sound and screen" },
  { id: "guitar", label: "Live music", color: "#D4472A", group: "Sound and screen" },
  { id: "singing", label: "Singing", color: "#D93A7D", group: "Sound and screen" },
  { id: "movies", label: "Movies", color: "#5B3FB0", group: "Sound and screen" },
  { id: "gaming", label: "Gaming", color: "#3D5BD9", group: "Sound and screen" },
  { id: "photos", label: "Photography", color: "#2F7FA6", group: "Sound and screen" },
  { id: "chai", label: "Chai", color: "#B8621B", group: "Food and home" },
  { id: "street", label: "Street food", color: "#DD5128", group: "Food and home" },
  { id: "cooking", label: "Cooking", color: "#C73E2C", group: "Food and home" },
  { id: "plants", label: "Plants", color: "#3A8748", group: "Food and home" },
  { id: "cats", label: "Cats", color: "#A8508F", group: "Food and home" },
  { id: "dogs", label: "Dogs", color: "#B0701C", group: "Food and home" },
  { id: "drives", label: "Night drives", color: "#3A3F9E", group: "Out there" },
  { id: "mountains", label: "Mountains", color: "#2F7C86", group: "Out there" },
  { id: "beach", label: "Beaches", color: "#1C87A8", group: "Out there" },
  { id: "trains", label: "Train trips", color: "#4467B8", group: "Out there" },
  { id: "cycling", label: "Cycling", color: "#57861C", group: "Out there" },
  { id: "stars", label: "Stargazing", color: "#4A35A0", group: "Out there" },
  { id: "books", label: "Books", color: "#8A4B2E", group: "Make and move" },
  { id: "painting", label: "Painting", color: "#D63A62", group: "Make and move" },
  { id: "cricket", label: "Cricket", color: "#2A865C", group: "Make and move" },
  { id: "yoga", label: "Yoga", color: "#7C5BC0", group: "Make and move" },
  { id: "gym", label: "Gym", color: "#C2303F", group: "Make and move" },
  { id: "festivals", label: "Festivals", color: "#C4720A", group: "Make and move" },
] as const satisfies readonly { id: string; label: string; color: string; group: string }[];

export type InterestId = (typeof INTERESTS)[number]["id"];
export const interestById = new Map<string, (typeof INTERESTS)[number]>(INTERESTS.map((i) => [i.id, i]));

export const QUESTIONS = [
  { id: "song", text: "A song you never skip?" },
  { id: "small", text: "A small thing that makes your day?" },
  { id: "rain", text: "What does a perfect rainy evening look like?" },
  { id: "food", text: "A food you would cross the city for?" },
  { id: "oneam", text: "What are you usually doing at 1 am?" },
  { id: "laugh", text: "What last made you laugh out loud?" },
  { id: "film", text: "A film you can watch again and again?" },
  { id: "opinion", text: "A silly opinion you will always defend?" },
  { id: "place", text: "A place you want to go back to?" },
  { id: "good", text: "What are you oddly good at?" },
  { id: "child", text: "What did you love as a child, and still do?" },
  { id: "talk", text: "What do you talk about too much?" },
] as const;
export const questionById = new Map<string, (typeof QUESTIONS)[number]>(QUESTIONS.map((q) => [q.id, q]));

export const GENDERS = [
  { id: "woman", label: "Woman", many: "Women" },
  { id: "man", label: "Man", many: "Men" },
  { id: "nonbinary", label: "Non-binary", many: "Non-binary people" },
] as const;

export const CITIES = ["Ahmedabad", "Bengaluru", "Bhopal", "Chandigarh", "Chennai", "Delhi", "Goa", "Hyderabad", "Indore", "Jaipur", "Kochi", "Kolkata", "Lucknow", "Mumbai", "Nagpur", "Patna", "Pune", "Surat", "Vadodara", "Visakhapatnam"];

/** Answers are public to matches, so phone numbers, emails and links stay out of them. */
export const hasContact = (text: string) => /(\p{Nd}[\s().-]*){8,}|\S@\S|@\w{3,}|https?:|www\./iu.test(text);

export const REASONS = [
  { id: "money", label: "Asks for money, codes or bank details" },
  { id: "abuse", label: "Rude, threatening or sexual messages" },
  { id: "fake", label: "Not who they say they are" },
  { id: "young", label: "May be under 18" },
  { id: "other", label: "Something else" },
] as const;

/** Words that often come before a scam. The reader gets a warning under the message; nothing is blocked. */
export const asksForMoney = (text: string) => /₹|\b(otp|upi|cvv|gpay|google pay|phonepe|paytm|ifsc|rupees?|crypto|bitcoin|gift cards?|loan|bank (account|details)|account number|(send|lend|transfer|need|give me) (me )?(some )?(money|cash|paisa|paise))\b|पैसे|ओटीपी/iu.test(text);

export const VOICE_SECONDS = 60;
