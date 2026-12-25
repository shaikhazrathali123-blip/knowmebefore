// Puts 24 made-up people in the database on this computer, so there is someone to swipe. None of them are real.
// They never go to MongoDB Atlas, and the app hides them outside `npm run dev`.
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { MongoClient } from "mongodb";

const env = join(resolve(import.meta.dirname, ".."), ".env.local");
if (existsSync(env)) process.loadEnvFile(env);
if (process.env.MONGODB_URI) process.exit(0);

// name | gender | age | city | interests | likes back | question = answer ...
const PEOPLE = `
Ananya|woman|26|Pune|festivals chai songs books cats|1|small=The first sip of chai when the house is still asleep|opinion=Kachori is a full meal|song=Lag Ja Gale, every single time
Riya|woman|24|Mumbai|drives movies street gaming beach|0|oneam=Looking for one more episode|food=The vada pav outside Dadar station|good=Parking in impossible places
Zoya|woman|27|Hyderabad|stars books photos cooking chai|1|rain=Biryani, blanket, bad movie|good=Finding Orion in five seconds|talk=The moon, honestly
Kavya|woman|29|Bengaluru|plants dogs cycling yoga chai|1|small=A dog choosing to sit near me|opinion=Mornings are better than nights|child=Naming every plant I own
Meher|woman|25|Delhi|books movies photos street festivals|0|film=Jab We Met, I know every line|laugh=My own voice note played back|talk=Which metro line is best
Ishita|woman|31|Kolkata|painting songs chai trains books|1|place=The toy train at Darjeeling|rain=Khichdi and an old song|good=Haggling, politely
Sana|woman|23|Lucknow|singing songs cooking cats festivals|0|song=Anything by Rekha Bhardwaj|food=Tunday kebab, no debate|child=Singing to the ceiling fan
Diya|woman|28|Jaipur|mountains cycling gym trains stars|1|place=A tea shop above Manali|oneam=Asleep, I have a run at six|opinion=Stairs beat lifts
Tara|woman|30|Goa|beach yoga guitar dogs photos|1|small=Sand still in my bag on Monday|good=Floating for a very long time|laugh=A crab stole my slipper
Nithya|woman|26|Chennai|songs cooking books plants festivals|0|rain=Filter coffee by the window|food=My grandmother's lemon rice|talk=Why curd rice fixes everything
Pooja|woman|33|Ahmedabad|cooking painting festivals street dogs|1|opinion=Garba is a sport|child=Colouring outside the lines|small=Free extra chutney
Arjun|man|28|Pune|mountains chai books cycling trains|1|place=Rajmachi in the monsoon|small=The last seat on the bus|good=Packing for a week in ten minutes
Kabir|man|30|Mumbai|guitar drives movies singing gym|0|song=Channa Mereya, windows down|oneam=Marine Drive, doing nothing|good=Guessing a song in two seconds
Harpreet|man|29|Chandigarh|cricket cooking dogs drives festivals|1|food=Amritsari kulcha, worth the drive|laugh=My dog failed puppy school|talk=The 2011 final
Vihaan|man|25|Bengaluru|gaming movies street stars cats|1|oneam=One last game, for the fifth time|opinion=Pineapple on pizza is fine|child=Building forts from sofa cushions
Rohan|man|27|Delhi|cricket gym street movies drives|0|food=Chole bhature before ten|laugh=Falling off a parked bike|good=Imitating every uncle I know
Imran|man|32|Hyderabad|photos cooking songs trains chai|1|small=Good light at five in the evening|rain=Camera out, umbrella forgotten|film=Lunchbox
Aditya|man|26|Kolkata|books painting trains chai stars|1|place=College Street on a slow Sunday|talk=Books I have not finished|opinion=Tea needs no biscuit
Joel|man|31|Goa|beach guitar singing dogs yoga|0|song=Whatever the sea is playing|small=Barefoot all day|good=Making strangers sing along
Karthik|man|29|Chennai|songs cricket cooking books plants|1|food=Dosa, extra crisp|child=Keeping score in a notebook|rain=Hot bajji on the terrace
Dev|man|24|Jaipur|cycling mountains gaming street photos|1|oneam=Planning a trip nobody agreed to|laugh=A camel sneezed on me|opinion=Maps are more fun than GPS
Neil|man|34|Mumbai|movies books cooking drives guitar|0|film=Any film with a train in it|good=Omelettes, only omelettes|small=Clean sheets on a Friday
Ari|nonbinary|27|Bengaluru|painting guitar cats plants movies|1|child=Drawing on my own shoes|talk=Fonts on shop signs|oneam=Repainting a chair
Noor|nonbinary|29|Delhi|singing stars street photos yoga|1|small=A stranger humming my song|place=A roof with no lights nearby|food=Momos in winter`.trim().split("\n");

const client = await new MongoClient("mongodb://127.0.0.1:27018", { serverSelectionTimeoutMS: 5000 }).connect();
const db = client.db("knowmefirst");
const year = new Date().getFullYear();
const at = new Date();
for (const [n, line] of PEOPLE.entries()) {
  const [name, gender, age, city, interests, likes, ...said] = line.split("|");
  const user = await db.collection("users").findOneAndUpdate({ account: `demo:${name.toLowerCase()}` }, {
    $set: {
      demo: { likesBack: likes === "1" }, name, gender, city, dob: `${year - Number(age)}-01-${String((n % 28) + 1).padStart(2, "0")}`,
      interests: interests.split(" "), meet: ["woman", "man", "nonbinary"], ageFrom: 18, ageTo: 99, doneAt: at, rulesAt: at, face: { passedAt: at, agreedAt: at, method: "browser" },
    },
    $unset: { look: "" }, // left from an earlier design
    $setOnInsert: { createdAt: at },
  }, { upsert: true, returnDocument: "after" });
  await db.collection("answers").deleteMany({ userId: user._id });
  await db.collection("answers").insertMany(said.map((s, order) => { const [questionId, text] = s.split("="); return { userId: user._id, questionId, text, order, at }; }));
}
console.log(`${PEOPLE.length} made-up people are ready to swipe.`);
await client.close();
